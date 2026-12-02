"use client";

import { Fragment } from "react";
import { motion, useReducedMotion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;
const WORD_STAGGER = 0.08;
const LOOP = 5; // seconds per disappear/reappear cycle

/** [text, className] */
export type Segment = [string, string?];

function Word({ children, index, className }: { children: React.ReactNode; index: number; className?: string }) {
  return (
    <motion.span
      className={`inline-block ${className ?? ""}`}
      initial={{ opacity: 0, y: "0.3em", filter: "blur(10px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.9, ease: EASE, delay: 0.15 + index * WORD_STAGGER }}
    >
      {children}
    </motion.span>
  );
}

/**
 * Words blur in one by one; the accent (last, primary-coloured) then dissolves
 * letter by letter and comes back on a loop. Each inner array of `lines` is one line.
 */
export function AnimatedHeading({ lines, accent, className }: { lines: Segment[][]; accent: string; className?: string }) {
  const reduce = useReducedMotion();

  if (reduce) {
    return (
      <h1 className={className}>
        {lines.map((line, l) => (
          <Fragment key={l}>
            {line.map(([text, cls], s) => <span key={s} className={cls}>{text} </span>)}
            {l < lines.length - 1 && <br />}
          </Fragment>
        ))}
        <span className="text-primary">{accent}</span>
      </h1>
    );
  }

  let i = 0;
  const words = lines.map((line) =>
    line.flatMap(([text, cls]) => text.trim().split(/\s+/).map((w) => ({ w, cls, index: i++ }))),
  );
  const label = [...lines.flat().map(([t]) => t.trim()), accent].join(" ");
  let k = 0; // letter index across the accent, for the stagger

  return (
    <h1 className={className} aria-label={label}>
      <span aria-hidden>
        {words.map((line, l) => (
          <Fragment key={l}>
            {line.map(({ w, cls, index }) => (
              <Fragment key={index}>
                <Word index={index} className={cls}>{w}</Word>{" "}
              </Fragment>
            ))}
            {l < words.length - 1 && <br />}
          </Fragment>
        ))}
        {accent.split(" ").map((w, a) => {
          const index = i + a;
          // Letters start dissolving once the reveal has settled.
          const loopStart = 0.15 + i * WORD_STAGGER + 1.6;
          return (
            <Fragment key={a}>
              {a > 0 && " "}
              <Word index={index} className="text-primary">
                {w.split("").map((ch) => (
                  <motion.span
                    key={k}
                    className="inline-block"
                    animate={{
                      opacity: [1, 1, 0, 0, 1, 1],
                      filter: ["blur(0px)", "blur(0px)", "blur(8px)", "blur(8px)", "blur(0px)", "blur(0px)"],
                      y: ["0em", "0em", "-0.15em", "-0.15em", "0em", "0em"],
                    }}
                    transition={{
                      duration: LOOP,
                      times: [0, 0.45, 0.6, 0.72, 0.86, 1],
                      ease: "easeInOut",
                      repeat: Infinity,
                      delay: loopStart + k++ * 0.06,
                    }}
                  >
                    {ch}
                  </motion.span>
                ))}
              </Word>
            </Fragment>
          );
        })}
      </span>
    </h1>
  );
}
