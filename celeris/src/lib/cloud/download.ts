// Fetches a share's encrypted files and decrypts them in the browser.
import { decryptMeta, decryptStream, importKey, type FileMeta } from "./crypto";

export type SharedFile = FileMeta & { id: string; position: number; url: string };
export type OpenedShare = { key: CryptoKey; expiresAt: string; files: SharedFile[] };

type ApiFile = { id: string; position: number; size: number; encryptedMeta: string; url: string };

export async function openShare(id: string, fragment: string): Promise<OpenedShare> {
  if (!fragment) throw new Error("This link is missing its decryption key. Ask the sender for the full link.");
  let key: CryptoKey;
  try {
    key = await importKey(fragment);
  } catch {
    throw new Error("This link's decryption key is invalid. Ask the sender for the full link.");
  }

  const res = await fetch(`/api/cloud/shares/${encodeURIComponent(id)}`, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "Could not open this link.");

  try {
    const files = await Promise.all(
      (body.files as ApiFile[]).map(async (f) => ({
        ...(await decryptMeta(key, f.position, f.encryptedMeta)),
        id: f.id,
        position: f.position,
        url: f.url,
      })),
    );
    return { key, expiresAt: body.expiresAt, files };
  } catch {
    throw new Error("Could not decrypt these files. The link may be incomplete or wrong.");
  }
}

type SaveTarget = { write(chunk: Uint8Array): Promise<void>; close(): Promise<void>; abort(): Promise<void> };

// Streams straight to disk where the browser supports it (Chrome, Edge); otherwise builds a Blob,
// which browsers can page to disk for large files.
async function saveTarget(meta: FileMeta): Promise<SaveTarget> {
  const picker = (window as unknown as { showSaveFilePicker?: (o: object) => Promise<FileSystemFileHandle> })
    .showSaveFilePicker;
  if (picker) {
    const handle = await picker({ suggestedName: meta.name });
    const writable = await handle.createWritable();
    return {
      write: (c) => writable.write(c as BufferSource as FileSystemWriteChunkType),
      close: () => writable.close(),
      abort: () => writable.abort(),
    };
  }
  const parts: Blob[] = [];
  return {
    write: async (c) => void parts.push(new Blob([c as BufferSource])),
    close: async () => {
      const url = URL.createObjectURL(new Blob(parts, { type: meta.type || "application/octet-stream" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: meta.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
    abort: async () => void (parts.length = 0),
  };
}

// Call straight from a click handler: the save dialog needs the user gesture.
export async function downloadFile(
  key: CryptoKey,
  file: SharedFile,
  onProgress: (received: number) => void,
  signal: AbortSignal,
) {
  const target = await saveTarget(file);
  try {
    const res = await fetch(file.url, { signal });
    if (!res.ok || !res.body) throw new Error("Download failed. The link may have expired.");
    let received = 0;
    for await (const chunk of decryptStream(key, file.position, file.size, res.body)) {
      await target.write(chunk);
      received += chunk.length;
      onProgress(received);
    }
    await target.close();
  } catch (e) {
    await target.abort().catch(() => {});
    throw e;
  }
}
