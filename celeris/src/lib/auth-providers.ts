import type { Provider } from "@supabase/supabase-js";

// OAuth buttons shown on login/signup. To enable Google: turn it on in Supabase (Auth > Providers),
// add the redirect URL <site>/auth/callback there, then uncomment the entry below.
export const OAUTH_PROVIDERS: { id: Provider; label: string }[] = [
  // { id: "google", label: "Continue with Google" },
];
