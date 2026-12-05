"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, homeFor, safeNextPath } from "@/lib/auth";
import { sendEmail } from "@/lib/email/send";
import { passwordResetEmail } from "@/lib/email/templates/password-reset";
import { createAdminClient } from "@/lib/supabase/admin";
import { appUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// Every message below is from COPY.md, "Live platform copy".

export interface FormState {
  fieldErrors?: Partial<Record<string, string>>;
  formError?: string;
  /** Values to put back in the form after a failed attempt (never passwords). */
  values?: Record<string, string>;
  done?: boolean;
}

const SERVER_ERROR = "Something went wrong on our side. Try again in a minute.";

const emailField = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .pipe(z.email("Enter an email address in the format name@company.co.uk."));

function fieldErrors(error: z.ZodError): Partial<Record<string, string>> {
  const errors: Partial<Record<string, string>> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}

function roleOf(user: { app_metadata?: Record<string, unknown> } | null | undefined) {
  return user?.app_metadata?.["role"] === "manager" ? ("manager" as const) : ("employee" as const);
}

// ---------------------------------------------------------------------------------------------
// Sign in
// ---------------------------------------------------------------------------------------------

const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password."),
});

export async function signIn(_prev: FormState | undefined, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const parsed = signInSchema.safeParse({ email, password: formData.get("password") ?? "" });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values: { email } };

  let destination: string;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) {
      if (error.status === 429 || error.code === "over_request_rate_limit") {
        return { formError: "Too many attempts. Wait a few minutes, then try again.", values: { email } };
      }
      if (error.code === "email_not_confirmed") {
        return { formError: "Open the invite link in your email to finish setting up your account.", values: { email } };
      }
      if (error.code === "invalid_credentials" || error.status === 400) {
        return {
          formError: "That email and password do not match. Check them and try again, or reset your password.",
          values: { email },
        };
      }
      return { formError: SERVER_ERROR, values: { email } };
    }
    destination = safeNextPath(String(formData.get("next") ?? ""), homeFor(roleOf(data.user)));
  } catch {
    return { formError: SERVER_ERROR, values: { email } };
  }
  redirect(destination);
}

// ---------------------------------------------------------------------------------------------
// Demo accounts (passwords live only in environment variables)
// ---------------------------------------------------------------------------------------------

const DEMO_ACCOUNTS = {
  manager: { email: "demo.manager@staffops.demo", passwordVar: "DEMO_MANAGER_PASSWORD" },
  employee: { email: "demo.employee@staffops.demo", passwordVar: "DEMO_EMPLOYEE_PASSWORD" },
} as const;

export async function signInAsDemo(_prev: FormState | undefined, formData: FormData): Promise<FormState> {
  const role = formData.get("role") === "manager" ? "manager" : "employee";
  const account = DEMO_ACCOUNTS[role];
  const password = process.env[account.passwordVar];
  const notReady = { formError: "The demo accounts are not set up yet. Sign in with your own account." };
  if (!password) return notReady;

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: account.email, password });
    if (error) return notReady;
  } catch {
    return notReady;
  }
  redirect(homeFor(role));
}

// ---------------------------------------------------------------------------------------------
// Sign out
// ---------------------------------------------------------------------------------------------

export async function signOut(): Promise<void> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  } catch {
    // Supabase could not be reached: remove the sign-in cookies ourselves so sign out still works.
    const store = await cookies();
    for (const cookie of store.getAll()) {
      if (cookie.name.startsWith("sb-")) store.delete(cookie.name);
    }
  }
  redirect("/login?signed_out=1");
}

// ---------------------------------------------------------------------------------------------
// Forgot password: generate a recovery link without Supabase's email sender, and send it
// through our own email module so it is recorded in notifications.
// ---------------------------------------------------------------------------------------------

export async function requestPasswordReset(_prev: FormState | undefined, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const parsed = z.object({ email: emailField }).safeParse({ email });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values: { email } };
  const address = parsed.data.email.toLowerCase();

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email: address });
    // No account (or any other refusal): show the same confirmation, so the page never reveals
    // which email addresses have accounts.
    if (!error && data.properties?.hashed_token) {
      const url = confirmLink(data.properties.hashed_token, "recovery");
      const message = passwordResetEmail({ email: address, url });
      await sendEmail({
        to: address,
        recipientProfileId: data.user?.id ?? null,
        type: "password_reset",
        subject: message.subject,
        html: message.html,
        text: message.text,
        recordBody: `Password reset link sent to ${address}.`,
        inApp: false,
        relatedTable: "profiles",
        relatedId: data.user?.id ?? null,
      });
    }
  } catch {
    return { formError: SERVER_ERROR, values: { email } };
  }
  return { done: true, values: { email: address } };
}

/** {APP_URL}/auth/confirm?token_hash=…&type=…&next=/auth/set-password */
function confirmLink(hashedToken: string, type: "invite" | "recovery"): string {
  const params = new URLSearchParams({ token_hash: hashedToken, type, next: "/auth/set-password" });
  return `${appUrl()}/auth/confirm?${params.toString()}`;
}

// ---------------------------------------------------------------------------------------------
// Choose a password (new users from an invite, and password resets)
// ---------------------------------------------------------------------------------------------

const passwordSchema = z
  .object({
    password: z.string().min(10, "Use at least 10 characters."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "The two passwords do not match.", path: ["confirm"] });

export async function setPassword(_prev: FormState | undefined, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { formError: "This link has expired. Open the link in your email again, or request a new one." };

  const parsed = passwordSchema.safeParse({
    password: formData.get("password") ?? "",
    confirm: formData.get("confirm") ?? "",
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) {
      if (error.code === "same_password") {
        return { fieldErrors: { password: "Choose a password you have not used for this account before." } };
      }
      if (error.code === "weak_password") {
        return { fieldErrors: { password: "Choose a stronger password: a longer mix of words works well." } };
      }
      return { formError: SERVER_ERROR };
    }
  } catch {
    return { formError: SERVER_ERROR };
  }
  redirect(homeFor(user.role));
}
