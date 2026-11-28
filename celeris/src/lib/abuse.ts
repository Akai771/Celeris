import "server-only";
import { createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

// All limits in one place: [max requests, window in seconds].
export const LIMITS = {
  signInIp: [10, 15 * 60],
  signInEmail: [10, 15 * 60],
  signUpIp: [5, 3600],
  forgotIp: [5, 3600],
  forgotEmail: [3, 3600],
  createShareUser: [20, 3600],
  openShareIp: [60, 60],
  reportIp: [10, 3600],
} as const satisfies Record<string, readonly [number, number]>;

export const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";

// shortcut: trusts x-forwarded-for, which is only safe behind a proxy that sets it (Vercel, Cloudflare,
// nginx). If the app is ever exposed directly, read the socket address instead.
export function clientIp(h: Headers): string {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

// Returns true when the request is allowed. Fails open: a database hiccup should not lock everyone out.
export async function rateLimit(key: string, [limit, windowSeconds]: readonly [number, number]) {
  const { data, error } = await createAdminClient().rpc("rate_limit_hit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("rate limit check failed", key, error.message);
    return true;
  }
  return data === true;
}

// Keyed hash so reports can count distinct reporters without storing IP addresses.
export function ipHash(ip: string) {
  return createHmac("sha256", process.env.SUPABASE_SECRET_KEY ?? "").update(ip).digest("hex");
}

export const isTurnstileConfigured = () => Boolean(process.env.TURNSTILE_SECRET_KEY);

// Skipped (allowed) until Turnstile keys are set, so local development works without them.
export async function verifyTurnstile(token: unknown, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (typeof token !== "string" || !token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, ...(ip !== "unknown" && { remoteip: ip }) }),
    });
    const body = (await res.json()) as { success?: boolean };
    return body.success === true;
  } catch (e) {
    console.error("turnstile verify failed", e);
    return false;
  }
}
