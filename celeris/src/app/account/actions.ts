"use server";

import { redirect } from "next/navigation";
import { LIMITS, TOO_MANY, rateLimit } from "@/lib/abuse";
import { deleteShareObjects } from "@/lib/cloud/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { AuthState } from "@/app/auth/actions";

const MIN_PASSWORD = 8;

async function currentUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, user: data.user } : null;
}

export async function changePassword(_: AuthState, formData: FormData): Promise<AuthState> {
  const auth = await currentUser();
  if (!auth?.user.email) return { error: "Sign in again to change your password." };

  const current = formData.get("current");
  const password = formData.get("password");
  const confirm = formData.get("confirm");
  if (typeof current !== "string" || !current) return { error: "Enter your current password." };
  if (typeof password !== "string" || password.length < MIN_PASSWORD) {
    return { error: `New password must be at least ${MIN_PASSWORD} characters.` };
  }
  if (password !== confirm) return { error: "New passwords do not match." };

  // Same bucket as sign-in, so this form cannot be used to guess the current password.
  if (!(await rateLimit(`signin:email:${auth.user.email.toLowerCase()}`, LIMITS.signInEmail))) {
    return { error: TOO_MANY };
  }
  const { error: wrong } = await auth.supabase.auth.signInWithPassword({ email: auth.user.email, password: current });
  if (wrong) return { error: "Current password is incorrect." };

  const { error } = await auth.supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  return { message: "Password updated." };
}

export async function deleteAccount(_: AuthState, formData: FormData): Promise<AuthState> {
  const auth = await currentUser();
  if (!auth) return { error: "Sign in again to delete your account." };
  if (formData.get("confirm") !== "DELETE") return { error: 'Type DELETE to confirm.' };

  const admin = createAdminClient();
  const { data: shares, error } = await admin
    .from("shares")
    .select("id, share_files (object_key, upload_id, completed)")
    .eq("user_id", auth.user.id);
  if (error) return { error: "Could not delete your account. Try again." };

  // Files first: once the user is gone, the rows (and their object keys) cascade away.
  try {
    for (const s of shares) await deleteShareObjects(s.share_files);
  } catch (e) {
    console.error("account delete: R2 cleanup failed", auth.user.id, e);
    return { error: "Could not delete your files. Try again." };
  }

  const { error: delErr } = await admin.auth.admin.deleteUser(auth.user.id);
  if (delErr) {
    console.error("account delete failed", auth.user.id, delErr);
    return { error: "Could not delete your account. Try again." };
  }
  await auth.supabase.auth.signOut();
  redirect("/?account=deleted");
}
