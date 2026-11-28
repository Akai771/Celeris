"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { AlertTriangle, Check, Clock, CloudUpload, Copy, Download, KeyRound, Loader2, Lock, Trash, Trash2, Upload } from "lucide-react";
import BlurFade from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { Button } from "@/components/ui/button";
import { AmicroButton, MorphIcon, ShakeIcon } from "@/components/ui/amicro/amicro";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FilePreview } from "@/components/file-preview";
import { EXPIRY_OPTIONS, MAX_FILES, MAX_UPLOAD_BYTES } from "@/lib/cloud/constants";
import { getSavedLink, pruneLinks, saveLink } from "@/lib/cloud/saved-links";
import { uploadShare, type UploadResult } from "@/lib/cloud/upload";
import { formatFileSize, formatTimeLeft } from "@/lib/format";
import { cn } from "@/lib/utils";

type Share = {
  id: string;
  status: string;
  total_size: number;
  file_count: number;
  expires_at: string;
  created_at: string;
  download_count: number;
};

type UploadState =
  | { kind: "idle" }
  | { kind: "uploading"; uploaded: number; total: number }
  | { kind: "done"; result: UploadResult }
  | { kind: "error"; message: string };

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

function CopyButton({ text, label = "Copy", className, variant = "outline" }: { text: string; label?: string; className?: string; variant?: "outline" | "default" }) {
  const [copied, setCopied] = useState(false);
  return (
    <AmicroButton
      type="button"
      variant={variant}
      size="sm"
      className={cn("h-8 rounded-full px-3", className)}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      <MorphIcon icon={copied ? Check : Copy} hoverIcon={Check} className="size-3.5" />
      {copied ? "Copied" : label}
    </AmicroButton>
  );
}

/** "Delete after": one pill that slides between the options, as the header's mode switch does. */
function ExpiryPicker({ value, onChange, disabled }: { value: number; onChange: (s: number) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Delete after" className={cn("flex items-center gap-0.5 rounded-full border border-border bg-secondary/40 p-1", disabled && "opacity-60")}>
      {EXPIRY_OPTIONS.map((o) => {
        const on = o.seconds === value;
        return (
          <button
            key={o.seconds}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.label}
            title={o.label}
            disabled={disabled}
            onClick={() => onChange(o.seconds)}
            className={cn(
              "relative rounded-full px-3 py-1.5 text-sm font-medium tabular-nums transition-colors sm:px-3.5",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed",
              on ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {on && <motion.span layoutId="expiry-pill" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", bounce: 0.2, duration: 0.4 }} />}
            <span className="relative">{o.short}</span>
          </button>
        );
      })}
    </div>
  );
}

export function CloudClient({ email, shares }: { email: string; shares: Share[] }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [duration, setDuration] = useState<number>(EXPIRY_OPTIONS[1].seconds);
  const [state, setState] = useState<UploadState>({ kind: "idle" });
  const abortRef = useRef<AbortController | null>(null);

  const now = useNow();
  const active = shares.filter((s) => new Date(s.expires_at).getTime() > now);
  const used = active.reduce((sum, s) => sum + s.total_size, 0);
  const selected = files.reduce((sum, f) => sum + f.size, 0);
  const free = Math.max(0, MAX_UPLOAD_BYTES - used);

  useEffect(() => pruneLinks(shares.map((s) => s.id)), [shares]);

  const problem =
    files.length > MAX_FILES
      ? `Up to ${MAX_FILES} files per upload.`
      : files.some((f) => f.size === 0)
        ? "Remove empty files first."
        : selected > MAX_UPLOAD_BYTES
          ? "Uploads are limited to 2 GB."
          : selected > free
            ? `Only ${formatFileSize(free)} free until your other uploads expire.`
            : null;

  const uploading = state.kind === "uploading";
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    disabled: uploading,
    onDrop: (accepted) => {
      setFiles((prev) => [...prev, ...accepted]);
      if (state.kind !== "uploading") setState({ kind: "idle" });
    },
  });

  async function start() {
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ kind: "uploading", uploaded: 0, total: 1 });
    try {
      const result = await uploadShare(files, duration, (uploaded, total) => setState({ kind: "uploading", uploaded, total }), controller.signal);
      saveLink(result.shareId, result.link);
      setFiles([]);
      setState({ kind: "done", result });
      router.refresh();
    } catch (e) {
      const cancelled = e instanceof DOMException && e.name === "AbortError";
      setState(cancelled ? { kind: "idle" } : { kind: "error", message: (e as Error).message });
      router.refresh();
    }
  }

  const pct = uploading ? Math.floor((state.uploaded / state.total) * 100) : 0;

  return (
    <>
      <main className="relative min-h-screen px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
        {/* Same soft warm light as the homepage hero */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_50%_at_50%_0%,hsl(var(--primary)/0.12),transparent_70%)]"
        />
        <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center">
          <BlurFade delay={0} className="flex flex-col items-center">
            <h1 className="text-center text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              <span className="text-muted-foreground">Share files </span>
              <span className="text-primary">for a while.</span>
            </h1>
            <p className="mt-2 text-center text-sm text-muted-foreground">
              Encrypted in your browser, deleted on a timer.{" "}
              <Link href="/share/transfer" className="underline-offset-4 hover:text-primary hover:underline">
                Receiver online? Send directly →
              </Link>
            </p>
          </BlurFade>

          <div className="mt-6 w-full">
            {/* Files count on the left, storage on the right */}
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                {files.length ? `${files.length} file${files.length !== 1 ? "s" : ""} · ${formatFileSize(selected)}` : "Your files"}
              </span>
              <div
                className="flex items-center gap-2.5 rounded-full border border-border bg-background/60 px-3 py-1 text-xs text-muted-foreground"
                title={`Signed in as ${email}`}
              >
                <span className="h-1 w-14 overflow-hidden rounded-full bg-secondary">
                  <span className="block h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${Math.min(100, (used / MAX_UPLOAD_BYTES) * 100)}%` }} />
                </span>
                <span>
                  <span className="font-medium text-foreground">{formatFileSize(free)}</span> of 2 GB free
                </span>
              </div>
            </div>

            {/* Drop zone, the same surface as the P2P page */}
            <div
              {...getRootProps()}
              className={cn(
                "group relative flex h-[340px] w-full items-center justify-center overflow-hidden rounded-3xl border border-dashed bg-card/40 transition-all duration-500",
                uploading ? "cursor-default" : "cursor-pointer hover:border-primary/40 hover:bg-card/70",
                isDragActive ? "border-primary bg-primary/5" : "border-border",
              )}
            >
              <input {...getInputProps()} />
              {!files.length ? (
                <div className="flex flex-col items-center justify-center gap-1 px-4 sm:gap-2">
                  <CloudUpload className="h-8 w-8 text-muted-foreground" />
                  <p className="text-sm font-light text-muted-foreground sm:text-base lg:text-lg">Drag &amp; drop files here</p>
                  <p className="text-xs text-muted-foreground/60 sm:text-sm">or click to browse · up to 2 GB</p>
                </div>
              ) : (
                <ScrollArea className="h-full w-full">
                  <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-5">
                    {files.map((file, i) => (
                      <div
                        key={`${file.name}-${file.size}-${file.lastModified}-${i}`}
                        className="group/file relative flex flex-col rounded-2xl border border-border bg-secondary/60 p-2 transition duration-200 hover:bg-secondary"
                      >
                        <div className="flex h-28 w-full items-center justify-center overflow-hidden rounded-xl bg-background/60 [&_embed]:pointer-events-none [&_embed]:!w-[calc(100%+24px)]">
                          <FilePreview file={file} />
                        </div>
                        <div className="mt-2 px-1 pb-1">
                          <p className="truncate text-xs font-medium text-foreground sm:text-sm" title={file.name}>
                            {file.name}
                          </p>
                          <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                        </div>
                        {!uploading && (
                          <button
                            type="button"
                            aria-label={`Remove ${file.name}`}
                            className="absolute right-3 top-3 rounded-full bg-black/70 p-1.5 text-white opacity-0 transition duration-200 hover:bg-red-600 focus-visible:opacity-100 group-hover/file:opacity-100"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFiles((prev) => prev.filter((_, j) => j !== i));
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
              <BorderBeam size={150} duration={10} className="z-40" colorFrom="#ff7b00" colorTo="#fcbb7e" />
            </div>

            {problem && (
              <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-red-500">
                <AlertTriangle className="h-4 w-4 flex-none" /> {problem}
              </p>
            )}

            {/* Expiry on the left, actions on the right */}
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <span className="flex items-center gap-1.5 whitespace-nowrap text-sm text-muted-foreground">
                  <Clock className="h-4 w-4 text-primary" /> Delete after
                </span>
                <ExpiryPicker value={duration} onChange={setDuration} disabled={uploading} />
              </div>

              {!uploading && (
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:gap-3">
                  {!!files.length && (
                    <AmicroButton variant="outline" className="h-12 w-full rounded-full border-border bg-background/60 px-6 text-base hover:bg-secondary/50 sm:w-auto" onClick={() => setFiles([])}>
                      <ShakeIcon icon={Trash} /> Remove all
                    </AmicroButton>
                  )}
                  <AmicroButton className="h-12 w-full rounded-full px-7 text-base font-semibold sm:w-auto" disabled={files.length === 0 || Boolean(problem)} onClick={start}>
                    <MorphIcon icon={Upload} hoverIcon={CloudUpload} /> Upload
                  </AmicroButton>
                </div>
              )}
            </div>

            {/* Progress, in a card under the zone */}
            {uploading && (
              <div className="mt-4 rounded-2xl border border-border bg-secondary/40 p-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" /> Encrypting and uploading…
                  </span>
                  <span className="font-medium tabular-nums">{pct}%</span>
                </div>
                <Progress value={pct} className="mt-3 h-1.5" />
                <div className="mt-3 flex justify-between text-xs text-muted-foreground">
                  <span>
                    {formatFileSize(state.uploaded)} of {formatFileSize(state.total)}
                  </span>
                  <button type="button" className="transition-colors hover:text-foreground" onClick={() => abortRef.current?.abort()}>
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {state.kind === "error" && (
              <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-400">
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" />
                <span>{state.message}</span>
              </div>
            )}
          </div>

          {/* Active uploads */}
          <section className="mt-14 w-full">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">Active uploads</h2>
              {active.length > 0 && <span className="text-xs text-muted-foreground">{active.length} live</span>}
            </div>
            {active.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                Nothing stored right now. Links you create show up here until they expire.
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {active.map((s) => (
                  <ShareRow key={s.id} share={s} now={now} onDeleted={() => router.refresh()} />
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      {/* The link, presented like the P2P link dialog */}
      <Dialog open={state.kind === "done"} onOpenChange={(open) => !open && setState({ kind: "idle" })}>
        {state.kind === "done" && (
          <DialogContent className="max-h-[90vh] w-[95vw] gap-0 overflow-y-auto rounded-3xl border border-border bg-background p-5 text-foreground sm:max-w-2xl sm:p-7">
            <DialogHeader className="space-y-1 pr-8 text-left">
              <DialogTitle className="text-xl font-semibold tracking-tight">
                Your link is <span className="text-primary">ready</span>
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Anyone with it can download until it expires. Then the files are deleted.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-5 grid gap-5 sm:grid-cols-[176px_1fr]">
              <div className="flex flex-col items-center">
                <QRCodeSVG value={state.result.link} size={144} className="box-content rounded-2xl border border-border bg-white p-3" fgColor="#000000" bgColor="#ffffff" />
              </div>

              <div className="flex min-w-0 flex-col gap-3">
                <div className="rounded-2xl border border-border bg-secondary/40 p-3">
                  <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">Link</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input type="text" readOnly value={state.result.link} className="min-w-0 flex-1 truncate bg-transparent text-sm text-foreground outline-none" />
                    <CopyButton text={state.result.link} variant="default" className="text-white" />
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-secondary/40 p-3">
                  <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">Expires in</p>
                  <p className="mt-1.5 font-mono text-sm tabular-nums">{formatTimeLeft(new Date(state.result.expiresAt).getTime() - now)}</p>
                </div>

                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                  <KeyRound className="mt-0.5 h-3.5 w-3.5 flex-none text-primary" />
                  The part after # is the decryption key. Celeris never sees it, so share the full link.
                </p>
              </div>
            </div>

            <Button className="mt-6 h-12 w-full rounded-full text-base font-semibold text-white" onClick={() => setState({ kind: "idle" })}>
              Done
            </Button>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

const noopSubscribe = () => () => {};

function ShareRow({ share, now, onDeleted }: { share: Share; now: number; onDeleted: () => void }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string>();
  // localStorage only exists in the browser; the server render shows no link.
  const link = useSyncExternalStore(noopSubscribe, () => getSavedLink(share.id), () => undefined);
  const ready = share.status === "ready";
  const blocked = share.status === "blocked";
  const end = new Date(share.expires_at).getTime();
  const start = new Date(share.created_at).getTime();
  const left = Math.max(0, Math.min(1, (end - now) / Math.max(1, end - start)));

  async function remove() {
    setDeleting(true);
    setError(undefined);
    const res = await fetch(`/api/cloud/shares/${share.id}`, { method: "DELETE" });
    if (res.ok) return onDeleted();
    setDeleting(false);
    setError((await res.json().catch(() => ({}))).error ?? "Could not delete.");
  }

  return (
    <li className="relative overflow-hidden rounded-2xl border border-border bg-card/40 px-4 py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className={cn("flex size-9 flex-none items-center justify-center rounded-xl", blocked ? "bg-red-500/10 text-red-500" : "bg-primary/10 text-primary")}>
            {blocked ? <AlertTriangle className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {share.file_count} file{share.file_count !== 1 && "s"} · {formatFileSize(share.total_size)}
            </p>
            <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
              {ready ? (
                <>
                  <span className="tabular-nums">Deletes in {formatTimeLeft(end - now)}</span>
                  <span className="flex items-center gap-1">
                    <Download className="h-3 w-3" /> opened {share.download_count}×
                  </span>
                  {!link && <span>Link saved in another browser</span>}
                </>
              ) : blocked ? (
                <span className="text-red-500">Taken down after reports</span>
              ) : (
                <span>Upload not finished</span>
              )}
            </p>
            {error && (
              <p role="alert" className="mt-1 text-xs text-red-500">
                {error}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {ready && link && <CopyButton text={link} label="Copy link" />}
          <AmicroButton type="button" variant="outline" size="sm" className="h-8 rounded-full px-3 text-red-500 hover:bg-red-500/10 hover:text-red-500" disabled={deleting} onClick={remove} aria-label="Delete now">
            {deleting ? <Loader2 className="animate-spin" size={14} /> : <ShakeIcon icon={Trash2} className="size-3.5" />}
            Delete
          </AmicroButton>
        </div>
      </div>
      {/* Time left, draining along the bottom edge */}
      {/* Width depends on the clock, so server and client differ by a hair; the 1s tick corrects it */}
      {ready && <span aria-hidden suppressHydrationWarning className="absolute bottom-0 left-0 h-0.5 bg-primary/60 transition-[width] duration-1000 ease-linear" style={{ width: `${left * 100}%` }} />}
    </li>
  );
}
