"use client";

import { ReactLenis } from "lenis/react";
import { useReducedMotion } from "framer-motion";
import "lenis/dist/lenis.css";

/** Site-wide smooth wheel scrolling. Off for people who ask for reduced motion. */
export function SmoothScroll() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  // allowNestedScroll lets file lists, dialogs and menus scroll on their own.
  return <ReactLenis root options={{ lerp: 0.1, anchors: true, allowNestedScroll: true }} />;
}
