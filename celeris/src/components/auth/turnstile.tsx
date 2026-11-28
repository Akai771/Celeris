"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type TurnstileApi = {
  render(el: HTMLElement, opts: { sitekey: string; theme?: "auto" | "light" | "dark" }): string;
  reset(id: string): void;
  remove(id: string): void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

// Renders Cloudflare Turnstile inside a <form>; it adds a hidden "cf-turnstile-response" input.
// Pass the form's action state as resetSignal: tokens are single-use, so each submit needs a fresh one.
export function Turnstile({ resetSignal }: { resetSignal?: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);

  const render = () => {
    if (!SITE_KEY || !box.current || !window.turnstile || widget.current) return;
    widget.current = window.turnstile.render(box.current, { sitekey: SITE_KEY, theme: "auto" });
  };

  useEffect(
    () => () => {
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    },
    [],
  );

  useEffect(() => {
    if (widget.current) window.turnstile?.reset(widget.current);
  }, [resetSignal]);

  if (!SITE_KEY) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={render} />
      <div ref={box} className="flex justify-center min-h-[65px]" />
    </>
  );
}
