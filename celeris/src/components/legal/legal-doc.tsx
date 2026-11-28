"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type LegalSection = { id: string; title: string; body: ReactNode };

export function LegalDoc({ title, accent, updated, intro, sections, contact, footnote, other }: {
  title: string;
  accent: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
  contact: { title: string; text: string; href: string };
  footnote?: string;
  other: { href: string; label: string };
}) {
  const [active, setActive] = useState(sections[0]?.id);

  // Highlight the section nearest the top of the viewport
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [sections]);

  return (
    <main className="relative min-h-screen px-4 pb-24 pt-28 sm:px-6 sm:pt-36">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_50%_at_50%_0%,hsl(var(--primary)/0.12),transparent_70%)]"
      />
      <div className="relative mx-auto w-full max-w-5xl">
        <header className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Legal</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
            {title} <span className="text-primary">{accent}</span>
          </h1>
          <p className="mt-4 text-sm text-muted-foreground">Last updated {updated}</p>
        </header>

        <div className="mt-12 grid gap-12 lg:grid-cols-[200px_1fr] lg:gap-16">
          <nav aria-label="On this page" className="hidden lg:block">
            <ol className="sticky top-28 space-y-1 border-l border-border text-sm">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className={cn(
                      "-ml-px flex gap-3 border-l py-1.5 pl-4 transition-colors",
                      active === s.id
                        ? "border-primary text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span className="font-mono text-xs leading-5 opacity-60">{String(i + 1).padStart(2, "0")}</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="min-w-0">
            <div className="text-lg leading-8 text-foreground/90">{intro}</div>

            <div className="mt-12 divide-y divide-border border-t border-border">
              {sections.map((s, i) => (
                <section key={s.id} id={s.id} className="scroll-mt-28 py-10">
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-xs text-primary">{String(i + 1).padStart(2, "0")}</span>
                    <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{s.title}</h2>
                  </div>
                  <div className="mt-5 space-y-4 text-[15px] leading-7 text-muted-foreground sm:pl-9 [&_strong]:font-medium [&_strong]:text-foreground">
                    {s.body}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-6 rounded-3xl border border-border bg-card/40 p-6 sm:p-8">
              <h2 className="text-xl font-semibold tracking-tight">{contact.title}</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{contact.text}</p>
              <a
                href={contact.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
              >
                Open GitHub Issues <ArrowUpRight className="size-4" />
              </a>
            </div>

            {footnote && <p className="mt-6 text-xs leading-5 text-muted-foreground">{footnote}</p>}
            <p className="mt-4 text-sm text-muted-foreground">
              Also read our{" "}
              <Link href={other.href} className="text-foreground underline-offset-4 hover:underline">
                {other.label}
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
