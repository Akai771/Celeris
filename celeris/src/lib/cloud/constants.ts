// Shared by browser and server. Changing CHUNK_SIZE breaks downloads of files already uploaded.

export const MAX_UPLOAD_BYTES = 2 * 1024 ** 3; // per upload and per-user active total
export const MAX_FILES = 100;
export const MAX_META_LENGTH = 4096;

export const EXPIRY_OPTIONS = [
  { seconds: 900, label: "15 minutes", short: "15m" },
  { seconds: 1800, label: "30 minutes", short: "30m" },
  { seconds: 3600, label: "1 hour", short: "1h" },
  { seconds: 21600, label: "6 hours", short: "6h" },
  { seconds: 86400, label: "24 hours", short: "24h" },
] as const;
export const ALLOWED_DURATIONS: readonly number[] = EXPIRY_OPTIONS.map((o) => o.seconds);

// Each plaintext chunk is encrypted separately (AES-GCM adds a 16-byte tag) and uploaded as one
// multipart part. R2 needs every part but the last to be the same size and at least 5 MiB.
export const CHUNK_SIZE = 8 * 1024 ** 2;
export const GCM_TAG_BYTES = 16;

export const chunkCount = (size: number) => Math.ceil(size / CHUNK_SIZE);
export const encryptedSize = (size: number) => size + chunkCount(size) * GCM_TAG_BYTES;
// Encrypted byte length of part `i` (0-based); the last part holds the remainder.
export const partLength = (size: number, i: number) => Math.min(CHUNK_SIZE, size - i * CHUNK_SIZE) + GCM_TAG_BYTES;

export const REPORT_REASONS = [
  { value: "malware", label: "Malware or virus" },
  { value: "illegal", label: "Illegal content" },
  { value: "copyright", label: "Copyright infringement" },
  { value: "spam", label: "Spam or scam" },
  { value: "other", label: "Something else" },
] as const;
