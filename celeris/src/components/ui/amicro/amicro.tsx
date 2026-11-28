"use client";

import { createContext, forwardRef, useContext, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Merged from the amicro.dev buttons (Cloud Deploy, Copy Hash, Delete, Download,
// Share, Upload). Five of them were one icon-morph button with different icons
// and labels, the sixth a shake button. Here they are one button that keeps
// amicro's motion (scale 1.02 on hover, 0.96 on press, spring 600/28) and two
// icon parts, styled by the site's own Button variants instead of fixed white.
//
//   <AmicroButton><MorphIcon icon={Cloud} hoverIcon={CloudUpload} /> Upload</AmicroButton>
//   <AmicroButton variant="outline"><ShakeIcon icon={Trash2} /> Delete</AmicroButton>

const SPRING = { type: "spring", stiffness: 600, damping: 28 } as const;

const Hovered = createContext(false);

const MotionButton = motion.create(Button);

// Motion redefines these handlers with its own event types
type Clashing = "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration";

export const AmicroButton = forwardRef<HTMLButtonElement, Omit<ComponentPropsWithoutRef<typeof Button>, Clashing>>(function AmicroButton(
  { disabled, ...props },
  ref,
) {
  const [hovered, setHovered] = useState(false);
  const tap = useRef<ReturnType<typeof setTimeout>>(undefined);
  return (
    <Hovered.Provider value={hovered && !disabled}>
      <MotionButton
        ref={ref}
        disabled={disabled}
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        // Keyboard users get the same cue as a hover
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        // Touch has no hover: play it briefly on press
        onTapStart={() => {
          clearTimeout(tap.current);
          setHovered(true);
        }}
        onTap={() => (tap.current = setTimeout(() => setHovered(false), 450))}
        onTapCancel={() => setHovered(false)}
        whileHover={disabled ? undefined : { scale: 1.02 }}
        whileTap={disabled ? undefined : { scale: 0.96 }}
        {...props}
      />
    </Hovered.Provider>
  );
});

/**
 * amicro's icon morph: the icon scales out as the next one scales in. Shows
 * `hoverIcon` while the button is hovered; changing `icon` (Copy to Check once
 * copied) morphs the same way.
 */
export function MorphIcon({ icon, hoverIcon, className }: { icon: LucideIcon; hoverIcon?: LucideIcon; className?: string }) {
  const hovered = useContext(Hovered);
  const Icon = hovered && hoverIcon ? hoverIcon : icon;
  return (
    <span className="relative flex size-4 shrink-0 items-center justify-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={Icon.displayName ?? Icon.name}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          transition={SPRING}
          className="absolute inset-0 flex items-center justify-center"
        >
          <Icon className={cn("size-4", className)} />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** amicro's delete shake: a quick hop and wobble while hovered. */
export function ShakeIcon({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  const hovered = useContext(Hovered);
  return (
    <span className="relative flex size-4 shrink-0 items-center justify-center">
      <motion.span
        className="flex"
        animate={{ y: hovered ? [0, -2, 0, -2, 0] : 0, rotate: hovered ? [0, -10, 10, -10, 0] : 0 }}
        transition={{ duration: 0.25 }}
      >
        <Icon className={cn("size-4", className)} />
      </motion.span>
    </span>
  );
}
