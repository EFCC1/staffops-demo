import type { Metadata } from "next";
import { DemoButton, LoginForm } from "@/components/auth/login-form";
import { FormNotice } from "@/components/auth/form-fields";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to StaffOps.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const next = one(params.next);
  const signedOut = one(params.signed_out) === "1";
  const linkError = one(params.error) === "link";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Sign in to StaffOps</h1>
        <p className="text-[15px] text-muted-foreground">Use the email address you were invited with.</p>
      </div>

      {signedOut && <FormNotice>You have signed out.</FormNotice>}
      {linkError && (
        <FormNotice tone="warn">
          That link has expired or has already been used. Reset your password below, or ask your manager to send a new invite.
        </FormNotice>
      )}

      <div className="rounded-xl bg-card p-5 shadow-xs ring-1 ring-border sm:p-6">
        <LoginForm next={next} />
      </div>

      <section aria-labelledby="demo-heading" className="flex flex-col gap-4 border-t pt-6">
        <div className="flex flex-col gap-1">
          <h2 id="demo-heading" className="text-sm font-semibold">
            Viewing the demo
          </h2>
          <p className="text-sm text-muted-foreground">Sign in to a demo account with sample data. Nothing you do affects a real business.</p>
        </div>
        <div className="flex flex-col gap-3">
          <DemoButton role="manager" label="View demo as manager" helper="Approve timesheets, send invoices and run payroll." />
          <DemoButton role="employee" label="View demo as employee" helper="Fill in and submit a weekly timesheet." />
        </div>
      </section>
    </div>
  );
}
