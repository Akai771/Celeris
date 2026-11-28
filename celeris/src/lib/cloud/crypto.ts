// Browser-side end-to-end encryption for cloud shares (Web Crypto, AES-256-GCM).
// The key never leaves the browser except inside the link's #fragment, which is not sent to the server.
//
// IV layout (12 bytes): [kind u8][0 0 0][file position u32][chunk index u32].
// Every share has its own random key, so (kind, position, chunk) never repeats under one key.

import { CHUNK_SIZE, GCM_TAG_BYTES, chunkCount } from "./constants";

const KIND_DATA = 0;
const KIND_META = 1;
const enc = new TextEncoder();
const dec = new TextDecoder();
// The final chunk is authenticated as final, so cutting chunks off the end fails decryption.
const AAD_MORE = enc.encode("celeris-v1:more");
const AAD_LAST = enc.encode("celeris-v1:last");

export type FileMeta = { name: string; type: string; size: number };

function iv(kind: number, position: number, chunk: number) {
  const buf = new Uint8Array(12);
  const view = new DataView(buf.buffer);
  view.setUint8(0, kind);
  view.setUint32(4, position);
  view.setUint32(8, chunk);
  return buf;
}

const toB64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const toB64Url = (bytes: Uint8Array) => toB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64Url = (s: string) => fromB64(s.replace(/-/g, "+").replace(/_/g, "/"));

export async function generateKey() {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", key));
  return { key, fragment: toB64Url(raw) };
}

export async function importKey(fragment: string) {
  const raw = fromB64Url(fragment);
  if (raw.length !== 32) throw new Error("Invalid key in link");
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
}

export async function encryptMeta(key: CryptoKey, position: number, meta: FileMeta) {
  const data = enc.encode(JSON.stringify(meta));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv(KIND_META, position, 0) }, key, data);
  return toB64(new Uint8Array(ct));
}

export async function decryptMeta(key: CryptoKey, position: number, b64: string): Promise<FileMeta> {
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv(KIND_META, position, 0) }, key, fromB64(b64));
  return JSON.parse(dec.decode(pt));
}

export async function encryptChunk(key: CryptoKey, position: number, index: number, last: boolean, data: BufferSource) {
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv(KIND_DATA, position, index), additionalData: last ? AAD_LAST : AAD_MORE },
    key,
    data,
  );
  return new Uint8Array(ct);
}

export async function decryptChunk(key: CryptoKey, position: number, index: number, last: boolean, data: BufferSource) {
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv(KIND_DATA, position, index), additionalData: last ? AAD_LAST : AAD_MORE },
    key,
    data,
  );
  return new Uint8Array(pt);
}

// Turns a stream of ciphertext (any read sizes) into decrypted chunks, checking the chunk count
// against the size from the (authenticated) metadata.
export async function* decryptStream(
  key: CryptoKey,
  position: number,
  size: number,
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<Uint8Array> {
  const total = chunkCount(size);
  const reader = stream.getReader();
  const block = CHUNK_SIZE + GCM_TAG_BYTES;
  let pending: Uint8Array[] = [];
  let pendingLen = 0;
  let index = 0;

  const take = (n: number) => {
    const out = new Uint8Array(n);
    let off = 0;
    while (off < n) {
      const head = pending[0];
      const need = n - off;
      if (head.length <= need) {
        out.set(head, off);
        off += head.length;
        pending.shift();
      } else {
        out.set(head.subarray(0, need), off);
        pending[0] = head.subarray(need);
        off += need;
      }
    }
    pendingLen -= n;
    return out;
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (value) {
      pending.push(value);
      pendingLen += value.length;
    }
    // Hold back the final block until the stream ends, so we know it is the last one.
    while (pendingLen > block || (pendingLen === block && index < total - 1)) {
      if (index >= total) throw new Error("File is larger than expected");
      yield await decryptChunk(key, position, index, false, take(block));
      index++;
    }
    if (done) break;
  }

  if (index !== total - 1 || pendingLen === 0) throw new Error("File is incomplete or corrupted");
  yield await decryptChunk(key, position, index, true, take(pendingLen));
  pending = [];
}
