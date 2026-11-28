"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { ArrowLeftRight, ArrowRight, Cloud, UserRound, UserRoundX } from "lucide-react";
import { IsoStoryScene } from "./iso";
import { cn } from "@/lib/utils";

// How a file travels, told by scrolling. The section is tall and its content
// sticks to the viewport; scroll progress through it moves the files in the
// isometric scene and walks the steps. P2P first, then the cloud.
const STEPS = [
  { from: 0, chapter: "p2p", title: "Pick files, share a key", text: "Open the page and drop your files. No account, no sign-up: you get a 10-character key to share." },
  { from: 0.14, chapter: "p2p", title: "A quick introduction", text: "A signaling server helps the two devices find each other. That handshake is all it ever sees." },
  { from: 0.28, chapter: "p2p", title: "Straight across", text: "Files stream device to device, encrypted with DTLS, with no size limit. Nothing is stored anywhere." },
  { from: 0.44, chapter: "cloud", title: "Not online? Sign in and encrypt", text: "Cloud uploads need a free account. Files are encrypted in your browser with AES-256 before they leave it." },
  { from: 0.6, chapter: "cloud", title: "Held on a timer", text: "Only encrypted data reaches storage, kept for the time you picked: 15 minutes up to 24 hours." },
  { from: 0.74, chapter: "cloud", title: "Opened with the link", text: "The key rides inside the link and never reaches our servers. They download and decrypt on their device, no account needed." },
  { from: 0.9, chapter: "cloud", title: "Then it's gone", text: "When the timer runs out, the files are deleted automatically. You can delete them early, too." },
] as const;

const CHAPTERS = {
  p2p: { label: "Peer to peer", Icon: ArrowLeftRight, account: "No account", AccountIcon: UserRoundX, href: "/share/transfer", cta: "Start a transfer" },
  cloud: { label: "Cloud, on a timer", Icon: Cloud, account: "Free account to upload", AccountIcon: UserRound, href: "/cloud", cta: "Upload to cloud" },
} as const;

export function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [step, setStep] = useState(0);
  useMotionValueEvent(p, "change", (v) => {
    let i = 0;
    while (i + 1 < STEPS.length && v >= STEPS[i + 1].from) i++;
    setStep(i);
  });
  const rail = useTransform(p, [0, 1], [0, 1]);
  const chapter = CHAPTERS[STEPS[step].chapter];

  return (
    <section ref={ref} className="relative h-[520vh]" aria-label="How it works">
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-6 px-4 pt-16 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 lg:pt-0">
          {/* Steps */}
          <div className="order-2 lg:order-1">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">How it works</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={STEPS[step].chapter}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="flex items-center gap-2"
                >
                  <span className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground">
                    <chapter.Icon className="size-4" /> {chapter.label}
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm text-muted-foreground">
                    <chapter.AccountIcon className="size-4" /> {chapter.account}
                  </span>
                </motion.span>
              </AnimatePresence>
            </div>

            {/* Desktop: the whole list, the current step lit, a rail filling beside it */}
            <ol className="relative mt-8 hidden space-y-1 pl-6 lg:block">
              <span aria-hidden className="absolute bottom-2 left-[5px] top-2 w-px bg-border" />
              <motion.span aria-hidden className="absolute left-[5px] top-2 w-px origin-top bg-primary" style={{ scaleY: rail, bottom: 8 }} />
              {STEPS.map((s, i) => {
                const on = i === step;
                const done = i < step;
                return (
                  <li key={s.title} className="relative py-2">
                    <span
                      aria-hidden
                      className={cn(
                        "absolute -left-6 top-[14px] size-[11px] rounded-full border-2 transition-colors duration-300",
                        on ? "border-primary bg-primary" : done ? "border-primary bg-background" : "border-border bg-background",
                      )}
                    />
                    <p className={cn("font-medium transition-colors duration-300", on ? "text-foreground" : "text-muted-foreground/60")}>{s.title}</p>
                    <div className={cn("grid transition-[grid-template-rows,opacity] duration-500 ease-out", on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                      <p className="overflow-hidden text-sm leading-relaxed text-muted-foreground">
                        <span className="block pt-1.5">{s.text}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* Mobile: just the current step */}
            <div className="mt-5 min-h-[7.5rem] lg:hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    {step + 1} / {STEPS.length}
                  </p>
                  <p className="mt-1 text-lg font-semibold tracking-tight">{STEPS[step].title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{STEPS[step].text}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            <Link
              href={chapter.href}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-primary"
            >
              {chapter.cta} <ArrowRight className="size-4" />
            </Link>
          </div>

          {/* Scene */}
          <div className="order-1 lg:order-2">
            <IsoStoryScene p={p} />
          </div>
        </div>
      </div>
    </section>
  );
}
