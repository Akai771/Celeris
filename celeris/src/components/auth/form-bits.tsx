"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AuthState } from "@/app/auth/actions";

export function Field({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={props.id ?? props.name} className="text-sm font-medium">
        {label}
      </label>
      <Input id={props.id ?? props.name} className="h-11 rounded-xl border-border bg-transparent px-3.5 transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary focus-visible:ring-offset-0" {...props} />
    </div>
  );
}

export function SubmitButton({ children, variant }: { children: React.ReactNode; variant?: "default" | "destructive" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} className="h-11 w-full rounded-full font-semibold" disabled={pending}>
      {pending && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  );
}

export function FormMessage({ state }: { state: AuthState }) {
  if (!state?.error && !state?.message) return null;
  const isError = Boolean(state.error);
  return (
    <p
      role={isError ? "alert" : "status"}
      className={`rounded-2xl border px-4 py-3 text-sm ${
        isError ? "border-red-500/30 bg-red-500/5 text-red-500" : "border-green-500/30 bg-green-500/5 text-green-600 dark:text-green-400"
      }`}
    >
      {state.error ?? state.message}
    </p>
  );
}
