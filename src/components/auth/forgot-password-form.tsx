"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { requestPasswordReset, type FormState } from "@/app/actions/auth";
import { FormAlert, SubmitButton, TextField } from "./form-fields";

export function ForgotPasswordForm() {
  const [state, action] = useActionState<FormState | undefined, FormData>(requestPasswordReset, undefined);
  const emailRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.done) doneRef.current?.focus();
    else if (state.fieldErrors?.email) emailRef.current?.focus();
    else if (state.formError) alertRef.current?.focus();
  }, [state]);

  if (state?.done) {
    return (
      <div className="flex flex-col gap-3">
        <h1 ref={doneRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">
          Check your email
        </h1>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          If <span className="font-medium text-foreground">{state.values?.email}</span> has a StaffOps account, a reset link is on its way.
          The link works once and expires in 24 hours.
        </p>
        <BackToSignIn />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Reset your password</h1>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          Enter the email address you sign in with. We will email you a link to choose a new password.
        </p>
      </div>
      <form action={action} noValidate className="flex flex-col gap-5">
        {state?.formError && <FormAlert ref={alertRef}>{state.formError}</FormAlert>}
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
        <SubmitButton pendingText="Sending…">Send reset link</SubmitButton>
      </form>
      <BackToSignIn />
    </div>
  );
}

function BackToSignIn() {
  return (
    <Link
      href="/login"
      className="self-start rounded text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      Back to sign in
    </Link>
  );
}
