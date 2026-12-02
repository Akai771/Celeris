import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Download, Files, HardDrive, Link2 } from "lucide-react";
import { MAX_UPLOAD_BYTES } from "@/lib/cloud/constants";
import { formatFileSize, formatTimeLeft } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ChangePasswordForm, DeleteAccountForm } from "./account-forms";

export const metadata: Metadata = { title: "Account - Celeris", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const date = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" }) : "-";

function Section({ title, description, children, danger }: {
  title: string;
  description?: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <section className={`rounded-3xl border bg-card/40 p-6 sm:p-8 ${danger ? "border-red-500/30" : "border-border"}`}>
      <h2 className={`text-lg font-semibold tracking-tight ${danger ? "text-red-500" : ""}`}>{title}</h2>
      {description && <p className="mt-1 max-w-xl text-sm text-muted-foreground">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default async function AccountPage() {
  if (!isSupabaseConfigured) redirect("/auth/login");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) redirect("/auth/login?next=/account");

  // RLS limits this to the signed-in user's rows. Expired shares are already deleted.
  const { data: rows } = await supabase
    .from("shares")
    .select("id, total_size, file_count, expires_at, created_at, download_count")
    .eq("status", "ready")
    .gt("expires_at", new Date().toISOString())
    .order("expires_at", { ascending: true });
  const shares = rows ?? [];

  const used = shares.reduce((n, s) => n + s.total_size, 0);
  const files = shares.reduce((n, s) => n + s.file_count, 0);
  const downloads = shares.reduce((n, s) => n + s.download_count, 0);
  const pct = Math.min(100, (used / MAX_UPLOAD_BYTES) * 100);
  const now = Date.now();

  const stats = [
    { Icon: Link2, label: "Active links", value: String(shares.length), sub: shares[0] ? `Next expires in ${formatTimeLeft(+new Date(shares[0].expires_at) - now)}` : "Nothing live" },
    { Icon: HardDrive, label: "Storage used", value: formatFileSize(used), sub: `of ${formatFileSize(MAX_UPLOAD_BYTES)}` },
    { Icon: Files, label: "Files stored", value: String(files), sub: "across active links" },
    { Icon: Download, label: "Downloads", value: String(downloads), sub: "from active links" },
  ];

  const provider = user.app_metadata?.provider ?? "email";
  const details = [
    ["Email", user.email ?? "-"],
    ["Status", user.email_confirmed_at ? "Verified" : "Unverified"],
    ["Member since", date(user.created_at)],
    ["Last sign-in", date(user.last_sign_in_at)],
    ["Sign-in method", provider === "email" ? "Email and password" : provider[0].toUpperCase() + provider.slice(1)],
  ];

  return (
    <main className="relative min-h-screen px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_50%_at_50%_0%,hsl(var(--primary)/0.12),transparent_70%)]"
      />
      <div className="relative mx-auto flex w-full max-w-4xl flex-col gap-6">
        {/* Identity */}
        <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex size-16 flex-none items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-2xl font-semibold text-primary">
              {(user.email ?? "?")[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{user.email}</h1>
              <p className="mt-1 text-sm text-muted-foreground">Member since {date(user.created_at)}</p>
            </div>
          </div>
          <Link
            href="/cloud"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
          >
            Upload to cloud <ArrowUpRight className="size-4" />
          </Link>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map(({ Icon, label, value, sub }) => (
            <div key={label} className="rounded-2xl border border-border bg-card/40 p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Icon className="size-3.5" /> {label}
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{value}</p>
              <p className="mt-1 truncate text-xs text-muted-foreground">{sub}</p>
            </div>
          ))}
        </div>

        {/* Storage meter */}
        <div className="rounded-2xl border border-border bg-card/40 p-4 sm:p-5">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium">Cloud storage</span>
            <span className="text-muted-foreground">
              {formatFileSize(used)} of {formatFileSize(MAX_UPLOAD_BYTES)} · {pct.toFixed(0)}%
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Space frees up as links expire.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Section title="Active links" description="Cloud links that are live right now.">
            {shares.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                No active links.{" "}
                <Link href="/cloud" className="text-foreground underline-offset-4 hover:underline">
                  Upload something
                </Link>
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {shares.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {s.file_count} file{s.file_count !== 1 ? "s" : ""} · {formatFileSize(s.total_size)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {s.download_count} download{s.download_count !== 1 ? "s" : ""} · created {date(s.created_at)}
                      </p>
                    </div>
                    <span className="flex-none rounded-full border border-border px-2.5 py-1 font-mono text-xs text-muted-foreground">
                      {formatTimeLeft(+new Date(s.expires_at) - now)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Account details">
            <dl className="space-y-4 text-sm">
              {details.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 truncate text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>
        </div>

        <Section title="Password" description="Use at least 8 characters.">
          <ChangePasswordForm />
        </Section>

        <Section
          title="Delete account"
          description="Deletes your account and every file you have uploaded, right away. Links you shared stop working. This cannot be undone."
          danger
        >
          <DeleteAccountForm />
        </Section>
      </div>
    </main>
  );
}
