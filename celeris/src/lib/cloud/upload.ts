// Encrypts files in the browser and uploads them straight to R2 with presigned multipart URLs.
import { CHUNK_SIZE, chunkCount, encryptedSize } from "./constants";
import { encryptChunk, encryptMeta, generateKey } from "./crypto";

const CONCURRENCY = 4;
const RETRIES = 3;

export type UploadResult = { shareId: string; link: string; expiresAt: string };

type CreatedShare = { shareId: string; files: { fileId: string; position: number; partUrls: string[] }[] };

async function api<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body as T;
}

function putPart(url: string, body: Uint8Array, onProgress: (sent: number) => void, signal: AbortSignal) {
  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => {
      // ETag is only readable if the bucket's CORS rule exposes it.
      const etag = xhr.getResponseHeader("ETag");
      if (xhr.status >= 200 && xhr.status < 300 && etag) resolve(etag);
      else reject(new Error(etag ? `Upload failed (${xhr.status})` : "Upload blocked: storage CORS must expose ETag"));
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(body as BufferSource as XMLHttpRequestBodyInit);
  });
}

export async function uploadShare(
  files: File[],
  duration: number,
  onProgress: (uploaded: number, total: number) => void,
  signal: AbortSignal,
): Promise<UploadResult> {
  if (files.some((f) => f.size === 0)) throw new Error("Empty files cannot be uploaded.");

  const { key, fragment } = await generateKey();
  const metas = await Promise.all(
    files.map((f, i) => encryptMeta(key, i, { name: f.name, type: f.type, size: f.size })),
  );

  const created = await api<CreatedShare>("/api/cloud/shares", {
    method: "POST",
    body: JSON.stringify({ duration, files: files.map((f, i) => ({ size: f.size, encryptedMeta: metas[i] })) }),
    signal,
  });

  const total = files.reduce((s, f) => s + encryptedSize(f.size), 0);
  const inFlight = new Map<string, number>();
  let done = 0;
  const report = () => onProgress(done + [...inFlight.values()].reduce((a, b) => a + b, 0), total);

  const etags = created.files.map((f) => new Array<string>(f.partUrls.length));
  const queue = created.files.flatMap((f) => f.partUrls.map((url, part) => ({ file: f.position, part, url })));

  const work = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const file = files[job.file];
      const n = chunkCount(file.size);
      const plain = await file.slice(job.part * CHUNK_SIZE, (job.part + 1) * CHUNK_SIZE).arrayBuffer();
      const body = await encryptChunk(key, job.file, job.part, job.part === n - 1, plain);
      const id = `${job.file}:${job.part}`;

      for (let attempt = 1; ; attempt++) {
        try {
          etags[job.file][job.part] = await putPart(job.url, body, (sent) => {
            inFlight.set(id, sent);
            report();
          }, signal);
          break;
        } catch (e) {
          inFlight.delete(id);
          if (signal.aborted || attempt >= RETRIES) throw e;
          await new Promise((r) => setTimeout(r, 1000 * attempt));
        }
      }
      inFlight.delete(id);
      done += body.length;
      report();
    }
  };

  try {
    await Promise.all(Array.from({ length: CONCURRENCY }, work));
    const { expiresAt } = await api<{ expiresAt: string }>(`/api/cloud/shares/${created.shareId}/complete`, {
      method: "POST",
      body: JSON.stringify({
        files: created.files.map((f) => ({
          fileId: f.fileId,
          parts: etags[f.position].map((etag, i) => ({ partNumber: i + 1, etag })),
        })),
      }),
      signal,
    });
    return { shareId: created.shareId, link: `${location.origin}/download/${created.shareId}#${fragment}`, expiresAt };
  } catch (e) {
    queue.length = 0; // stop the other workers picking up more parts
    // Free the reserved quota right away instead of waiting for the upload deadline.
    fetch(`/api/cloud/shares/${created.shareId}`, { method: "DELETE" }).catch(() => {});
    throw e;
  }
}
