import { renderEmail, type EmailContent } from "./layout";

// Copy: COPY.md, "Emails", Password reset.
export function passwordResetEmail({ email, url }: { email: string; url: string }): EmailContent & { subject: string } {
  return {
    subject: "Reset your StaffOps password",
    ...renderEmail({
      heading: "Reset your StaffOps password",
      paragraphs: [
        `We received a request to reset the password for ${email}. Choose a new password with the button below. The link works once and expires in 24 hours.`,
      ],
      button: { label: "Choose a new password", url },
      footer: "If you did not ask for this, ignore this email. Your password stays the same.",
    }),
  };
}
