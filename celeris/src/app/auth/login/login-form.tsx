"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signIn } from "@/app/auth/actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-bits";
import { OAuthButtons } from "@/components/auth/oauth-buttons";

export function LoginForm({ next, initialError }: { next?: string; initialError?: string }) {
  const [state, action] = useActionState(signIn, initialError ? { error: initialError } : undefined);

  return (
    <>
      <OAuthButtons next={next} />
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <div className="space-y-1.5">
          <Field label="Password" name="password" type="password" autoComplete="current-password" required />
          <Link href="/auth/forgot-password" className="block text-right text-xs text-muted-foreground transition-colors hover:text-primary">
            Forgot password?
          </Link>
        </div>
        <FormMessage state={state} />
        <SubmitButton>Sign in</SubmitButton>
      </form>
    </>
  );
}
