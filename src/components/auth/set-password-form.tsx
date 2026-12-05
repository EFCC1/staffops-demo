"use client";

import { useActionState, useEffect, useRef } from "react";
import { setPassword, type FormState } from "@/app/actions/auth";
import { FormAlert, PasswordField, SubmitButton } from "./form-fields";

export function SetPasswordForm() {
  const [state, action] = useActionState<FormState | undefined, FormData>(setPassword, undefined);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.fieldErrors?.password) passwordRef.current?.focus();
    else if (state.fieldErrors?.confirm) confirmRef.current?.focus();
    else if (state.formError) alertRef.current?.focus();
  }, [state]);

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {state?.formError && <FormAlert ref={alertRef}>{state.formError}</FormAlert>}
      <PasswordField
        ref={passwordRef}
        name="password"
        label="New password"
        hint="At least 10 characters."
        autoComplete="new-password"
        minLength={10}
        error={state?.fieldErrors?.password}
        required
      />
      <PasswordField
        ref={confirmRef}
        name="confirm"
        label="Confirm password"
        autoComplete="new-password"
        error={state?.fieldErrors?.confirm}
        required
      />
      <SubmitButton pendingText="Saving…">Save password</SubmitButton>
    </form>
  );
}
