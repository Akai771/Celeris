import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-redirect";

// Lands here from: email confirmation, password reset, and OAuth (Google later).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  // PKCE links carry ?code=; custom email templates can send ?token_hash=&type= instead (works across browsers).
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("Missing auth code") };

  if (error) {
    return NextResponse.redirect(`${origin}/auth/login?error=${encodeURIComponent("That link is invalid or has expired.")}`);
  }
  return NextResponse.redirect(`${origin}${next}`);
}
