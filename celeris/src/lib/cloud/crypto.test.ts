/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { CHUNK_SIZE, chunkCount, encryptedSize } from "./constants";
import { decryptMeta, decryptStream, encryptChunk, encryptMeta, generateKey, importKey } from "./crypto";

async function encryptFile(key: CryptoKey, position: number, data: Uint8Array) {
  const parts: Uint8Array[] = [];
  const n = chunkCount(data.length);
  for (let i = 0; i < n; i++) {
    parts.push(await encryptChunk(key, position, i, i === n - 1, data.subarray(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE) as BufferSource));
  }
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

// Feeds bytes in uneven slices, like a real network stream.
function streamOf(bytes: Uint8Array, sliceSize: number) {
  let off = 0;
  return new ReadableStream<Uint8Array>({
    pull(c) {
      if (off >= bytes.length) return c.close();
      c.enqueue(bytes.slice(off, off + sliceSize));
      off += sliceSize;
    },
  });
}

async function decryptAll(key: CryptoKey, position: number, size: number, ct: Uint8Array, slice = 777_777) {
  const out: Uint8Array[] = [];
  for await (const chunk of decryptStream(key, position, size, streamOf(ct, slice))) out.push(chunk);
  return Buffer.concat(out);
}

const random = (n: number) => {
  const b = new Uint8Array(n);
  for (let i = 0; i < n; i += 65536) crypto.getRandomValues(b.subarray(i, i + 65536));
  return b;
};

describe("cloud crypto", () => {
  test("key survives the URL fragment", async () => {
    const { key, fragment } = await generateKey();
    expect(fragment).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const meta = await encryptMeta(key, 3, { name: "a.txt", type: "text/plain", size: 5 });
    expect(await decryptMeta(await importKey(fragment), 3, meta)).toEqual({ name: "a.txt", type: "text/plain", size: 5 });
  });

  for (const size of [1, CHUNK_SIZE - 1, CHUNK_SIZE, CHUNK_SIZE + 1, 2 * CHUNK_SIZE + 5]) {
    test(`round trip ${size} bytes`, async () => {
      const { key } = await generateKey();
      const data = random(size);
      const ct = await encryptFile(key, 2, data);
      expect(ct.length).toBe(encryptedSize(size));
      expect(Buffer.compare(await decryptAll(key, 2, size, ct), Buffer.from(data))).toBe(0);
    });
  }

  test("dropping the last chunk fails", async () => {
    const { key } = await generateKey();
    const size = 2 * CHUNK_SIZE + 5;
    const ct = await encryptFile(key, 0, random(size));
    const truncated = ct.subarray(0, encryptedSize(2 * CHUNK_SIZE));
    await expect(decryptAll(key, 0, size, truncated)).rejects.toThrow();
    // Even if the attacker also lies about the size, the missing "last" marker is caught.
    await expect(decryptAll(key, 0, 2 * CHUNK_SIZE, truncated)).rejects.toThrow();
  });

  test("extra data fails", async () => {
    const { key } = await generateKey();
    const ct = await encryptFile(key, 0, random(10));
    await expect(decryptAll(key, 0, 10, Buffer.concat([ct, new Uint8Array(1)]))).rejects.toThrow();
  });

  test("tampered byte or wrong file position fails", async () => {
    const { key } = await generateKey();
    const ct = await encryptFile(key, 0, random(1000));
    const bad = ct.slice();
    bad[10] ^= 1;
    await expect(decryptAll(key, 0, 1000, bad)).rejects.toThrow();
    await expect(decryptAll(key, 1, 1000, ct)).rejects.toThrow();
  });
});
