"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeftRight, Cloud } from "lucide-react";
import { UserMenu } from "@/components/auth/user-menu";
import { cn } from "@/lib/utils";

const MODES = [
  { href: "/share/transfer", label: "P2P", hint: "Direct device-to-device", Icon: ArrowLeftRight, match: ["/share"] },
  { href: "/cloud", label: "Cloud", hint: "Encrypted, self-deleting uploads", Icon: Cloud, match: ["/cloud", "/download"] },
];

function ModeSwitch() {
  const pathname = usePathname();

  return (
    <nav aria-label="Sharing mode" className="flex items-center gap-1 rounded-full border border-border bg-secondary/50 p-1 backdrop-blur">
      {MODES.map(({ href, label, hint, Icon, match }) => {
        const active = match.some((m) => pathname.startsWith(m));
        return (
          <Link
            key={href}
            href={href}
            title={hint}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-1.5 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="mode-pill"
                className="absolute inset-0 rounded-full bg-primary shadow-sm"
                transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
              />
            )}
            <Icon className="relative size-4" />
            <span className="relative">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export default function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-background/70 backdrop-blur-md">
      <div className="container mx-auto grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4">
        <Link href="/" className="flex items-center gap-2 justify-self-start" aria-label="Celeris home">
          {/* Both logos are rendered; CSS shows the one for the current theme (no flash, no hydration mismatch). */}
          <img src="/logo_Light.svg" alt="" className="size-8 object-contain dark:hidden" />
          <img src="/logo_Dark.svg" alt="" className="hidden size-8 object-contain dark:block" />
          <span className="hidden text-lg font-bold tracking-tight sm:inline">Celeris</span>
        </Link>

        <ModeSwitch />

        <div className="justify-self-end">
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
