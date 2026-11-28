"use client";

import { useActionState } from "react";
import { signUp } from "@/app/auth/actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-bits";
import { Turnstile } from "@/components/auth/turnstile";
import { OAuthButtons } from "@/components/auth/oauth-buttons";

export function SignupForm() {
  const [state, action] = useActionState(signUp, undefined);

  if (state?.message) return <FormMessage state={state} />;

  return (
    <>
      <OAuthButtons />
      <form action={action} className="space-y-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
        <Turnstile resetSignal={state} />
        <FormMessage state={state} />
        <SubmitButton>Create account</SubmitButton>
      </form>
    </>
  );
}
