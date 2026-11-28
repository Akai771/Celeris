"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import type { LucideIcon } from "lucide-react";

/** A sentence that lights up word by word as it scrolls through the viewport. */
export function ScrollStatement({ text, accent = [] }: { text: string; accent?: string[] }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className="text-balance text-3xl font-semibold leading-[1.15] tracking-tight sm:text-5xl lg:text-6xl">
      {words.map((w, i) => (
        <Word key={i} p={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} accent={accent.includes(w.replace(/[.,]/g, ""))}>
          {w}
        </Word>
      ))}
    </p>
  );
}

function Word({ p, range, accent, children }: { p: MotionValue<number>; range: [number, number]; accent: boolean; children: ReactNode }) {
  const opacity = useTransform(p, range, [0.14, 1]);
  return (
    <>
      <motion.span style={{ opacity }} className={accent ? "text-primary" : undefined}>
        {children}
      </motion.span>{" "}
    </>
  );
}

export type Feature = { Icon: LucideIcon; name: string; text: string };

/** "Why Celeris": a pinned section whose cards slide sideways as you scroll down. */
export function FeatureTrack({ eyebrow, title, features }: { eyebrow: string; title: string; features: Feature[] }) {
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1]);

  // How far the track must travel so its last card ends at the viewport's edge
  useLayoutEffect(() => {
    const measure = () => {
      const el = track.current;
      if (el) setDistance(Math.max(0, el.scrollWidth - window.innerWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <section ref={ref} className="relative" style={{ height: `calc(100vh + ${distance}px)` }} aria-label={eyebrow}>
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <motion.div ref={track} style={{ x }} className="flex w-max items-stretch gap-4 px-4 sm:gap-6 sm:px-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))]">
          <div className="flex w-[78vw] max-w-sm flex-none flex-col justify-end pb-2 sm:w-[24rem]">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{eyebrow}</p>
            <h2 className="mt-4 text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">{title}</h2>
            <p className="mt-4 text-sm text-muted-foreground">Keep scrolling →</p>
          </div>
          {features.map(({ Icon, name, text }, i) => (
            <article
              key={name}
              className="group relative flex h-[min(26rem,62vh)] w-[78vw] max-w-sm flex-none flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card/50 p-7 transition-colors hover:border-primary/40 sm:w-[22rem]"
            >
              <span className="font-mono text-sm text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
              <Icon className="absolute right-6 top-6 size-24 text-primary/10 transition-all duration-500 group-hover:rotate-6 group-hover:text-primary/25" strokeWidth={1} />
              <div>
                <Icon className="size-6 text-primary" strokeWidth={1.75} />
                <h3 className="mt-5 text-xl font-semibold tracking-tight">{name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            </article>
          ))}
        </motion.div>
        <div className="mx-auto mt-10 h-px w-full max-w-6xl px-4 sm:px-6">
          <div className="h-px w-full bg-border">
            <motion.div className="h-px origin-left bg-primary" style={{ scaleX: bar }} />
          </div>
        </div>
      </div>
    </section>
  );
}
