import { renderEmail, type EmailContent } from "./layout";

// Copy: COPY.md, "Emails", Invite.
export function inviteEmail({
  company,
  firstName,
  url,
}: {
  company: string;
  firstName: string;
  url: string;
}): EmailContent & { subject: string } {
  return {
    subject: `${company} has invited you to StaffOps`,
    ...renderEmail({
      heading: `${company} has invited you to StaffOps`,
      paragraphs: [
        `Hello ${firstName}. ${company} uses StaffOps to record your hours and approve your timesheets. Choose a password to sign in. The link works once and expires in 24 hours.`,
      ],
      button: { label: "Choose your password", url },
      footer: "If you were not expecting this invite, ignore this email.",
    }),
  };
}
