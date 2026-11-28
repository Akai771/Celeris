"use client";

import { useActionState } from "react";
import { forgotPassword } from "@/app/auth/actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-bits";
import { Turnstile } from "@/components/auth/turnstile";

export function ForgotForm() {
  const [state, action] = useActionState(forgotPassword, undefined);
  if (state?.message) return <FormMessage state={state} />;

  return (
    <form action={action} className="space-y-4">
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Turnstile resetSignal={state} />
      <FormMessage state={state} />
      <SubmitButton>Send reset link</SubmitButton>
    </form>
  );
}
