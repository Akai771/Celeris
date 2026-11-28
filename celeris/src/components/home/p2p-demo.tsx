"use client";

import { useTheme } from "next-themes";
import { ArrowLeftRight, Check } from "lucide-react";
import { Badge, Button, Collapse, Count, Field, Meter, Phone, Stage, States, Window, type Act, type Layout } from "@/components/stageshow/kit";
import "./p2p-demo.css";

// Celeris P2P as a device pair. The sender's laptop holds a file and shows its
// 10-character key, waiting. On the phone the key is typed and Connect tapped; the
// laptop's status turns to Connected, both progress bars fill together, and the
// laptop reads Sent while the phone shows the saved file. Done on the phone
// clears its field and the laptop goes back to waiting: the loop's seen cause.

type Phase = "wait" | "conn" | "xfer" | "done";
type S = { key: string; focus: boolean; phase: Phase; pct: number };

const KEY = "Xk7Qp2Lm9a";
const initial: S = { key: "", focus: false, phase: "wait", pct: 0 };
const poster: S = { key: KEY, focus: false, phase: "done", pct: 100 };

type Geo = { win: { x: number; y: number; w: number; h: number }; phone: { x: number; y: number; w: number } };
const GEO: Record<Layout, Geo> = {
  wide: { win: { x: 40, y: 40, w: 700, h: 520 }, phone: { x: 620, y: 64, w: 300 } },
  compact: { win: { x: 16, y: 16, w: 400, h: 520 }, phone: { x: 112, y: 300, w: 230 } },
};

async function script(a: Act<S>) {
  await a.wait(900);

  // 1. On the phone: tap the key field and type the key the laptop shows
  a.mark("type");
  await a.click("keyfield");
  await a.set({ focus: true });
  await a.type("key", KEY, { interval: 75 });
  await a.wait(350);

  // 2. Connect: the laptop sees the receiver, directly
  a.mark("connect");
  await a.click("connect");
  await a.set({ focus: false, phase: "conn" });
  await a.wait(1100);

  // 3. The file streams device to device; both bars move together
  a.mark("xfer");
  await a.set({ phase: "xfer" });
  for (const pct of [14, 33, 55, 76, 94, 100]) {
    await a.set({ pct });
    await a.wait(430);
  }

  // 4. Sent and saved
  a.mark("done");
  await a.set({ phase: "done" });
  await a.wait(2600);

  // 5. Done on the phone: the field clears, the laptop waits again
  a.mark("reset");
  await a.click("done");
  await a.set({ phase: "wait", key: "" });
  await a.wait(700);
  await a.snap({ pct: 0 });
  await a.move({ at: "keyfield", x: 0.5, y: 0.5 });
  await a.wait(300);
}

export default function P2PDemo() {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme !== "light";
  return (
    <Stage<S>
      width={960}
      height={470}
      compact={{ below: 640, width: 358, height: 680 }}
      initial={initial}
      poster={poster}
      script={script}
      accent="#fb923c"
      theme={dark ? "dark" : "light"}
      cursor={{ at: { at: "keyfield", x: 0.5, y: 0.5 }, style: "touch" }}
      className="pd"
    >
      {(s, _rect, layout) => {
        const g = GEO[layout];
        const compact = layout === "compact";
        const moving = s.phase === "xfer" || s.phase === "done";
        return (
          <>
            <Window
              url="celeris.app/share/transfer"
              urlShape="pill"
              className="pd-window"
              style={{ left: g.win.x, top: g.win.y, width: g.win.w, height: g.win.h }}
              body={{ className: "pd-body", "data-crop": true }}
            >
              <div className="pd-page" data-compact={compact || undefined}>
                <div className="pd-title">Send files</div>
                <div className="pd-file">
                  <span className="pd-zip">
                    <span />
                  </span>
                  <span className="pd-file__name">Brand assets.zip</span>
                  <span className="pd-file__size">2.4 GB</span>
                </div>

                <div className="pd-label">Share this key</div>
                <div className="pd-key">
                  <span className="pd-key__group">{KEY}</span>
                </div>

                <div className="pd-status">
                  <States
                    value={s.phase}
                    align="start"
                    states={{
                      wait: (
                        <span className="pd-line">
                          <span className="pd-pulse" /> Waiting for the receiver
                        </span>
                      ),
                      conn: (
                        <span className="pd-line">
                          <ArrowLeftRight size={14} strokeWidth={2.25} className="pd-accent" /> Connected directly, peer to peer
                        </span>
                      ),
                      xfer: (
                        <span className="pd-progress">
                          <span className="pd-progress__row">
                            <span>Sending · 41 MB/s</span>
                            <span className="pd-strong">
                              <Count value={s.pct} duration={380} />%
                            </span>
                          </span>
                          <Meter className="pd-meter" value={s.pct / 100} />
                        </span>
                      ),
                      done: (
                        <Badge tone="success" icon={<Check size={12} strokeWidth={3} />}>
                          Sent. Nothing stored on a server
                        </Badge>
                      ),
                    }}
                  />
                </div>
              </div>
            </Window>

            <Phone width={g.phone.w} dark={dark} className="pd-phone" style={{ left: g.phone.x, top: g.phone.y }}>
              <div className="pd-app">
                <div className="pd-app__title">Receive</div>
                <div className="pd-app__sub">Enter the key from the sender</div>
                <Field
                  className="pd-field"
                  value={s.key}
                  placeholder="10-character key"
                  focused={s.focus}
                  box={{ "data-target": "keyfield" }}
                />
                <div className="pd-app__action">
                  <States
                    value={s.phase === "done" ? "done" : "connect"}
                    states={{
                      connect: (
                        <Button variant="primary" size="large" className="pd-wide" data-target="connect">
                          {s.phase === "wait" ? "Connect" : "Connected"}
                        </Button>
                      ),
                      done: (
                        <Button variant="secondary" size="large" className="pd-wide" data-target="done">
                          Done
                        </Button>
                      ),
                    }}
                  />
                </div>
                <Collapse open={moving} reveal="drop">
                  <div className="pd-card">
                    <div className="pd-card__row">
                      <span className="pd-zip" data-small>
                        <span />
                      </span>
                      <span className="pd-card__name">Brand assets.zip</span>
                      <States
                        value={s.phase === "done" ? "done" : "pct"}
                        align="end"
                        states={{
                          pct: (
                            <span className="pd-card__pct">
                              <Count value={s.pct} duration={380} />%
                            </span>
                          ),
                          done: <Check size={16} strokeWidth={2.75} className="pd-ok" />,
                        }}
                      />
                    </div>
                    <Meter className="pd-meter" value={s.pct / 100} />
                    <States
                      className="pd-card__foot"
                      value={s.phase === "done" ? "saved" : "recv"}
                      align="start"
                      states={{ recv: <span>Receiving directly</span>, saved: <span>Saved to Files</span> }}
                    />
                  </div>
                </Collapse>
              </div>
            </Phone>
          </>
        );
      }}
    </Stage>
  );
}
