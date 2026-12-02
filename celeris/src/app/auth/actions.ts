"use server";

import type { Provider } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { safeNext } from "@/lib/safe-redirect";
import { LIMITS, TOO_MANY, clientIp, rateLimit, verifyTurnstile } from "@/lib/abuse";

export type AuthState = { error?: string; message?: string } | undefined;

const MIN_PASSWORD = 8;
const NOT_CONFIGURED: AuthState = { error: "Accounts are not available yet. Please try again later." };

// Links in auth emails use the configured site URL, never a request header a caller can set.
async function origin() {
  return process.env.NEXT_PUBLIC_BASE_URL ?? (await headers()).get("origin") ?? "http://localhost:3000";
}

async function ip() {
  return clientIp(await headers());
}

const CAPTCHA_FAILED: AuthState = { error: "Please complete the verification and try again." };

function field(formData: FormData, name: string) {
  const v = formData.get(name);
  return typeof v === "string" ? v.trim() : "";
}

export async function signIn(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const email = field(formData, "email");
  const password = formData.get("password");
  if (!email || typeof password !== "string" || !password) return { error: "Enter your email and password." };

  // Per IP stops one client guessing; per email stops many clients guessing one account.
  const addr = await ip();
  const allowed =
    (await rateLimit(`signin:ip:${addr}`, LIMITS.signInIp)) &&
    (await rateLimit(`signin:email:${email.toLowerCase()}`, LIMITS.signInEmail));
  if (!allowed) return { error: TOO_MANY };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  redirect(safeNext(formData.get("next")));
}

export async function signUp(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const email = field(formData, "email");
  const password = formData.get("password");
  const confirm = formData.get("confirm");
  if (!email) return { error: "Enter your email." };
  if (typeof password !== "string" || password.length < MIN_PASSWORD) {
    return { error: `Password must be at least ${MIN_PASSWORD} characters.` };
  }
  if (password !== confirm) return { error: "Passwords do not match." };

  const addr = await ip();
  if (!(await verifyTurnstile(formData.get("cf-turnstile-response"), addr))) return CAPTCHA_FAILED;
  if (!(await rateLimit(`signup:ip:${addr}`, LIMITS.signUpIp))) return { error: TOO_MANY };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await origin()}/auth/callback?next=/cloud` },
  });
  if (error) return { error: error.message };

  // Email confirmation off in Supabase: user is signed in straight away.
  if (data.session) redirect("/cloud");
  return { message: "Check your inbox to confirm your email, then sign in." };
}

export async function forgotPassword(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const email = field(formData, "email");
  if (!email) return { error: "Enter your email." };

  const addr = await ip();
  if (!(await verifyTurnstile(formData.get("cf-turnstile-response"), addr))) return CAPTCHA_FAILED;
  const allowed =
    (await rateLimit(`forgot:ip:${addr}`, LIMITS.forgotIp)) &&
    (await rateLimit(`forgot:email:${email.toLowerCase()}`, LIMITS.forgotEmail));
  if (!allowed) return { error: TOO_MANY };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origin()}/auth/callback?next=/auth/reset-password`,
  });
  // Same reply whether or not the account exists, so the form cannot be used to find registered emails.
  if (error && error.status !== 400) return { error: "Could not send the email. Try again shortly." };
  return { message: "If an account exists for that email, a reset link is on its way." };
}

export async function resetPassword(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const password = formData.get("password");
  const confirm = formData.get("confirm");
  if (typeof password !== "string" || password.length < MIN_PASSWORD) {
    return { error: `Password must be at least ${MIN_PASSWORD} characters.` };
  }
  if (password !== confirm) return { error: "Passwords do not match." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  redirect("/cloud");
}

export async function signInWithOAuth(provider: Provider, next?: string) {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(safeNext(next))}` },
  });
  if (error || !data.url) return { error: error?.message ?? "Could not start sign-in." };
  redirect(data.url);
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
