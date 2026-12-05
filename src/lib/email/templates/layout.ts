// Shared HTML and plain-text layout for every StaffOps email: clean, single column, works in
// every mail client (tables and inline styles only).

export interface EmailContent {
  html: string;
  text: string;
}

export interface EmailParts {
  /** Main heading inside the email. */
  heading: string;
  /** Paragraphs of body text (plain text, escaped here). */
  paragraphs: string[];
  /** The main action. */
  button?: { label: string; url: string };
  /** Small print under the button. */
  footer?: string;
}

/** Placeholder the email module replaces with the sandbox notice (or removes in live mode). */
export const SANDBOX_NOTICE_SLOT = "<!--SANDBOX_NOTICE-->";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderEmail({ heading, paragraphs, button, footer }: EmailParts): EmailContent {
  const font = "font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;";
  const body = paragraphs
    .map((p) => `<p style="${font}margin:0 0 16px;font-size:15px;line-height:1.6;color:#0f172a;">${escapeHtml(p)}</p>`)
    .join("");
  const action = button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="border-radius:8px;background:#0f766e;">` +
      `<a href="${escapeHtml(button.url)}" style="${font}display:inline-block;padding:12px 20px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${escapeHtml(button.label)}</a>` +
      `</td></tr></table>` +
      `<p style="${font}margin:0 0 16px;font-size:13px;line-height:1.5;color:#475569;">If the button does not work, copy this link into your browser:<br><a href="${escapeHtml(button.url)}" style="color:#0f766e;word-break:break-all;">${escapeHtml(button.url)}</a></p>`
    : "";
  const small = footer
    ? `<p style="${font}margin:24px 0 0;padding-top:16px;border-top:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#475569;">${escapeHtml(footer)}</p>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:#f4f5f7;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td>${SANDBOX_NOTICE_SLOT}</td></tr>
<tr><td style="padding:0 4px 12px;${font}font-size:15px;font-weight:600;color:#0f766e;">StaffOps</td></tr>
<tr><td style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;">
<h1 style="${font}margin:0 0 16px;font-size:20px;line-height:1.3;color:#0f172a;">${escapeHtml(heading)}</h1>
${body}${action}${small}
</td></tr></table>
</td></tr></table>
</body></html>`;

  const text = [
    heading,
    "",
    ...paragraphs.flatMap((p) => [p, ""]),
    ...(button ? [`${button.label}: ${button.url}`, ""] : []),
    ...(footer ? [footer] : []),
  ]
    .join("\n")
    .trim();

  return { html, text };
}
