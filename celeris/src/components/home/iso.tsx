"use client";

import type { ReactNode } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";

// Isometric scene for the scroll story. World units: x runs down-right,
// y runs down-left, z runs up. One 2:1 projection for every shape.
// Nothing here animates on its own: every change is driven by scroll progress.
export const C = Math.cos(Math.PI / 6);
export const P = (x: number, y: number, z = 0) => [(x - y) * C, (x + y) * 0.5 - z] as const;
export const pts = (...p: (readonly [number, number])[]) => p.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
export type Pt = readonly [number, number];

/** Affine maps for drawing flat 2D art onto a box face, origin at world point o. */
export const face = {
  // the face looking down-left (+y): u along x, v down
  left: (o: Pt) => `matrix(${C} 0.5 0 1 ${o[0]} ${o[1]})`,
  // the face looking down-right (+x): u runs left to right (toward -y), v down
  right: (o: Pt) => `matrix(${C} -0.5 0 1 ${o[0]} ${o[1]})`,
  top: (o: Pt) => `matrix(${C} 0.5 ${-C} 0.5 ${o[0]} ${o[1]})`,
};

type Tone = "base" | "accent" | "dark";

export function Box({ x, y, z = 0, w, d, h, tone = "base", children }: { x: number; y: number; z?: number; w: number; d: number; h: number; tone?: Tone; children?: ReactNode }) {
  const t = P(x, y, z + h), r = P(x + w, y, z + h), b = P(x + w, y + d, z + h), l = P(x, y + d, z + h);
  const r0 = P(x + w, y, z), b0 = P(x + w, y + d, z), l0 = P(x, y + d, z);
  return (
    <g className="iso-box" data-tone={tone}>
      <polygon className="iso-left" points={pts(l0, b0, b, l)} />
      <polygon className="iso-right" points={pts(b0, r0, r, b)} />
      <polygon className="iso-top" points={pts(t, r, b, l)} />
      {children}
    </g>
  );
}

export function Laptop({ x, y }: { x: number; y: number }) {
  // Base, then the lid standing on its back edge; its screen faces +y.
  const screen = P(x + 6, y + 4, 57);
  return (
    <g>
      <Box x={x} y={y} w={84} d={60} h={5} />
      <Box x={x} y={y} z={5} w={84} d={4} h={56} />
      <g transform={face.left(screen)}>
        <rect className="iso-screen" width={72} height={44} rx={2} />
        <rect className="iso-ui" x={8} y={9} width={30} height={4} rx={2} />
        <rect className="iso-ui iso-ui--faint" x={8} y={18} width={46} height={3} rx={1.5} />
        <rect className="iso-ui iso-ui--faint" x={8} y={25} width={38} height={3} rx={1.5} />
        <rect className="iso-ui-accent" x={8} y={33} width={20} height={5} rx={2.5} />
      </g>
    </g>
  );
}

export function Phone({ x, y }: { x: number; y: number }) {
  // Lying flat would hide it; stood up, its screen faces +x.
  const screen = P(x + 6, y + 36, 64);
  return (
    <g>
      <Box x={x} y={y} w={6} d={40} h={70} tone="dark" />
      <g transform={face.right(screen)}>
        <rect className="iso-screen" width={32} height={58} rx={4} />
        <rect className="iso-ui" x={6} y={10} width={14} height={3} rx={1.5} />
        <rect className="iso-ui iso-ui--faint" x={6} y={18} width={20} height={3} rx={1.5} />
        <rect className="iso-ui-accent" x={6} y={44} width={20} height={6} rx={3} />
      </g>
    </g>
  );
}

export const Cube = ({ locked }: { locked?: boolean }) => (
  <Box x={-5} y={-5} w={10} d={10} h={10} tone="accent">
    {locked && (
      <g transform={face.left(P(-2.5, 5, 8))}>
        <rect className="iso-cube-lock" x={0} y={2.5} width={5} height={4} rx={0.8} />
        <path className="iso-cube-shackle" d="M1 2.5V1.6a1.5 1.5 0 0 1 3 0v0.9" />
      </g>
    )}
  </Box>
);

/** A packet that travels a → b while scroll progress runs through [start, end]. */
function Packet({ p, a, b, start, end, delay = 0, locked, hold = 0.015 }: { p: MotionValue<number>; a: Pt; b: Pt; start: number; end: number; delay?: number; locked?: boolean; hold?: number }) {
  const s = start + delay, e = end + delay;
  const x = useTransform(p, [s, e], [a[0], b[0]], { clamp: true });
  const y = useTransform(p, [s, e], [a[1], b[1]], { clamp: true });
  const opacity = useTransform(p, [s - hold, s, e, e + hold], [0, 1, 1, 0]);
  return (
    <motion.g style={{ x, y, opacity }}>
      <Cube locked={locked} />
    </motion.g>
  );
}

// Layout, in world units: the sender bottom-left, the receiver top-right,
// the signaling server behind them, and the vault rising between them.
const LAP = { x: -70, y: 160 };
const PH = { x: 196, y: -30 };
const SIG = { x: -40, y: -40 };
const VAULT = { x: 36, y: 36 };

/** Scroll progress 0..1 drives the whole story; see how-it-works.tsx for the beats. */
export function IsoStoryScene({ p }: { p: MotionValue<number> }) {
  const from = P(LAP.x + 60, LAP.y + 26, 8);
  const to = P(PH.x - 4, PH.y + 20, 8);
  const vIn = P(VAULT.x, VAULT.y + 60, 8);
  const vOut = P(VAULT.x + 72, VAULT.y + 20, 8);
  const sigTop = P(SIG.x + 14, SIG.y + 14, 58);
  const top = P(VAULT.x + 36, VAULT.y + 36, 72);
  const R = 22, circ = 2 * Math.PI * R;

  // P2P chapter
  const hand = useTransform(p, [0.12, 0.18, 0.3, 0.36], [0.12, 1, 1, 0.12]);
  const directRail = useTransform(p, [0.26, 0.3, 0.44, 0.5], [0.25, 1, 1, 0]);
  const server = useTransform(p, [0.44, 0.52], [1, 0.25]);
  // Cloud chapter
  const vaultY = useTransform(p, [0.44, 0.54], [90, 0], { clamp: true });
  const vaultOn = useTransform(p, [0.44, 0.5], [0, 1]);
  const cloudRail = useTransform(p, [0.5, 0.56], [0, 1]);
  const ringOffset = useTransform(p, [0.68, 0.94], [0, circ], { clamp: true });
  const stored = useTransform(p, [0.68, 0.7, 0.92, 0.95], [0, 1, 1, 0]);
  const storedScale = useTransform(p, [0.92, 0.95], [1, 0.2], { clamp: true });
  const gone = useTransform(p, [0.93, 0.955, 1], [0, 1, 0.6]);
  const lockAtLaptop = useTransform(p, [0.5, 0.54, 0.6, 0.61], [0, 1, 1, 0]);

  return (
    <svg viewBox="-250 -90 500 300" className="iso" role="img" aria-label="Isometric scene: a laptop sends files to a phone, first directly, then through a timed, encrypted vault">
      <polygon className="iso-floor" points={pts(P(-130, -110), P(270, -110), P(270, 250), P(-130, 250))} />

      {/* the direct path, then the two cloud legs */}
      <motion.line className="iso-rail" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} style={{ opacity: directRail }} />
      <motion.g style={{ opacity: cloudRail }}>
        <line className="iso-rail" x1={from[0]} y1={from[1]} x2={vIn[0]} y2={vIn[1]} />
        <line className="iso-rail" x1={vOut[0]} y1={vOut[1]} x2={to[0]} y2={to[1]} />
      </motion.g>

      {/* signaling server: only introduces the devices */}
      <motion.g style={{ opacity: server }}>
        <Box x={SIG.x} y={SIG.y} w={28} d={28} h={58} tone="dark" />
        <circle className="iso-led" cx={P(SIG.x + 28, SIG.y + 8, 48)[0]} cy={P(SIG.x + 28, SIG.y + 8, 48)[1]} r={1.8} />
        {[P(LAP.x + 42, LAP.y + 2, 60), P(PH.x + 3, PH.y + 6, 70)].map((e, i) => (
          <motion.line key={i} className="iso-hand" x1={sigTop[0]} y1={sigTop[1]} x2={e[0]} y2={e[1]} style={{ opacity: hand }} />
        ))}
      </motion.g>

      <Laptop x={LAP.x} y={LAP.y} />

      {/* the vault rises for the cloud chapter: lock on the front, timer ring on top */}
      <motion.g style={{ y: vaultY, opacity: vaultOn }}>
        <Box x={VAULT.x} y={VAULT.y} w={72} d={72} h={64} tone="dark" />
        <g transform={face.left(P(VAULT.x + 26, VAULT.y + 72, 44))}>
          <rect className="iso-lock" x={4} y={10} width={14} height={11} rx={2} />
          <path className="iso-shackle" d="M7 10V7a4 4 0 0 1 8 0v3" />
        </g>
        <g transform={face.top(top)}>
          <circle className="iso-ring-track" r={R} />
          <motion.circle className="iso-ring" r={R} strokeDasharray={circ} style={{ strokeDashoffset: ringOffset }} transform="rotate(-90)" />
          <motion.circle className="iso-gone" r={R + 6} style={{ opacity: gone }} />
        </g>
        {/* plain <g> for the translate: a CSS transform from motion would replace the attribute */}
        <g transform={`translate(${top[0]} ${top[1] - 6})`}>
          <motion.g style={{ opacity: stored, scale: storedScale }}>
            <Cube locked />
          </motion.g>
        </g>
      </motion.g>

      <Phone x={PH.x} y={PH.y} />

      {/* P2P: three packets stream across, straight */}
      {[0, 0.025, 0.05].map((d) => (
        <Packet key={d} p={p} a={from} b={to} start={0.29} end={0.39} delay={d} />
      ))}

      {/* Cloud: locked at the laptop, into the vault, later out to the phone */}
      <g transform={`translate(${from[0]} ${from[1]})`}>
        <motion.g style={{ opacity: lockAtLaptop }}>
          <Cube locked />
        </motion.g>
      </g>
      <Packet p={p} a={from} b={vIn} start={0.6} end={0.68} locked />
      <Packet p={p} a={vOut} b={to} start={0.76} end={0.86} locked />
    </svg>
  );
}
