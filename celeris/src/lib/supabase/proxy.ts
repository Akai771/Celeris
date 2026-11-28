import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";

// Routes that need a signed-in user. P2P (/share/*) stays public.
const PROTECTED_PREFIXES = ["/cloud", "/account"];
// Auth pages a signed-in user has no reason to see.
const GUEST_ONLY = ["/auth/login", "/auth/signup", "/auth/forgot-password"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Do not put code between createServerClient and getClaims: it refreshes the session cookie.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    const res = NextResponse.redirect(url);
    // Carry refreshed auth cookies over to the redirect.
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!signedIn && PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    const res = redirectTo("/auth/login");
    res.headers.set("location", `${res.headers.get("location")}?next=${encodeURIComponent(pathname + search)}`);
    return res;
  }

  if (signedIn && GUEST_ONLY.includes(pathname)) {
    return redirectTo("/cloud");
  }

  return response;
}
