import "server-only";
import { AbortMultipartUploadCommand, DeleteObjectsCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { r2, R2_BUCKET } from "@/lib/r2";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const jsonError = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function getUser() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, user: data.user } : null;
}

type FileRef = { object_key: string; upload_id: string | null; completed: boolean };

// Removes every R2 trace of a share: finished objects and half-done multipart uploads.
export async function deleteShareObjects(files: FileRef[]) {
  if (files.length === 0) return;
  await Promise.all(
    files
      .filter((f) => !f.completed && f.upload_id)
      .map((f) =>
        r2
          .send(new AbortMultipartUploadCommand({ Bucket: R2_BUCKET, Key: f.object_key, UploadId: f.upload_id! }))
          .catch((e) => {
            if (e?.name !== "NoSuchUpload") throw e;
          }),
      ),
  );
  // DeleteObjects takes up to 1000 keys; a share has at most 100 files.
  const res = await r2.send(
    new DeleteObjectsCommand({
      Bucket: R2_BUCKET,
      Delete: { Objects: files.map((f) => ({ Key: f.object_key })), Quiet: true },
    }),
  );
  if (res.Errors?.length) throw new Error(`R2 delete failed for ${res.Errors.length} object(s)`);
}
