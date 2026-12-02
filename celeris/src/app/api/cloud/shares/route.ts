import { CreateMultipartUploadCommand, UploadPartCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { NextResponse, type NextRequest } from "next/server";
import { ALLOWED_DURATIONS, MAX_FILES, MAX_META_LENGTH, MAX_UPLOAD_BYTES, chunkCount, partLength } from "@/lib/cloud/constants";
import { deleteShareObjects, getUser, jsonError } from "@/lib/cloud/server";
import { r2, R2_BUCKET } from "@/lib/r2";
import { createAdminClient } from "@/lib/supabase/admin";
import { LIMITS, TOO_MANY, rateLimit } from "@/lib/abuse";

const UPLOAD_URL_TTL = 6 * 3600; // matches the 6-hour upload deadline set by create_share()

type FileInput = { size: number; encryptedMeta: string };

function parseBody(body: unknown): { duration: number; files: FileInput[] } | string {
  if (!body || typeof body !== "object") return "Invalid request.";
  const { duration, files } = body as { duration?: unknown; files?: unknown };
  if (typeof duration !== "number" || !ALLOWED_DURATIONS.includes(duration)) return "Invalid expiry time.";
  if (!Array.isArray(files) || files.length === 0 || files.length > MAX_FILES) {
    return `Choose between 1 and ${MAX_FILES} files.`;
  }
  let total = 0;
  for (const f of files) {
    if (!f || !Number.isSafeInteger(f.size) || f.size <= 0) return "Invalid file size.";
    if (typeof f.encryptedMeta !== "string" || !f.encryptedMeta || f.encryptedMeta.length > MAX_META_LENGTH) {
      return "Invalid file metadata.";
    }
    total += f.size;
  }
  if (total > MAX_UPLOAD_BYTES) return "Uploads are limited to 2 GB.";
  return { duration, files: files as FileInput[] };
}

// Reserves quota, starts one multipart upload per file and returns presigned part URLs.
export async function POST(req: NextRequest) {
  const auth = await getUser();
  if (!auth) return jsonError(401, "Sign in to upload.");
  if (!(await rateLimit(`share:create:${auth.user.id}`, LIMITS.createShareUser))) return jsonError(429, TOO_MANY);

  const parsed = parseBody(await req.json().catch(() => null));
  if (typeof parsed === "string") return jsonError(400, parsed);

  const { data: rows, error } = await auth.supabase.rpc("create_share", {
    p_duration: parsed.duration,
    p_files: parsed.files.map((f) => ({ size: f.size, encrypted_meta: f.encryptedMeta })),
  });
  if (error) {
    if (error.hint === "quota") {
      return jsonError(409, "Not enough space: your active uploads plus this one would exceed 2 GB.");
    }
    if (error.hint === "upload_limit") return jsonError(413, "Uploads are limited to 2 GB.");
    console.error("create_share failed", error);
    return jsonError(500, "Could not create the upload.");
  }

  const admin = createAdminClient();
  const shareId = rows[0].share_id;
  const started: { object_key: string; upload_id: string | null; completed: boolean }[] = [];

  try {
    const files = await Promise.all(
      rows.map(async (row) => {
        const { UploadId } = await r2.send(
          new CreateMultipartUploadCommand({
            Bucket: R2_BUCKET,
            Key: row.object_key,
            ContentType: "application/octet-stream",
          }),
        );
        if (!UploadId) throw new Error("R2 returned no UploadId");
        started.push({ object_key: row.object_key, upload_id: UploadId, completed: false });

        const { error: updErr } = await admin.from("share_files").update({ upload_id: UploadId }).eq("id", row.file_id);
        if (updErr) throw updErr;

        const size = parsed.files[row.file_position].size;
        const parts = chunkCount(size);
        const partUrls = await Promise.all(
          Array.from({ length: parts }, (_, i) =>
            getSignedUrl(
              r2,
              // Signing the exact encrypted part length stops a client parking more data than it reserved.
              new UploadPartCommand({
                Bucket: R2_BUCKET,
                Key: row.object_key,
                UploadId,
                PartNumber: i + 1,
                ContentLength: partLength(size, i),
              }),
              { expiresIn: UPLOAD_URL_TTL },
            ),
          ),
        );
        return { fileId: row.file_id, position: row.file_position, partUrls };
      }),
    );
    return NextResponse.json({ shareId, files: files.sort((a, b) => a.position - b.position) });
  } catch (e) {
    console.error("starting uploads failed", e);
    // Give the quota back and drop any uploads that did start.
    await deleteShareObjects(started).catch((err) => console.error("rollback cleanup failed", err));
    await admin.from("shares").delete().eq("id", shareId);
    return jsonError(500, "Could not start the upload.");
  }
}
