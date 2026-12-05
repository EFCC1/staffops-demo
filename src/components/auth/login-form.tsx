"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { signIn, signInAsDemo, type FormState } from "@/app/actions/auth";
import { FormAlert, PasswordField, SubmitButton, TextField } from "./form-fields";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState | undefined, FormData>(signIn, undefined);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  // After a failed attempt, move focus to the first problem so it is announced.
  useEffect(() => {
    if (!state) return;
    if (state.fieldErrors?.email) emailRef.current?.focus();
    else if (state.fieldErrors?.password) passwordRef.current?.focus();
    else if (state.formError) alertRef.current?.focus();
  }, [state]);

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {state?.formError && <FormAlert ref={alertRef}>{state.formError}</FormAlert>}
      {next && <input type="hidden" name="next" value={next} />}
      <TextField
        ref={emailRef}
        key={`email-${state?.values?.email ?? ""}`}
        name="email"
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state?.values?.email}
        error={state?.fieldErrors?.email}
        required
      />
      <div className="flex flex-col gap-2">
        <PasswordField
          ref={passwordRef}
          name="password"
          label="Password"
          autoComplete="current-password"
          error={state?.fieldErrors?.password}
          required
        />
        <Link
          href="/forgot-password"
          className="self-start rounded text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Forgot password?
        </Link>
      </div>
      <SubmitButton pendingText="Signing in…">Sign in</SubmitButton>
    </form>
  );
}

/** One button per demo account. Each is its own form so each shows its own progress. */
export function DemoButton({ role, label, helper }: { role: "manager" | "employee"; label: string; helper: string }) {
  const [state, action] = useActionState<FormState | undefined, FormData>(signInAsDemo, undefined);
  const helperId = `demo-${role}-helper`;
  return (
    <form action={action} className="flex flex-col gap-1.5">
      <input type="hidden" name="role" value={role} />
      <SubmitButton pendingText="Signing in…" variant="outline" aria-describedby={helperId} className="bg-card justify-start px-4">
        {label}
      </SubmitButton>
      <p id={helperId} className="px-1 text-[13px] text-muted-foreground">
        {helper}
      </p>
      {state?.formError && (
        <p role="alert" className="px-1 text-[13px] font-medium text-destructive">
          {state.formError}
        </p>
      )}
    </form>
  );
}
