import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SetPasswordForm } from "@/components/auth/set-password-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Choose a password",
  description: "Choose the password you will use to sign in to StaffOps.",
};

/** Reached from an invite or reset link: /auth/confirm signs the person in first, then sends them here. */
export default async function SetPasswordPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">This link has expired</h1>
        <p className="text-[15px] text-muted-foreground">Open the link in your email again, or request a new one.</p>
        <Button asChild className="h-11 self-start px-5 text-[15px]">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Choose a password</h1>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          You are signed in as <span className="font-medium text-foreground [overflow-wrap:anywhere]">{user.email}</span>. Choose the password you will use from
          now on.
        </p>
      </div>
      <div className="rounded-xl bg-card p-5 shadow-xs ring-1 ring-border sm:p-6">
        <SetPasswordForm />
      </div>
    </div>
  );
}
