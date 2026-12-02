import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Set new password - Celeris", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  // Reached through the emailed link, which signs the user in via /auth/callback first.
  if (!isSupabaseConfigured) redirect("/auth/login");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/auth/login?error=${encodeURIComponent("Open the reset link from your email again.")}`);

  return (
    <AuthCard title="Set a new password" description={`For ${data.user.email}`}>
      <ResetForm />
    </AuthCard>
  );
}
