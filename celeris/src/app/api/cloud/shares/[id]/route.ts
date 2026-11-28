import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { NextResponse, type NextRequest } from "next/server";
import { UUID_RE, deleteShareObjects, getUser, jsonError } from "@/lib/cloud/server";
import { r2, R2_BUCKET } from "@/lib/r2";
import { createAdminClient } from "@/lib/supabase/admin";
import { LIMITS, TOO_MANY, clientIp, rateLimit } from "@/lib/abuse";

type Ctx = { params: Promise<{ id: string }> };

const NOT_FOUND = "This link has expired or does not exist.";

// Public: anyone with the link can fetch the (still encrypted) files until the share expires.
export async function GET(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return jsonError(404, NOT_FOUND);
  if (!(await rateLimit(`share:open:${clientIp(req.headers)}`, LIMITS.openShareIp))) return jsonError(429, TOO_MANY);

  const admin = createAdminClient();
  const { data: share } = await admin
    .from("shares")
    .select("id, expires_at, download_count, share_files (id, position, size, encrypted_meta, object_key)")
    .eq("id", id)
    .eq("status", "ready")
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!share) return jsonError(404, NOT_FOUND);

  // URLs only need to outlive the start of the download, never the share itself.
  const secondsLeft = Math.floor((new Date(share.expires_at).getTime() - Date.now()) / 1000);
  const expiresIn = Math.max(1, Math.min(3600, secondsLeft));

  const files = await Promise.all(
    share.share_files
      .sort((a, b) => a.position - b.position)
      .map(async (f) => ({
        id: f.id,
        position: f.position,
        size: f.size,
        encryptedMeta: f.encrypted_meta,
        url: await getSignedUrl(r2, new GetObjectCommand({ Bucket: R2_BUCKET, Key: f.object_key }), { expiresIn }),
      })),
  );

  // Best-effort counter; a lost increment under concurrent opens is acceptable.
  await admin.from("shares").update({ download_count: share.download_count + 1 }).eq("id", id);

  return NextResponse.json({ expiresAt: share.expires_at, files }, { headers: { "Cache-Control": "no-store" } });
}

// Owner deletes a share early.
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const auth = await getUser();
  if (!auth) return jsonError(401, "Sign in first.");
  const { id } = await params;
  if (!UUID_RE.test(id)) return jsonError(404, "Not found.");

  const admin = createAdminClient();
  const { data: share } = await admin
    .from("shares")
    .select("id, share_files (object_key, upload_id, completed)")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (!share) return jsonError(404, "Not found.");

  try {
    await deleteShareObjects(share.share_files);
  } catch (e) {
    console.error("delete objects failed", e);
    return jsonError(502, "Could not delete the files. Try again.");
  }
  await admin.from("shares").delete().eq("id", id);
  return new NextResponse(null, { status: 204 });
}
