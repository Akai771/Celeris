"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-bits";
import { changePassword, deleteAccount } from "./actions";

export function ChangePasswordForm() {
  const [state, action] = useActionState(changePassword, undefined);
  return (
    // key resets the fields after a successful change
    <form key={state?.message} action={action} className="space-y-4">
      <Field label="Current password" name="current" type="password" autoComplete="current-password" required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      <FormMessage state={state} />
      <div className="sm:w-48">
        <SubmitButton>Update password</SubmitButton>
      </div>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteAccount, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field label='Type "DELETE" to confirm' name="confirm" autoComplete="off" required pattern="DELETE" />
      <FormMessage state={state} />
      <div className="sm:w-48">
        <SubmitButton variant="destructive">Delete my account</SubmitButton>
      </div>
    </form>
  );
}
