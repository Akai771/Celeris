# Celeris Cloud Upload: How It Works

A guided tour of the cloud sharing feature, with file paths so you can read the code alongside.
All paths are relative to `celeris/` unless noted.

---

## 1. The one-paragraph pitch

A signed-in user picks files and an expiry time (15 min to 24 h). The browser **encrypts the files itself**, uploads the encrypted bytes **straight to Cloudflare R2** (our server never touches file data), and gets back a link like:

```
https://celerisapp.com/download/<share-id>#<secret-key>
```

The part after `#` is the decryption key. Browsers never send the `#fragment` to a server, so **Celeris cannot read the files**. Anyone with the full link can download until the timer runs out, then the files are deleted automatically.

---

## 2. The big picture

There are four players:

| Player | Role | Sees file contents? |
|---|---|---|
| **Browser** (uploader / downloader) | Encrypts, uploads, downloads, decrypts | Yes (it holds the key) |
| **Next.js server** (`src/app/api/...`) | Checks login, quotas and limits; hands out short-lived upload/download URLs | No |
| **Cloudflare R2** (S3-compatible storage) | Stores encrypted blobs | No (only ciphertext) |
| **Supabase** (Postgres + Auth) | User accounts, share records, quotas, rate limits, reports | No (only sizes, timestamps, encrypted file names) |

Why this shape:
- **Uploads bypass our server.** The server signs "presigned URLs" (temporary permission slips) and the browser PUTs bytes directly to R2. This keeps the server cheap and fast, and a 2 GB upload never streams through Next.js.
- **End-to-end encryption.** Even someone with full access to R2 and the database sees only random-looking bytes and encrypted names.

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Next.js API
  participant D as Supabase DB
  participant R as R2 storage
  B->>B: generate key, encrypt file names
  B->>S: POST /api/cloud/shares (sizes, encrypted names, expiry)
  S->>D: create_share() checks quota, inserts rows
  S->>R: start multipart upload per file
  S-->>B: presigned part URLs
  loop each 8 MB chunk (4 in parallel)
    B->>B: encrypt chunk
    B->>R: PUT encrypted chunk
  end
  B->>S: POST /api/cloud/shares/:id/complete (ETags)
  S->>R: finish multipart, check size
  S->>D: status = ready, start expiry timer
  S-->>B: ok
  B->>B: build link /download/:id#key
```

---

## 3. File map

### Browser side
| File | What it does |
|---|---|
| `src/app/cloud/page.tsx` | Server component for `/cloud`. Checks login, loads the user's active shares, renders the client UI. |
| `src/app/cloud/cloud-client.tsx` | The upload UI: dropzone, expiry picker, progress bar, list of your active links (copy / delete). |
| `src/lib/cloud/upload.ts` | **Upload engine.** Generates the key, encrypts, calls the API, uploads parts in parallel with retries. |
| `src/lib/cloud/crypto.ts` | **Encryption.** AES-256-GCM via the browser's Web Crypto API. Key generation, chunk encrypt/decrypt, streaming decrypt. |
| `src/lib/cloud/download.ts` | **Download engine.** Fetches download URLs, decrypts names, streams + decrypts files to disk. |
| `src/lib/cloud/saved-links.ts` | Remembers full links (with key) in `localStorage`, so the uploader can copy them again later. |
| `src/lib/cloud/constants.ts` | Shared limits: 2 GB, 100 files, expiry options, 8 MB chunk size, report reasons. Used by browser *and* server. |
| `src/app/download/[id]/page.tsx` | `/download/<id>` page shell (no indexing, no referrer). |
| `src/app/download/[id]/download-client.tsx` | Download UI: reads key from the URL `#`, lists files, countdown, save buttons. |
| `src/app/download/[id]/report-dialog.tsx` | "Report this link" dialog. |

### Server side
| File | What it does |
|---|---|
| `src/app/api/cloud/shares/route.ts` | `POST`: create a share, reserve quota, start uploads, return presigned part URLs. |
| `src/app/api/cloud/shares/[id]/complete/route.ts` | `POST`: finish uploads, verify sizes, mark the share ready and start the expiry clock. |
| `src/app/api/cloud/shares/[id]/route.ts` | `GET` (public): return download URLs. `DELETE` (owner): delete early. |
| `src/app/api/cloud/shares/[id]/report/route.ts` | `POST` (public): report abuse; 3 distinct reporters auto-block the link. |
| `src/app/api/cron/cleanup/route.ts` | Called every minute by a scheduler: deletes expired shares from R2 and the DB. |
| `src/lib/cloud/server.ts` | Server helpers: `getUser()`, `jsonError()`, `deleteShareObjects()` (removes R2 objects + aborts half-done uploads). |
| `src/lib/r2.ts` | The R2 client (AWS S3 SDK pointed at Cloudflare). |
| `src/lib/abuse.ts` | Rate limiter, client IP, Turnstile captcha check, IP hashing for reports. |
| `src/lib/supabase/admin.ts` | Supabase client with the secret key (bypasses row security). Used only after the server has checked the caller. |
| `src/proxy.ts` + `src/lib/supabase/proxy.ts` | Runs on every request: refreshes the login session, redirects signed-out users away from `/cloud` and `/account`. |

### Database
| File | What it does |
|---|---|
| `supabase/migrations/20261128130000_cloud_shares.sql` | Tables `shares` + `share_files`, row-level security, the `create_share()` function, backstop cleanup job. |
| `supabase/migrations/20261128160000_abuse_controls.sql` | Rate-limit table + `rate_limit_hit()`, `blocked` status, `share_reports` table. |

---

## 4. Upload flow, step by step

### Step 0: the page (`src/app/cloud/page.tsx`)
- Line 13: `supabase.auth.getUser()` checks the login. Signed out means a redirect to `/auth/login`.
- Lines 17-21: loads the user's unexpired shares. No `user_id` filter is needed in the query: **row-level security** in Postgres only returns the caller's own rows.

### Step 1: the user picks files (`src/app/cloud/cloud-client.tsx`)
- Line 128: `useDropzone` handles drag-and-drop.
- Lines 112-121: client-side checks (100 files max, 2 GB max, free space left). These are only for a friendly UI; the server re-checks everything.
- Line 136 `start()` → line 141 calls `uploadShare(files, duration, onProgress, signal)`.
- Line 142: `saveLink()` stores the full link in `localStorage`.

### Step 2: encrypt the names and ask for upload slots (`src/lib/cloud/upload.ts`)
- Line 45: `generateKey()` makes a fresh random 256-bit AES key **for this share only**.
- Lines 46-48: each file's `{ name, type, size }` is encrypted (`encryptMeta`). The server only stores the encrypted blob, so it never knows file names.
- Lines 50-54: `POST /api/cloud/shares` with the expiry and, per file, the size + encrypted metadata.

### Step 3: the server creates the share (`src/app/api/cloud/shares/route.ts`)
1. Line 35: must be signed in.
2. Line 37: rate limit, 20 shares per user per hour.
3. Line 14 `parseBody`: validates the expiry is one of the allowed values, 1-100 files, positive sizes, metadata ≤ 4 KB, total ≤ 2 GB.
4. Line 42: calls the database function **`create_share()`** (see section 8). It takes a per-user lock, checks the user's **active total stays ≤ 2 GB**, and inserts the share + file rows. The share starts as `status = 'uploading'` with a 6-hour upload deadline.
5. Line 63: for each file, starts an **R2 multipart upload** (R2 assembles many parts into one object).
6. Lines 79-90: creates one presigned URL **per 8 MB part**. Each URL is locked to the exact byte length of that encrypted part (`ContentLength`), so a client can't upload more than it reserved.
7. If anything fails (line ~98), it rolls back: aborts the started uploads and deletes the share, so the quota is freed.

### Step 4: encrypt and upload the parts (`src/lib/cloud/upload.ts`)
- Line 62: builds a queue of every part of every file.
- Line 92: runs **4 workers in parallel** (`CONCURRENCY`).
- Each worker (lines 64-89):
  - slices 8 MB of the file (line 68), so large files never fully load into memory,
  - encrypts it (line 69),
  - PUTs it to R2 with `XMLHttpRequest` (lines 19-35; XHR is used because it reports upload progress, `fetch` doesn't),
  - retries up to 3 times with growing delays (lines 72-84),
  - saves the **ETag** R2 returns (a receipt for that part).
- Progress (line 59) sums finished bytes + bytes in flight.

### Step 5: finish (`src/app/api/cloud/shares/[id]/complete/route.ts`)
- Browser sends all ETags (upload.ts lines 93-102).
- Server checks the caller owns the share and it is still `uploading` (lines 28-36).
- For each file: checks there is one ETag per expected part, tells R2 to assemble the object, then **checks the stored size** equals the expected encrypted size (lines 56-60).
- Sets `status = 'ready'` and **only now starts the expiry timer**: `expires_at = now + chosen duration` (line 72). A slow upload doesn't eat into the share's lifetime.
- Safe to retry: files already completed are skipped.

### Step 6: build the link (`src/lib/cloud/upload.ts` line 103)
```ts
`${location.origin}/download/${created.shareId}#${fragment}`
```
`fragment` is the key in base64url. If the upload fails anywhere, line 107 calls `DELETE` to release the quota immediately.

---

## 5. Encryption in detail (`src/lib/cloud/crypto.ts`)

**Algorithm:** AES-256-GCM, built into every browser (Web Crypto). GCM both hides the data and **detects tampering**: if one byte changes, decryption fails.

**Key:** random per share (line 33 `generateKey`), exported as 32 bytes → base64url → URL fragment.

**Chunking:** each 8 MB plaintext chunk is encrypted separately and becomes one R2 part. GCM adds a 16-byte tag per chunk, which is why `encryptedSize = size + chunks × 16` (`constants.ts`).

**IV (nonce), lines 4-26:** GCM must never reuse an IV with the same key. The IV is built from:
```
[kind: data or metadata][file position][chunk index]
```
Every chunk of every file gets a unique IV under that share's unique key, with no randomness needed.

**Truncation protection, lines 13-15:** the last chunk is encrypted with the extra label `"last"`, the others with `"more"`. If an attacker cuts chunks off the end, the new final chunk is labelled "more", so decryption fails instead of silently giving a shorter file.

**Streaming decrypt, `decryptStream` (lines 76+):** reads the download stream, regroups it into exact encrypted chunk sizes, decrypts one at a time, and holds the last block back until the stream ends to know which one is "last". Memory stays small even for 2 GB.

**Test:** `src/lib/cloud/crypto.test.ts` (run `bun test src/lib/cloud`).

---

## 6. Download flow

1. Recipient opens `/download/<id>#<key>`.
   - `src/app/download/[id]/page.tsx`: `referrer: "no-referrer"` + no indexing.
2. `download-client.tsx` line 29 reads the key with `window.location.hash` and calls `openShare()`.
3. `src/lib/cloud/download.ts` `openShare`:
   - imports the key (fails early with a friendly message if missing or invalid),
   - `GET /api/cloud/shares/<id>`.
4. Server `src/app/api/cloud/shares/[id]/route.ts` `GET` (public, no login):
   - rate limit 60/min per IP (line 17),
   - only returns shares that are `ready` and not expired (blocked or expired = 404),
   - creates presigned **download** URLs valid for at most 1 hour (and never past expiry) (lines 30-42),
   - bumps `download_count`.
5. The browser decrypts each file's name/type/size.
6. On "Save", `downloadFile`:
   - Chrome/Edge: `showSaveFilePicker` streams decrypted data **straight to disk**.
   - Others: collects pieces into a Blob, then triggers a download.

---

## 7. Lifecycle of a share

```
           create_share()             /complete                  timer ends
 (none) ───────────────► uploading ─────────────► ready ───────────────────► deleted
                            │ 6 h deadline          │  3 reports
                            ▼ passes                ▼
                         deleted                 blocked ──(timer ends)──► deleted
 Owner can DELETE at any stage.
```

**Who deletes what:**
1. **Cleanup route**, `src/app/api/cron/cleanup/route.ts`: called every minute with `Authorization: Bearer <CRON_SECRET>`. Takes 50 expired shares, deletes their R2 objects (and aborts unfinished uploads), then the DB rows.
2. **Backstop DB job** (first migration, bottom): hourly, deletes rows more than 3 days past expiry, in case the route missed them. An R2 lifecycle rule removes leftover objects.
3. **Owner delete**: `DELETE /api/cloud/shares/<id>` (owner only), from the "delete" button (`cloud-client.tsx` line 391).
4. **Account deletion**: `src/app/account/actions.ts` `deleteAccount` deletes all R2 files first, then the user (DB rows cascade away).

---

## 8. Database (migrations in `supabase/migrations/`)

**`shares`**: one row per link.
`id` (the UUID in the link), `user_id`, `status` (`uploading` / `ready` / `blocked`), `duration_seconds`, `total_size`, `file_count`, `expires_at`, `completed_at`, `download_count`.

**`share_files`**: one row per file.
`share_id`, `position`, `object_key` (`shares/<share-id>/<position>`, made by the DB, never by the client), `size`, `encrypted_meta`, `upload_id` (R2 multipart ID), `completed`.

**Row-level security (RLS):** users can only **read** their own rows. There are **no write policies**: all writes go through the server (secret key) or `create_share()`. A user calling Supabase directly can't change status, extend expiry, or touch others' shares.

**`create_share()`**: why a database function?
- `pg_advisory_xact_lock` per user: if two uploads start at the same instant, they're processed one after another, so both can't slip past the 2 GB quota (a classic race condition).
- `security definer`: runs with elevated rights so it can insert, but uses `auth.uid()` so the user can't fake the owner.

**`private.rate_limits` + `rate_limit_hit()`**: fixed-window counters. They live in a schema the public API doesn't expose, and only the server may call the function.

**`share_reports`**: reports keep history even after the share is deleted; reporters are stored as an HMAC hash of their IP, not the IP itself.

---

## 9. Limits and abuse controls

| Control | Value | Where |
|---|---|---|
| Max per upload | 2 GB, 100 files | `constants.ts`, re-checked in `route.ts` + `create_share()` + DB constraints |
| Max active per user | 2 GB total | `create_share()` |
| Expiry choices | 15m, 30m, 1h, 6h, 24h | `constants.ts` + DB check constraint |
| Create shares | 20 / user / hour | `src/lib/abuse.ts` `LIMITS` |
| Open a link | 60 / IP / minute | same |
| Reports | 10 / IP / hour; 3 distinct reporters → blocked | `abuse.ts`, `report/route.ts` |
| Sign-in / sign-up / reset | per IP + per email, Turnstile captcha on sign-up/reset | `src/app/auth/actions.ts` |
| Part size | each presigned URL locked to its exact byte length | `shares/route.ts` |
| Final size check | stored object must equal the declared size | `complete/route.ts` |

**Defence in depth:** each limit is checked in more than one layer (UI → API → database). The UI check is for friendliness; the API and DB checks are the real ones.

---

## 10. Reading order (about 45 min)

1. `src/lib/cloud/constants.ts`: the numbers everything else uses.
2. `src/lib/cloud/upload.ts`: the whole upload story from the browser's view.
3. `src/app/api/cloud/shares/route.ts` → `[id]/complete/route.ts`: the server half.
4. `supabase/migrations/20261128130000_cloud_shares.sql`: tables + `create_share()`.
5. `src/lib/cloud/crypto.ts`: encryption (skim `decryptStream`).
6. `src/lib/cloud/download.ts` + `src/app/api/cloud/shares/[id]/route.ts`: download.
7. `src/app/api/cron/cleanup/route.ts` + `src/lib/cloud/server.ts`: deletion.
8. `src/lib/abuse.ts` + `[id]/report/route.ts`: abuse controls.

---

## 11. Likely presentation questions

**"Can you see my files?"**
No. Files and file names are encrypted in the browser with a key that only exists in the link's `#fragment`, which browsers never send to servers. We store ciphertext, sizes and timestamps.

**"What if someone loses the link?"**
The files can't be recovered by anyone, including us; we never had the key. The uploader's browser keeps a copy of their links (`saved-links.ts`), so they can copy them again from `/cloud`.

**"Why does cloud need an account but P2P doesn't?"**
Cloud uses our storage, so we need quotas and accountability (rate limits, reports tied to an owner). P2P sends device-to-device and stores nothing.

**"Why not upload through your server?"**
Cost and speed. Presigned URLs let the browser talk to R2 directly; the server only signs permission slips. It never handles gigabytes of traffic.

**"Why 8 MB chunks?"**
R2 multipart needs equal-size parts of at least 5 MiB (except the last). 8 MB keeps memory low, lets 4 parts upload in parallel, and allows retrying one failed chunk instead of the whole file.

**"How do files actually get deleted on time?"**
A cleanup endpoint runs every minute and deletes expired shares from R2 and the DB. Backups: an hourly DB job and an R2 lifecycle rule. Downloads also stop instantly at expiry, because the API refuses expired shares and download URLs never outlive the share.

**"What stops someone uploading 100 GB?"**
The 2 GB quota is checked under a database lock; each upload URL is signed for an exact byte count; and after upload the server verifies the stored size matches.

**"What about illegal content, if you can't see it?"**
Anyone can report a link. Three reports from different people block it automatically, and reports are kept (tied to the owner account) after the link is gone. Links are short-lived (max 24 h) by design.

**"Why Supabase and R2?"**
Supabase gives auth + Postgres with row-level security and database functions (used for the race-free quota). R2 is S3-compatible with **no egress fees**, which matters for a download-heavy product.
