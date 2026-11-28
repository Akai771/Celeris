"use client";

import { useActionState } from "react";
import { resetPassword } from "@/app/auth/actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-bits";

export function ResetForm() {
  const [state, action] = useActionState(resetPassword, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      <FormMessage state={state} />
      <SubmitButton>Update password</SubmitButton>
    </form>
  );
}
