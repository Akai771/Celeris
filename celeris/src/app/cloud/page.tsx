import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { CloudClient } from "./cloud-client";

export const metadata: Metadata = { title: "Cloud - Celeris", robots: { index: false, follow: false } };

export default async function CloudPage() {
  // proxy.ts already redirects signed-out users; this is the authoritative check.
  if (!isSupabaseConfigured) redirect("/auth/login");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/auth/login?next=/cloud");

  // RLS limits this to the signed-in user's rows.
  const { data: shares } = await supabase
    .from("shares")
    .select("id, status, total_size, file_count, expires_at, created_at, download_count")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  return <CloudClient email={data.user.email ?? ""} shares={shares ?? []} />;
}
