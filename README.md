<div align="center">

<img src="celeris/public/logo.png" width="100" height="100" style="border-radius: 20px; background: #141312; padding: 10px" />

# Celeris

**Send files directly. Or let them disappear.**

Celeris has two ways to share. **Peer to peer** streams files straight between two browsers over WebRTC, with no size limit and no account. **Cloud** uploads files encrypted in your browser and gives you a link that deletes itself on a timer.

![Next.js](https://img.shields.io/badge/Next.js-Framework-000000?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-Language-3178C6?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-Styling-06B6D4?style=flat-square&logo=tailwindcss)
![WebRTC](https://img.shields.io/badge/WebRTC-P2P-333333?style=flat-square&logo=webrtc)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20DB-3ECF8E?style=flat-square&logo=supabase)
![Cloudflare R2](https://img.shields.io/badge/Cloudflare-R2-F38020?style=flat-square&logo=cloudflare)

</div>

---

## Two modes

| | Peer to peer | Cloud |
|---|---|---|
| Use when | Sender and receiver are both online | The receiver is offline |
| Account | None | Free account |
| Size limit | None | 2 GB per upload and 2 GB stored per account |
| Storage | Nothing is stored | Encrypted files, deleted on a timer |
| Encryption | DTLS (WebRTC) | AES-256-GCM in the browser; the key lives only in the link's `#` fragment |
| Lifetime | The current session | 15 min, 30 min, 1 h, 6 h or 24 h |

---

## Features

- **P2P transfer**: files go device to device; a signaling server only introduces the two peers
- **Share by link, ID or QR**: the receiver can paste a link, type the 10-character ID, or scan a QR code
- **Encrypted cloud links**: files are chunked and encrypted client-side before upload to Cloudflare R2, so the server never sees plaintext or file names
- **Self-deleting uploads**: a cron job removes expired files and their database rows
- **Accounts**: email and password sign-in with Cloudflare Turnstile on signup, a profile page with storage and link stats, password change and account deletion
- **Abuse controls**: rate limiting, per-account quota and a report flow for shared links
- **Redesigned UI**: a minimal, premium look with a warm stone palette and an orange accent, light and dark themes, animated product demos and isometric illustrations

---

## Tech stack

| | |
|---|---|
| Framework | Next.js (App Router), React, TypeScript |
| Styling | Tailwind CSS, Shadcn, Framer Motion |
| P2P | WebRTC with a WebSocket signaling server (`signaling-server/`) |
| Auth and database | Supabase (Auth, Postgres, RLS, `pg_cron`) |
| File storage | Cloudflare R2 (S3-compatible, multipart uploads) |
| Bot protection | Cloudflare Turnstile |

---

## Project structure

```
celeris/                 Next.js app
  src/app/
    share/transfer       P2P sender
    share/receive        P2P receiver
    cloud                Cloud uploads
    download/[id]        Cloud download page
    account              Profile, stats, password, delete account
    auth/                Sign in, sign up, forgot and reset password
    legal/               Privacy policy, terms
    api/cloud, api/cron  Share endpoints and expiry cleanup
  src/components/        UI, auth, home demos, stageshow kit
  src/lib/               Cloud crypto, R2, Supabase clients, abuse limits
  supabase/migrations/   Database schema
signaling-server/        WebSocket signaling for WebRTC
```

---

## Getting started

Requirements: Node 20+ (or Bun for installs). Peer-to-peer works with just the signaling server; cloud uploads and accounts also need Supabase and R2.

```bash
# Clone
git clone https://github.com/Akai771/celeris.git
cd celeris

# Signaling server (terminal 1)
cd signaling-server
npm install
npm run dev

# Web app (terminal 2)
cd celeris
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> Run `next dev` with plain Node. Do not use `bun --bun next`: it breaks Turbopack externals on Windows.

### Environment variables

Copy `celeris/.env.example` to `celeris/.env.local`.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SIGNALING_URL` | Signaling server WebSocket URL (default `ws://localhost:8080`) |
| `NEXT_PUBLIC_BASE_URL` | Public site URL, used in share links |
| `NEXT_PUBLIC_TURN_URL`, `_USERNAME`, `_CREDENTIAL` | Optional TURN server for strict networks |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase client |
| `SUPABASE_SECRET_KEY` | Server only. Never expose it |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Cloudflare R2 storage |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Signup captcha |
| `CRON_SECRET` | Protects `/api/cron/cleanup` |

### Cloud setup

1. Create a Supabase project and apply the SQL in `celeris/supabase/migrations/` in order.
2. Create an R2 bucket and an API token with read and write access to it.
3. Fill in the variables above.
4. Schedule a call to `/api/cron/cleanup` with the `CRON_SECRET` to remove expired files.
5. Optional: enable Google sign-in in Supabase (Auth, Providers), then uncomment it in `src/lib/auth-providers.ts`.

---

## Usage

**Peer to peer**
1. Open **P2P**, drop your files and press **Transfer**
2. Share the link, the 10-character ID or the QR code
3. Once the receiver connects, press **Start Transfer**

**Cloud**
1. Sign in and open **Cloud**
2. Add files, pick how long they should live, and upload
3. Share the link. The key is in the part after `#`, which never reaches the server

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/FeatureName`
3. Commit your changes: `git commit -m 'Add FeatureName'`
4. Push to branch: `git push origin feature/FeatureName`
5. Open a pull request to `main`

---

## Acknowledgments

[Next.js](https://nextjs.org/) · [Supabase](https://supabase.com/) · [Cloudflare](https://www.cloudflare.com/) · [Shadcn](https://ui.shadcn.com/) · [Magic UI](https://magicui.design/) · [WebRTC](https://webrtc.org/) · [Tailwind CSS](https://tailwindcss.com/)

---

## License

MIT. See [LICENSE](LICENSE) for details.

---

<div align="center">
  <sub>Built by <a href="https://github.com/Akai771">Akai</a></sub>
</div>
