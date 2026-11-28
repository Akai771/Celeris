"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowDownToLine, ArrowRight, Check, Clock, Download, KeyRound, Loader2, Lock } from "lucide-react";
import BlurFade from "@/components/ui/blur-fade";
import { Button } from "@/components/ui/button";
import { AmicroButton, MorphIcon } from "@/components/ui/amicro/amicro";
import { getFileTypeIcon } from "@/components/file-preview";
import { downloadFile, openShare, type OpenedShare, type SharedFile } from "@/lib/cloud/download";
import { formatFileSize, formatTimeLeft } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ReportDialog } from "./report-dialog";

type FileState = { received: number; status: "idle" | "downloading" | "done" | "error"; error?: string };

export function DownloadClient({ id }: { id: string }) {
  const [share, setShare] = useState<OpenedShare>();
  const [error, setError] = useState<string>();
  const [states, setStates] = useState<Record<string, FileState>>({});
  const [now, setNow] = useState(() => Date.now());
  const [savingAll, setSavingAll] = useState(false);

  useEffect(() => {
    // The key is in the #fragment, which only the browser can read.
    const open = () => {
      setError(undefined);
      setShare(undefined);
      openShare(id, window.location.hash.slice(1)).then(setShare, (e: Error) => setError(e.message));
    };
    open();
    // Pasting the full link into this tab changes only the hash, which doesn't reload the page
    window.addEventListener("hashchange", open);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.removeEventListener("hashchange", open);
      clearInterval(t);
    };
  }, [id]);

  const update = (fileId: string, s: Partial<FileState>) =>
    setStates((prev) => ({ ...prev, [fileId]: { ...(prev[fileId] ?? { received: 0, status: "idle" }), ...s } }));

  async function save(file: SharedFile) {
    if (!share) return;
    update(file.id, { status: "downloading", received: 0, error: undefined });
    try {
      await downloadFile(share.key, file, (received) => update(file.id, { received }), new AbortController().signal);
      update(file.id, { status: "done", received: file.size });
    } catch (e) {
      // Closing the save dialog is not an error.
      if (e instanceof DOMException && e.name === "AbortError") return update(file.id, { status: "idle" });
      update(file.id, { status: "error", error: (e as Error).message });
    }
  }

  // One after another: each file gets its own save dialog, and memory stays flat.
  async function saveAll() {
    if (!share) return;
    setSavingAll(true);
    for (const f of share.files) if (states[f.id]?.status !== "done") await save(f);
    setSavingAll(false);
  }

  const msLeft = share ? new Date(share.expiresAt).getTime() - now : 0;
  const expired = share && msLeft <= 0;
  const total = share?.files.reduce((s, f) => s + f.size, 0) ?? 0;
  const busy = savingAll || Object.values(states).some((s) => s.status === "downloading");
  const allDone = !!share && share.files.every((f) => states[f.id]?.status === "done");

  return (
    <main className="relative min-h-screen px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
      {/* Same soft warm light as the rest of the site */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_50%_at_50%_0%,hsl(var(--primary)/0.12),transparent_70%)]"
      />
      <div className="relative mx-auto flex w-full max-w-2xl flex-col items-center">
        <BlurFade delay={0} className="flex flex-col items-center">
          <h1 className="text-center text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            <span className="text-muted-foreground">Files shared </span>
            <span className="text-primary">with you.</span>
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-center text-sm text-muted-foreground">
            <Lock className="h-3.5 w-3.5" /> Decrypted on your device. Celeris can&apos;t read them.
          </p>
        </BlurFade>

        <div className="mt-8 w-full">
          {error || expired ? (
            <div className="flex flex-col items-center rounded-3xl border border-border bg-card/40 px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
                {expired ? <Clock className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
              </span>
              <p className="mt-5 text-lg font-semibold tracking-tight">{expired ? "This link has expired" : "This link can't be opened"}</p>
              <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                {expired ? "Its files have been deleted. Ask the sender to share them again." : error}
              </p>
              <Button asChild variant="outline" className="mt-7 h-11 rounded-full border-border bg-background/60 px-6">
                <Link href="/share/transfer">
                  Send your own files <ArrowRight />
                </Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                  {share ? `${share.files.length} file${share.files.length !== 1 ? "s" : ""} · ${formatFileSize(total)}` : "Opening secure link"}
                </span>
                {share && (
                  <span className="flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    Deleted in <span className="font-medium tabular-nums text-foreground">{formatTimeLeft(msLeft)}</span>
                  </span>
                )}
              </div>

              <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card/40">
                {!share
                  ? // Skeleton rows at the real rows' size while the key is checked and the names decrypted
                    [0.55, 0.4, 0.48].map((w, i) => (
                      <li key={i} className="flex items-center gap-4 px-4 py-4 sm:px-5" aria-hidden>
                        <span className="size-11 animate-pulse rounded-xl bg-secondary" />
                        <span className="flex flex-1 flex-col gap-2">
                          <span className="h-3 animate-pulse rounded-full bg-secondary" style={{ width: `${w * 100}%` }} />
                          <span className="h-2.5 w-16 animate-pulse rounded-full bg-secondary/70" />
                        </span>
                        <span className="h-9 w-28 animate-pulse rounded-full bg-secondary" />
                      </li>
                    ))
                  : share.files.map((f) => {
                      const st = states[f.id] ?? { received: 0, status: "idle" };
                      const pct = Math.floor((st.received / Math.max(1, f.size)) * 100);
                      return (
                        <li key={f.id} className="relative px-4 py-4 sm:px-5">
                          <div className="flex items-center gap-4">
                            <span className="flex size-11 flex-none items-center justify-center rounded-xl bg-secondary/70 [&_svg]:text-primary">
                              {getFileTypeIcon(f, 20)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium" title={f.name}>
                                {f.name}
                              </p>
                              <p className="text-xs text-muted-foreground tabular-nums">
                                {st.status === "downloading" ? `${formatFileSize(st.received)} of ${formatFileSize(f.size)}` : formatFileSize(f.size)}
                              </p>
                            </div>
                            <AmicroButton
                              type="button"
                              size="sm"
                              // With several files, "Download all" is the primary action and rows step back
                              variant={st.status === "done" || share.files.length > 1 ? "outline" : "default"}
                              disabled={st.status === "downloading" || (savingAll && st.status !== "done")}
                              onClick={() => save(f)}
                              className={cn(
                                "h-9 min-w-28 rounded-full px-4",
                                share.files.length > 1 ? "border-border bg-background/60 hover:border-primary/40 hover:text-primary" : st.status !== "done" && "text-white",
                              )}
                            >
                              {st.status === "downloading" ? (
                                <>
                                  <Loader2 className="animate-spin" /> <span className="tabular-nums">{pct}%</span>
                                </>
                              ) : (
                                <>
                                  <MorphIcon
                                    icon={st.status === "done" ? Check : Download}
                                    hoverIcon={st.status === "done" ? undefined : ArrowDownToLine}
                                    className={st.status === "done" ? "text-green-500" : undefined}
                                  />
                                  {st.status === "done" ? "Saved" : st.status === "error" ? "Retry" : "Download"}
                                </>
                              )}
                            </AmicroButton>
                          </div>
                          {st.status === "error" && (
                            <p role="alert" className="mt-2 pl-[60px] text-xs text-red-500">
                              {st.error}
                            </p>
                          )}
                          {/* Progress fills along the row's bottom edge */}
                          {st.status === "downloading" && (
                            <span aria-hidden className="absolute bottom-0 left-0 h-0.5 bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
                          )}
                        </li>
                      );
                    })}
              </ul>

              {share && (
                <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-start gap-2 text-xs text-muted-foreground sm:max-w-xs">
                    <KeyRound className="mt-0.5 h-3.5 w-3.5 flex-none text-primary" />
                    The key is in the link itself and never reaches our servers.
                  </p>
                  {share.files.length > 1 && (
                    <AmicroButton className="h-12 w-full rounded-full px-7 text-base font-semibold text-white sm:w-auto" disabled={busy || allDone} onClick={saveAll}>
                      {savingAll ? (
                        <>
                          <Loader2 className="animate-spin" /> Saving…
                        </>
                      ) : (
                        <>
                          <MorphIcon icon={allDone ? Check : Download} hoverIcon={ArrowDownToLine} /> {allDone ? "All saved" : "Download all"}
                        </>
                      )}
                    </AmicroButton>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="mt-14 flex w-full flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>
            Want to send files too?{" "}
            <Link href="/share/transfer" className="text-foreground transition-colors hover:text-primary">
              Try Celeris →
            </Link>
          </p>
          {share && !expired && <ReportDialog shareId={id} />}
        </div>
      </div>
    </main>
  );
}
