import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { deleteShareObjects, jsonError } from "@/lib/cloud/server";
import { createAdminClient } from "@/lib/supabase/admin";

const BATCH = 50;

function authorized(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const a = Buffer.from(req.headers.get("authorization") ?? "");
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Deletes expired shares (finished or abandoned) from R2, then from the database.
// Call every minute: Supabase pg_cron + pg_net, Vercel Cron (GET), or any scheduler.
async function handler(req: NextRequest) {
  if (!authorized(req)) return jsonError(401, "Unauthorized");

  const admin = createAdminClient();
  const { data: shares, error } = await admin
    .from("shares")
    .select("id, share_files (object_key, upload_id, completed)")
    .lt("expires_at", new Date().toISOString())
    .order("expires_at")
    .limit(BATCH);
  if (error) return jsonError(500, error.message);

  const deleted: string[] = [];
  let failed = 0;
  for (const share of shares) {
    try {
      await deleteShareObjects(share.share_files);
      deleted.push(share.id);
    } catch (e) {
      console.error("cleanup failed for share", share.id, e);
      failed++;
    }
  }
  if (deleted.length) await admin.from("shares").delete().in("id", deleted);

  return NextResponse.json({ deleted: deleted.length, failed, more: shares.length === BATCH });
}

export { handler as GET, handler as POST };
