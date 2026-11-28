"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ArrowRight, Cloud, CloudUpload, Download, Link2, Send, UserRound, UserRoundX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AmicroButton, MorphIcon } from "@/components/ui/amicro/amicro";
import { cn } from "@/lib/utils";

// Contour lines that rise under the pointer and pulse on click
const Topography = dynamic(() => import("@/components/ui/react-bits/topography"), { ssr: false });

const KEY_LEN = 10;

/** The page's last word: start a transfer, or paste a key and go straight to receiving. */
export function ClosingCta() {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [key, setKey] = useState("");
  const valid = key.length === KEY_LEN;

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-border bg-card/30">
      {/* A contour landscape that lifts under the pointer, fading toward the form side */}
      <div className="absolute inset-0 [mask-image:linear-gradient(to_right,#000_35%,transparent_85%)]">
        <Topography
          color="#fb923c"
          lightMode={resolvedTheme === "light"}
          lineCount={20}
          lineWidth={1}
          tilt={38}
          speed={0.15}
          glow={0.45}
          opacity={resolvedTheme === "light" ? 0.5 : 0.7}
          fog={0.5}
          mouseStrength={0.7}
          className="h-full w-full"
        />
      </div>

      <div className="relative grid gap-10 p-6 sm:p-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16 lg:p-14">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Start sharing</p>
          <h2 className="mt-4 text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            Your file is
            <br />
            one key away.
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            Pick a file, share the key, and it&apos;s on their screen. No install, and no sign-up to send directly.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex flex-col gap-2 sm:items-center">
              <AmicroButton asChild size="lg" className="h-12 rounded-full px-7 text-base font-semibold">
                <Link href="/share/transfer">
                  <MorphIcon icon={Link2} hoverIcon={Send} /> Start a transfer
                </Link>
              </AmicroButton>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <UserRoundX className="size-3.5" /> No account needed
              </span>
            </div>
            <div className="flex flex-col gap-2 sm:items-center">
              <AmicroButton asChild size="lg" variant="outline" className="h-12 rounded-full bg-background/60 px-6 text-base backdrop-blur">
                <Link href="/cloud">
                  <MorphIcon icon={Cloud} hoverIcon={CloudUpload} /> Upload to the cloud
                </Link>
              </AmicroButton>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <UserRound className="size-3.5" /> Free account
              </span>
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) router.push(`/share/receive?id=${encodeURIComponent(key)}`);
          }}
          className="rounded-2xl border border-border bg-background/80 p-5 shadow-xl shadow-black/5 backdrop-blur sm:p-6"
        >
          <label htmlFor="cta-key" className="flex items-center gap-2 font-medium">
            <Download className="size-4 text-primary" /> Got a key?
          </label>
          <p className="mt-1 text-sm text-muted-foreground">Paste the 10-character key the sender shared.</p>

          <input
            id="cta-key"
            value={key}
            onChange={(e) => setKey(e.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, KEY_LEN))}
            placeholder="••••••••••"
            autoComplete="off"
            spellCheck={false}
            inputMode="text"
            className="mt-5 h-14 w-full rounded-xl border border-input bg-secondary/30 px-4 text-center font-mono text-xl tracking-[0.3em] outline-none transition-colors placeholder:text-muted-foreground/40 focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {/* One tick per character, so a short key is obvious before submitting */}
          <div className="mt-3 flex gap-1" aria-hidden>
            {Array.from({ length: KEY_LEN }, (_, i) => (
              <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors duration-200", i < key.length ? "bg-primary" : "bg-border")} />
            ))}
          </div>

          <Button type="submit" disabled={!valid} className="mt-5 h-11 w-full rounded-xl font-semibold">
            Receive files <ArrowRight />
          </Button>
        </form>
      </div>
    </div>
  );
}
