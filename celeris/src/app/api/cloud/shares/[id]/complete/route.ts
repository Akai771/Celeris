import { CompleteMultipartUploadCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse, type NextRequest } from "next/server";
import { chunkCount, encryptedSize } from "@/lib/cloud/constants";
import { UUID_RE, getUser, jsonError } from "@/lib/cloud/server";
import { r2, R2_BUCKET } from "@/lib/r2";
import { createAdminClient } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ id: string }> };
type Part = { partNumber: number; etag: string };

// Finishes every multipart upload, checks stored sizes match what was reserved, then starts the expiry clock.
// Safe to retry: files already finished are skipped.
export async function POST(req: NextRequest, { params }: Ctx) {
  const auth = await getUser();
  if (!auth) return jsonError(401, "Sign in first.");
  const { id } = await params;
  if (!UUID_RE.test(id)) return jsonError(404, "Not found.");

  const body = (await req.json().catch(() => null)) as { files?: { fileId?: unknown; parts?: unknown }[] } | null;
  if (!body || !Array.isArray(body.files)) return jsonError(400, "Invalid request.");
  const partsByFile = new Map<string, Part[]>();
  for (const f of body.files) {
    if (typeof f?.fileId !== "string" || !Array.isArray(f.parts)) return jsonError(400, "Invalid request.");
    partsByFile.set(f.fileId, f.parts as Part[]);
  }

  const admin = createAdminClient();
  const { data: share } = await admin
    .from("shares")
    .select("id, duration_seconds, share_files (id, object_key, size, upload_id, completed)")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .eq("status", "uploading")
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!share) return jsonError(404, "Upload not found or already finished.");

  for (const file of share.share_files) {
    if (file.completed) continue;
    const parts = partsByFile.get(file.id);
    const valid =
      parts?.length === chunkCount(file.size) &&
      parts.every((p, i) => p?.partNumber === i + 1 && typeof p.etag === "string" && p.etag.length > 0);
    if (!valid || !file.upload_id) return jsonError(400, "Upload is incomplete. Please retry.");

    try {
      await r2.send(
        new CompleteMultipartUploadCommand({
          Bucket: R2_BUCKET,
          Key: file.object_key,
          UploadId: file.upload_id,
          MultipartUpload: { Parts: parts.map((p) => ({ PartNumber: p.partNumber, ETag: p.etag })) },
        }),
      );
      // Stops a client from reserving a small quota and uploading something bigger.
      const head = await r2.send(new HeadObjectCommand({ Bucket: R2_BUCKET, Key: file.object_key }));
      if (head.ContentLength !== encryptedSize(file.size)) {
        console.warn("size mismatch", file.object_key, head.ContentLength, encryptedSize(file.size));
        return jsonError(400, "Uploaded data does not match the declared file size.");
      }
    } catch (e) {
      console.error("complete upload failed", file.object_key, e);
      return jsonError(502, "Could not finish the upload. Please retry.");
    }
    await admin.from("share_files").update({ completed: true }).eq("id", file.id);
  }

  const now = Date.now();
  const expiresAt = new Date(now + share.duration_seconds * 1000).toISOString();
  const { data: updated } = await admin
    .from("shares")
    .update({ status: "ready", completed_at: new Date(now).toISOString(), expires_at: expiresAt })
    .eq("id", id)
    .eq("status", "uploading")
    .select("id")
    .maybeSingle();
  if (!updated) return jsonError(409, "Upload was already finished.");

  return NextResponse.json({ shareId: id, expiresAt });
}
