"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Download, House, Link2, Send } from "lucide-react";
import { AmicroButton, MorphIcon } from "@/components/ui/amicro/amicro";
import { Cube, Laptop, P, Phone, pts } from "@/components/home/iso";
import "./home.css";

// 404: a transfer with a gap in it. A packet leaves the laptop for the phone,
// reaches the broken stretch of the path and drops through the floor.
const LAP = { x: -70, y: 160 };
const PH = { x: 196, y: -30 };
const A = [LAP.x + 60, LAP.y + 26] as const; // where packets leave the laptop (world x, y)
const B = [PH.x - 4, PH.y + 20] as const; // where they would reach the phone
const at = (t: number, z = 8) => P(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, z);
const MID = [A[0] + (B[0] - A[0]) * 0.5, A[1] + (B[1] - A[1]) * 0.5] as const;
const HOLE = 26; // half the pit's side, world units

function LostPacketScene() {
  const reduced = useReducedMotion();
  const from = at(0), gapStart = at(0.4), gapEnd = at(0.6), to = at(1);
  const over = at(0.5), under = at(0.5, -34);
  const rim = [P(MID[0] - HOLE, MID[1] - HOLE), P(MID[0] + HOLE, MID[1] - HOLE), P(MID[0] + HOLE, MID[1] + HOLE), P(MID[0] - HOLE, MID[1] + HOLE)];
  // The pit's two far walls, seen from above: each rim edge dropped 32 units
  const drop = (p: readonly [number, number]) => [p[0], p[1] + 32] as const;

  return (
    <svg viewBox="-250 -80 500 290" className="iso w-full max-w-xl" role="img" aria-label="A file packet falls through a gap in the path between a laptop and a phone">
      <polygon className="iso-floor" points={pts(P(-130, -110), P(270, -110), P(270, 250), P(-130, 250))} />

      {/* The pit: dark mouth, far walls in shade */}
      <defs>
        <clipPath id="lost-mouth">
          <polygon points={pts(...rim)} />
        </clipPath>
      </defs>
      <polygon className="lost-pit" points={pts(...rim)} />
      <g clipPath="url(#lost-mouth)">
        <polygon className="lost-wall" points={pts(rim[3], rim[0], drop(rim[0]), drop(rim[3]))} />
        <polygon className="lost-wall lost-wall--b" points={pts(rim[0], rim[1], drop(rim[1]), drop(rim[0]))} />
      </g>

      {/* The path, broken over the pit */}
      <line className="iso-rail" x1={from[0]} y1={from[1]} x2={gapStart[0]} y2={gapStart[1]} />
      <line className="iso-rail lost-rail-end" x1={gapEnd[0]} y1={gapEnd[1]} x2={to[0]} y2={to[1]} />

      <Laptop x={LAP.x} y={LAP.y} />
      <Phone x={PH.x} y={PH.y} />

      {reduced ? (
        <g transform={`translate(${over[0]} ${over[1]})`}>
          <Cube />
        </g>
      ) : (
        <motion.g
          initial={{ x: from[0], y: from[1], opacity: 0 }}
          animate={{
            x: [from[0], from[0], over[0], over[0], under[0]],
            y: [from[1], from[1], over[1], over[1] - 6, under[1]],
            opacity: [0, 1, 1, 1, 0],
          }}
          transition={{ duration: 3.4, times: [0, 0.06, 0.55, 0.62, 0.82], ease: [0.45, 0, 0.55, 1], repeat: Infinity, repeatDelay: 0.6 }}
        >
          <Cube />
        </motion.g>
      )}
    </svg>
  );
}

export default function NotFound() {
  const path = usePathname();

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 pb-16 pt-24 sm:px-6">
      {/* Same soft warm light as the rest of the site */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_50%_at_50%_0%,hsl(var(--primary)/0.12),transparent_70%)]"
      />

      <motion.div
        className="relative flex w-full max-w-2xl flex-col items-center text-center"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.25, 0.8, 0.25, 1] }}
      >
        <LostPacketScene />

        <p className="mt-2 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-primary">404</span> Not found
        </p>
        <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
          <span className="text-muted-foreground">This page got </span>
          <span className="text-primary">lost in transit.</span>
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
          The link may be mistyped, or it may have expired: cloud links delete themselves when their timer runs out.
        </p>
        {path && path !== "/" && (
          <p className="mt-4 max-w-full truncate rounded-full border border-border bg-secondary/40 px-3 py-1 font-mono text-xs text-muted-foreground" title={path}>
            {path}
          </p>
        )}

        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <AmicroButton asChild size="lg" className="h-12 rounded-full px-7 text-base font-semibold">
            <Link href="/">
              <MorphIcon icon={House} hoverIcon={ArrowLeft} /> Back home
            </Link>
          </AmicroButton>
          <AmicroButton asChild size="lg" variant="outline" className="h-12 rounded-full bg-background/60 px-7 text-base backdrop-blur">
            <Link href="/share/transfer">
              <MorphIcon icon={Link2} hoverIcon={Send} /> Start a transfer
            </Link>
          </AmicroButton>
        </div>

        <Link href="/share/receive" className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary">
          <Download className="size-4" /> Have a key? Receive files
        </Link>
      </motion.div>
    </main>
  );
}
