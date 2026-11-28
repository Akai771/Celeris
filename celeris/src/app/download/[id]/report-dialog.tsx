"use client";

import { useState } from "react";
import { Check, Flag, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { REPORT_REASONS } from "@/lib/cloud/constants";
import { cn } from "@/lib/utils";

export function ReportDialog({ shareId }: { shareId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>();
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string>();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return setError("Choose a reason.");
    setStatus("sending");
    setError(undefined);
    const res = await fetch(`/api/cloud/shares/${shareId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, details }),
    });
    if (res.ok) return setStatus("sent");
    setStatus("idle");
    setError((await res.json().catch(() => ({}))).error ?? "Could not send the report.");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-red-500">
          <Flag className="h-3 w-3" /> Report abuse
        </button>
      </DialogTrigger>
      <DialogContent className="w-[95vw] gap-0 rounded-3xl border border-border bg-background p-5 sm:max-w-md sm:p-7">
        {status === "sent" ? (
          <>
            <DialogHeader className="space-y-1 text-left">
              <span className="mb-3 flex size-10 items-center justify-center rounded-xl bg-green-500/10 text-green-500">
                <Check className="h-5 w-5" />
              </span>
              <DialogTitle className="text-xl font-semibold tracking-tight">Thanks for reporting</DialogTitle>
              <DialogDescription>
                Links reported by several people are taken down automatically, and we review every report.
              </DialogDescription>
            </DialogHeader>
            <Button type="button" className="mt-6 h-11 w-full rounded-full font-semibold text-white" onClick={() => setOpen(false)}>
              Close
            </Button>
          </>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5">
            <DialogHeader className="space-y-1 pr-8 text-left">
              <DialogTitle className="text-xl font-semibold tracking-tight">Report this link</DialogTitle>
              <DialogDescription>
                Files are encrypted, so we cannot see them. Tell us what is wrong.
              </DialogDescription>
            </DialogHeader>
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">Reason</legend>
              {REPORT_REASONS.map((r) => {
                const on = reason === r.value;
                return (
                  <label
                    key={r.value}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm transition-colors",
                      "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                      on ? "border-primary/60 bg-primary/5 text-foreground" : "border-border bg-secondary/30 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <input type="radio" name="reason" value={r.value} checked={on} onChange={() => setReason(r.value)} className="sr-only" />
                    {r.label}
                    <span className={cn("flex size-4 items-center justify-center rounded-full border", on ? "border-primary bg-primary" : "border-border")}>
                      {on && <span className="size-1.5 rounded-full bg-white" />}
                    </span>
                  </label>
                );
              })}
            </fieldset>
            <label className="flex flex-col gap-2 text-sm text-muted-foreground">
              Details (optional)
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={1000}
                rows={3}
                className="resize-none rounded-2xl border border-input bg-secondary/30 px-4 py-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>
            {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
            <Button type="submit" variant="destructive" className="h-11 w-full rounded-full font-semibold" disabled={status === "sending"}>
              {status === "sending" && <Loader2 className="animate-spin" />}
              Send report
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
