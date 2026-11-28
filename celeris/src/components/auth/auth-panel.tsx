"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

// The stages read the theme and measure themselves, so they render on the client only.
const Placeholder = () => <div className="aspect-[960/470]" />;
const CloudDemo = dynamic(() => import("@/components/home/cloud-demo"), { ssr: false, loading: Placeholder });
const P2PDemo = dynamic(() => import("@/components/home/p2p-demo"), { ssr: false, loading: Placeholder });

const PANELS = {
  cloud: {
    Demo: CloudDemo,
    tag: "Celeris Cloud",
    lead: "Encrypted in your browser.",
    rest: " Gone when the timer runs out.",
  },
  p2p: {
    Demo: P2PDemo,
    tag: "Peer to peer",
    lead: "Straight from device to device.",
    rest: " No account, no size limit, no server in between.",
  },
} as const;

/** Sign in shows the cloud demo; sign up shows peer to peer. */
export function AuthPanel() {
  const pathname = usePathname();
  const { Demo, tag, lead, rest } = PANELS[pathname.startsWith("/auth/signup") ? "p2p" : "cloud"];

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-border bg-gradient-to-b from-secondary/60 to-secondary/10 p-10 xl:p-12">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(hsl(var(--foreground)/0.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(70%_60%_at_50%_45%,#000,transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-2/3 bg-[radial-gradient(60%_60%_at_50%_0%,hsl(var(--primary)/0.16),transparent_70%)]"
      />
      <div className="relative my-auto w-full">
        <Demo />
      </div>
      <div className="relative">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{tag}</p>
        <p className="mt-3 max-w-sm text-2xl font-semibold leading-snug tracking-tight">
          {lead}
          <span className="text-muted-foreground">{rest}</span>
        </p>
      </div>
    </div>
  );
}
