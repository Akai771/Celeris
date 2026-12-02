"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowLeftRight, ArrowRight, ChevronDown, Cloud, CloudUpload, Eye, Infinity as InfinityIcon, KeyRound, Link2, Send, Timer, UserRound, UserRoundX } from "lucide-react";
import { useTheme } from "next-themes";
import { AmicroButton, MorphIcon } from "@/components/ui/amicro/amicro";
import Footer from "@/components/CustomComponents/footer";
import { HeroDemo } from "@/components/home/hero-demo";
import { AnimatedHeading } from "@/components/home/hero-heading";
import { HowItWorks } from "@/components/home/how-it-works";
import { FeatureTrack, ScrollStatement } from "@/components/home/scroll-bits";
import { ClosingCta } from "@/components/home/closing-cta";
import { cn } from "@/lib/utils";
import "./index.css";
import "./home.css";

// Threads that bunch at two nodes and carry light when clicked: a network moving
// data. WebGL, client only, paused offscreen.
const WebThreads = dynamic(() => import("@/components/ui/react-bits/web-threads"), { ssr: false });
const Beams = dynamic(() => import("@/components/ui/react-bits/beams"), { ssr: false });
// Hero background experiment: set to "threads" to roll back.
const HERO_BG: "threads" | "beams" = "beams";
// Animated hero heading experiment: set to false to roll back.
const ANIMATED_HEADING = true;

const EASE = [0.25, 0.8, 0.25, 1] as const;

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{children}</p>;
}

const FEATURES = [
  { Icon: ArrowLeftRight, name: "Two ways to send", text: "Live peer to peer when you're both online. An encrypted cloud link when you're not." },
  { Icon: KeyRound, name: "Encrypted end to end", text: "DTLS between devices. AES-256 in your browser for the cloud, with the key kept in the link." },
  { Icon: Timer, name: "Links that delete themselves", text: "Pick 15 minutes to 24 hours. When time's up, the files are gone from storage." },
  { Icon: InfinityIcon, name: "Big files welcome", text: "No size limit peer to peer. Up to 2 GB and 100 files in one cloud link." },
  { Icon: UserRoundX, name: "No account to receive", text: "Opening a key or a link needs nothing but a browser. Sign in only to upload to the cloud." },
  { Icon: Eye, name: "Stay in control", text: "See how often each cloud link was opened and how long it has left, or delete it early." },
];

const FAQS = [
  {
    q: "What's the difference between peer to peer and cloud?",
    a: "Peer to peer sends files straight from your device to theirs while you're both online: nothing is stored, and there's no size limit. Cloud is for when they aren't online: your files are encrypted, uploaded, and shared as a link that works until the timer you chose runs out.",
  },
  {
    q: "Can Celeris see my files?",
    a: "No. Peer-to-peer files never touch our servers; they travel directly between devices, encrypted with DTLS. Cloud files are encrypted in your browser with AES-256 before upload, file names included. The key lives in the part of the link after #, which browsers never send to a server, so we only ever store data we can't read.",
  },
  {
    q: "Are there size limits?",
    a: "Peer to peer has none. A cloud upload can hold up to 2 GB across up to 100 files, and each account can store 2 GB at a time. Space frees up as your links expire or when you delete them.",
  },
  {
    q: "Do I need an account?",
    a: "Only to upload to the cloud, so storage limits can be tied to you. Sending peer to peer, receiving with a key, and downloading from a cloud link all work without one.",
  },
  {
    q: "How long do keys and links last?",
    a: "A peer-to-peer key works while the sender keeps the page open. A cloud link works for the time picked at upload (15 minutes, 30 minutes, 1 hour, 6 hours or 24 hours), then the files are deleted automatically.",
  },
  {
    q: "Can I delete a cloud upload before it expires?",
    a: "Yes. Every live upload is listed on the Cloud page with its time left and how often it was opened; delete it there and the link stops working right away. Deleting your account removes all of your uploads too.",
  },
  {
    q: "What does the recipient need?",
    a: "Just a browser, on any device. For peer to peer they enter your 10-character key or open your link while you're both online. For cloud they open the full link before it expires; the files are decrypted on their device as they download.",
  },
  {
    q: "What happens if the connection drops?",
    a: "A peer-to-peer transfer stops and has to be started again, so a steady connection helps. Cloud uploads retry interrupted parts on their own, and you can cancel at any point.",
  },
  {
    q: "What if a link is used to share something harmful?",
    a: "Anyone with a cloud link can report it from the download page. Links reported by several people are taken down automatically, and every report is reviewed.",
  },
];

export default function HomePage() {
  const [open, setOpen] = useState<number | null>(0);
  const { resolvedTheme } = useTheme();
  const light = resolvedTheme === "light";

  // The hero hands over to the page as it scrolls away: copy lifts and fades,
  // the demo flattens out of its tilt and comes forward.
  const hero = useRef<HTMLElement>(null);
  const { scrollYProgress: h } = useScroll({ target: hero, offset: ["start start", "end start"] });
  const copyY = useTransform(h, [0, 0.5], [0, -90]);
  const copyOpacity = useTransform(h, [0, 0.4], [1, 0]);
  const copyBlur = useTransform(h, [0, 0.4], ["blur(0px)", "blur(6px)"]);
  const tilt = useTransform(h, [0, 0.35], [16, 0]);
  const demoScale = useTransform(h, [0, 0.35], [0.94, 1]);
  const threadsOpacity = useTransform(h, [0, 0.6], [1, 0]);

  return (
    // overflow-x-clip, not hidden: hidden would make this a scroll container and break the sticky sections
    <div className="relative flex w-full flex-col overflow-x-clip bg-background text-foreground">
      {/* A fine grain over the whole page, so flat areas feel like material */}
      <div aria-hidden className="page-grain pointer-events-none fixed inset-0 z-0" />

      {/* Hero */}
      <section ref={hero} className="relative">
        <motion.div aria-hidden style={{ opacity: threadsOpacity }} className="absolute inset-x-0 top-0 h-190 mask-[linear-gradient(to_bottom,#000_60%,transparent)]">
          {HERO_BG === "beams" ? (
            <Beams
              color={light ? "#ea580c" : "#fb923c"}
              lightMode={light}
              beamWidth={120}
              rotation={30}
              speed={0.6}
              brightness={light ? 1.1 : 1.4}
              opacity={light ? 0.55 : 0.7}
              fade={0.25}
              mouseStrength={0.7}
            />
          ) : (
          <WebThreads
            colors={["#fb923c", "#fdba74", "#ea580c"]}
            coreColor={light ? "#7c2d12" : "#fff7ed"}
            lightMode={light}
            threadCount={9}
            nodes={2}
            spread={0.22}
            frequency={4}
            speed={0.18}
            glow={0.015}
            brightness={light ? 0.6 : 0.4}
            opacity={light ? 0.55 : 0.65}
            depth={0.5}
            position={0.6}
            fade={0.25}
            mouseStrength={0.7}
          />
          )}
        </motion.div>
        {/* A soft pool of page colour behind the copy keeps the headline readable over the threads */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-24 h-120 bg-[radial-gradient(42%_50%_at_50%_45%,hsl(var(--background)/0.85),transparent_75%)]" />

        <div className="relative mx-auto flex w-full max-w-7xl flex-col items-center px-4 pt-32 sm:px-6 sm:pt-40">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
            style={{ y: copyY, opacity: copyOpacity, filter: copyBlur }}
            className="flex flex-col items-center text-center"
          >
            <Link
              href="/cloud"
              className="group mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-background/60 py-1 pl-1 pr-3 text-xs text-muted-foreground backdrop-blur transition-colors hover:border-primary/40 hover:text-foreground"
            >
              <span className="rounded-full bg-primary/15 px-2 py-0.5 font-medium text-primary">New</span>
              Encrypted cloud links that expire
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
            {ANIMATED_HEADING ? (
              <AnimatedHeading
                className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl"
                lines={[[["Send files directly."]], [["Or let them", "text-muted-foreground"]]]}
                accent="disappear."
              />
            ) : (
            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Send files directly.
              <br />
              <span className="text-muted-foreground">Or let them </span>
              <span className="text-primary">disappear.</span>
            </h1>
            )}
            <p className="mt-6 max-w-xl text-base text-muted-foreground sm:text-lg">
              Peer-to-peer transfers with no size limit. Encrypted cloud links that delete themselves on a timer.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex flex-col items-center gap-2">
                <AmicroButton asChild size="lg" className="h-12 rounded-full px-7 text-base font-semibold">
                  <Link href="/share/transfer">
                    <MorphIcon icon={Link2} hoverIcon={Send} /> Start a transfer
                  </Link>
                </AmicroButton>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <UserRoundX className="size-3.5" /> No account needed
                </span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <AmicroButton asChild size="lg" variant="outline" className="h-12 rounded-full bg-background/60 px-7 text-base backdrop-blur">
                  <Link href="/cloud">
                    <MorphIcon icon={Cloud} hoverIcon={CloudUpload} /> Upload to cloud
                  </Link>
                </AmicroButton>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <UserRound className="size-3.5" /> Free account
                </span>
              </div>
            </div>
          </motion.div>

          <div className="mt-14 w-full max-w-240 perspective-[1400px] sm:mt-16">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.25, ease: EASE }}
              style={{ rotateX: tilt, scale: demoScale, transformOrigin: "50% 0%" }}
            >
              <HeroDemo />
            </motion.div>
          </div>
        </div>
      </section>

      {/* How a file travels: pinned, driven by scroll */}
      <HowItWorks />

      {/* One sentence, lit word by word */}
      <section className="mx-auto w-full max-w-5xl px-4 py-32 sm:px-6 sm:py-44">
        <ScrollStatement
          text="Files shouldn't outlive their purpose. Send them straight to the person who needs them, or leave a link that cleans up after itself."
          accent={["purpose", "straight", "itself"]}
        />
      </section>

      {/* Why Celeris: cards slide sideways as you scroll */}
      <FeatureTrack eyebrow="Why Celeris" title="Fast, private, and out of your way." features={FEATURES} />

      {/* FAQ */}
      <section className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-24 sm:px-6 sm:py-32 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div>
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Questions, answered.</h2>
          <p className="mt-4 text-muted-foreground">
            Something else?{" "}
            <a
              href="https://github.com/akai771/celeris/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
            >
              Ask on GitHub
            </a>
            .
          </p>
        </div>
        <div>
          <div className="divide-y divide-border border-y border-border">
            {FAQS.map(({ q, a }, i) => {
              const isOpen = open === i;
              return (
                <div key={q}>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left font-medium transition-colors hover:text-primary"
                  >
                    {q}
                    <ChevronDown className={cn("size-4 flex-none text-muted-foreground transition-transform duration-300", isOpen && "rotate-180")} />
                  </button>
                  <div
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <p className="overflow-hidden pr-10 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                      <span className="block pb-5">{a}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-24 sm:px-6 sm:pb-32">
        <ClosingCta />
      </section>

      <Footer />
    </div>
  );
}
