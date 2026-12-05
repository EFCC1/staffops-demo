import "server-only";
import type { Database } from "@/lib/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml, SANDBOX_NOTICE_SLOT } from "./templates/layout";

type NotificationType = Database["public"]["Enums"]["notification_type"];

export interface SendEmailInput {
  /** The real recipient. In sandbox mode the email goes to EMAIL_SANDBOX_TO instead. */
  to: string;
  /** The recipient's login, if they have one: also creates an in-app message for the bell. */
  recipientProfileId?: string | null;
  type: NotificationType;
  subject: string;
  html: string;
  text: string;
  /**
   * What to store in notifications.body instead of the email text. Use it whenever the email
   * contains a secret (invite and password reset links): managers can read every notification.
   */
  recordBody?: string;
  linkPath?: string | null;
  relatedTable?: string | null;
  relatedId?: string | null;
  /** Also create an in-app message when the recipient has a login. Default true. */
  inApp?: boolean;
  attachments?: { filename: string; content: string /* base64 */ }[];
}

export interface SendEmailResult {
  ok: boolean;
  notificationId: string | null;
  error?: string;
}

const SANDBOX_FROM = "StaffOps <onboarding@resend.dev>";

/**
 * The one way the app sends email (section 6).
 * 1. Creates the notifications row (status queued) with the real recipient.
 * 2. Sends through the Resend API. In sandbox mode (the default) it goes to EMAIL_SANDBOX_TO,
 *    with "Intended for: …" at the top.
 * 3. Saves the Resend message id and status "sent", or the error, status "failed", one more
 *    attempt and the time of the next retry (settings.email_retry_minutes).
 * 4. Creates an in-app message for the bell when the recipient has a login.
 * It never throws for a delivery problem: the failure is recorded for the email-retries job.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const admin = createAdminClient();
  const inApp = input.inApp ?? true;

  const { data: row, error: insertError } = await admin
    .from("notifications")
    .insert({
      recipient_profile_id: input.recipientProfileId ?? null,
      recipient_email: input.to,
      channel: "email",
      type: input.type,
      subject: input.subject,
      body: input.recordBody ?? input.text,
      link_path: input.linkPath ?? null,
      related_table: input.relatedTable ?? null,
      related_id: input.relatedId ?? null,
      status: "queued",
      next_attempt_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (insertError || !row) {
    return { ok: false, notificationId: null, error: insertError?.message ?? "Could not record the email." };
  }

  if (inApp && input.recipientProfileId) {
    await admin.from("notifications").insert({
      recipient_profile_id: input.recipientProfileId,
      channel: "in_app",
      type: input.type,
      subject: input.subject,
      body: input.recordBody ?? input.text,
      link_path: input.linkPath ?? null,
      related_table: input.relatedTable ?? null,
      related_id: input.relatedId ?? null,
      status: "sent",
      sent_at: new Date().toISOString(),
    });
  }

  const delivery = await deliver(input);

  if (delivery.ok) {
    await admin
      .from("notifications")
      .update({
        status: "sent",
        provider_message_id: delivery.messageId,
        sent_at: new Date().toISOString(),
        attempt_count: 1,
        last_error: null,
        next_attempt_at: null,
      })
      .eq("id", row.id);
    return { ok: true, notificationId: row.id };
  }

  const retryMinutes = await emailRetryMinutes(admin);
  await admin
    .from("notifications")
    .update({
      status: "failed",
      attempt_count: 1,
      last_error: delivery.error,
      next_attempt_at: new Date(Date.now() + retryMinutes * 60_000).toISOString(),
    })
    .eq("id", row.id);
  return { ok: false, notificationId: row.id, error: delivery.error };
}

type Delivery = { ok: true; messageId: string } | { ok: false; error: string };

async function deliver(input: SendEmailInput): Promise<Delivery> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { ok: false, error: "RESEND_API_KEY is not set." };

  const live = process.env.EMAIL_MODE === "live";
  let from: string;
  let to: string;
  let html = input.html;
  let text = input.text;

  if (live) {
    from = process.env.EMAIL_FROM ?? "";
    if (!from) return { ok: false, error: "EMAIL_FROM is not set (needed when EMAIL_MODE is live)." };
    to = input.to;
    html = html.replace(SANDBOX_NOTICE_SLOT, "");
  } else {
    from = SANDBOX_FROM;
    to = process.env.EMAIL_SANDBOX_TO ?? "";
    if (!to) return { ok: false, error: "EMAIL_SANDBOX_TO is not set (needed in sandbox mode)." };
    const notice = `Intended for: ${input.to}. This copy was sent to the test inbox because StaffOps is in sandbox mode.`;
    html = html.replace(
      SANDBOX_NOTICE_SLOT,
      `<div style="margin:0 0 12px;padding:10px 14px;border-radius:8px;background:#fffbeb;border:1px solid #fcd34d;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#78350f;">${escapeHtml(notice)}</div>`,
    );
    text = `${notice}\n\n${text}`;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: input.subject, html, text, attachments: input.attachments }),
    });
    const body = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!response.ok || !body.id) {
      return { ok: false, error: body.message ?? `Resend returned status ${response.status}.` };
    }
    return { ok: true, messageId: body.id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not reach Resend." };
  }
}

async function emailRetryMinutes(admin: ReturnType<typeof createAdminClient>): Promise<number> {
  const { data } = await admin.from("settings").select("email_retry_minutes").eq("id", 1).maybeSingle();
  return data?.email_retry_minutes ?? 30;
}
