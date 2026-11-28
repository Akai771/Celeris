"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { ArrowLeftRight, Cloud } from "lucide-react";
import { cn } from "@/lib/utils";

// Both stages read the theme and measure themselves, so they render on the client.
// The placeholder holds the stage's exact shape so nothing below it moves.
const Placeholder = () => <div className="aspect-[358/680] min-[672px]:aspect-[960/470]" />;
const P2PDemo = dynamic(() => import("./p2p-demo"), { ssr: false, loading: Placeholder });
const CloudDemo = dynamic(() => import("./cloud-demo"), { ssr: false, loading: Placeholder });

const MODES = [
  { id: "p2p", label: "Peer to peer", Icon: ArrowLeftRight, hint: "Both online: straight from one device to the other.", ms: 12500, Demo: P2PDemo },
  { id: "cloud", label: "Cloud", Icon: Cloud, hint: "Offline: an encrypted link that deletes itself.", ms: 16500, Demo: CloudDemo },
] as const;

/** The hero's product demo: P2P and Cloud, taking turns until someone picks one. */
export function HeroDemo() {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });

  // Advance once the current demo has played through one loop
  useEffect(() => {
    if (!auto || !inView) return;
    const t = setTimeout(() => setI((n) => (n + 1) % MODES.length), MODES[i].ms);
    return () => clearTimeout(t);
  }, [i, auto, inView]);

  const { Demo, hint, id } = MODES[i];

  return (
    <div ref={ref} className="flex w-full flex-col items-center">
      <div role="tablist" aria-label="Demo" className="flex items-center gap-1 rounded-full border border-border bg-background/60 p-1 backdrop-blur">
        {MODES.map((m, n) => {
          const active = n === i;
          return (
            <button
              key={m.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => {
                setAuto(false);
                setI(n);
              }}
              className={cn(
                "relative flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {active && (
                <motion.span layoutId="demo-pill" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", bounce: 0.2, duration: 0.45 }}>
                  {/* the turn's progress, so the switch never comes as a surprise */}
                  {auto && inView && (
                    <motion.span
                      key={`${m.id}-${i}`}
                      className="absolute inset-x-3 bottom-1 h-px origin-left rounded-full bg-primary-foreground/60"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: m.ms / 1000, ease: "linear" }}
                    />
                  )}
                </motion.span>
              )}
              <m.Icon className="relative size-4" />
              <span className="relative">{m.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={`hint-${id}`}
          className="mt-3 text-sm text-muted-foreground"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25 }}
        >
          {hint}
        </motion.p>
      </AnimatePresence>

      <div className="relative mt-8 w-full" role="tabpanel" aria-label={`${MODES[i].label} demo`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: [0.25, 0.8, 0.25, 1] }}
          >
            <Demo />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
