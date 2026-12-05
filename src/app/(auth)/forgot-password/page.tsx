import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Reset your password",
  description: "Get a link to choose a new StaffOps password.",
};

export default function ForgotPasswordPage() {
  return (
    <div className="rounded-xl bg-card p-5 shadow-xs ring-1 ring-border sm:p-6">
      <ForgotPasswordForm />
    </div>
  );
}
