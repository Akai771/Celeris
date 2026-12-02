/// <reference types="bun" />
import { expect, test } from "bun:test";
import { CHUNK_SIZE, GCM_TAG_BYTES, chunkCount, encryptedSize, partLength } from "./constants";

test("part lengths add up to the encrypted size", () => {
  for (const size of [1, CHUNK_SIZE - 1, CHUNK_SIZE, CHUNK_SIZE + 1, 3 * CHUNK_SIZE + 5]) {
    const parts = Array.from({ length: chunkCount(size) }, (_, i) => partLength(size, i));
    expect(parts.reduce((a, b) => a + b, 0)).toBe(encryptedSize(size));
    expect(parts.slice(0, -1).every((p) => p === CHUNK_SIZE + GCM_TAG_BYTES)).toBe(true);
  }
});
