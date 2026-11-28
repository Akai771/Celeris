"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { Clock, Link2, Lock, Upload } from "lucide-react";
import {
  Badge,
  Button,
  Collapse,
  Count,
  Meter,
  Segmented,
  Stage,
  States,
  Window,
  type Act,
  type Layout,
  type Point,
} from "@/components/stageshow/kit";
import "./cloud-demo.css";

// Framing: the window keeps an even 40px gutter top and right and dissolves at
// its foot instead of bleeding right; a hard side cut reads as a mistake in the
// middle of a centered page. The desktop file holds the wider left column.
//
// Celeris Cloud in a browser. A zip sits on the desktop beside the window.
// It is dragged into the drop zone, which gives way to the file row; the
// expiry is set to 1h and Upload pressed. The bar fills while the file is
// encrypted and sent, then a link card opens with its countdown running.
// Copy confirms on itself, the clock ticks, and "New upload" clears the page:
// the cause of the loop's reset, which lands exactly where it began.

type Ghost = { on: boolean; dropped: boolean; off: Point; at: Point };
type Phase = "idle" | "up" | "done";
type S = { file: boolean; expiry: number; phase: Phase; pct: number; copied: boolean; left: number; ghost: Ghost };

const NO_GHOST: Ghost = { on: false, dropped: false, off: { x: 0, y: 0 }, at: { x: 0, y: 0 } };
const initial: S = { file: false, expiry: 0, phase: "idle", pct: 0, copied: false, left: 3599, ghost: NO_GHOST };
const poster: S = { ...initial, file: true, expiry: 2, phase: "done", pct: 100, copied: true, left: 3598 };

const FILE = "Brand assets.zip";
const EXPIRY = ["15m", "30m", "1h", "6h", "24h"];

type Geo = { win: { x: number; y: number; w: number; h: number }; desk: Point };
const GEO: Record<Layout, Geo> = {
  wide: { win: { x: 196, y: 40, w: 724, h: 540 }, desk: { x: 40, y: 160 } },
  compact: { win: { x: 16, y: 116, w: 400, h: 600 }, desk: { x: 16, y: 12 } },
};

const mmss = (s: number) => `${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

async function script(a: Act<S>) {
  await a.wait(700);

  // 1. Pick the zip up off the desktop
  a.mark("grab");
  const icon = a.rect("desk-icon");
  const file = a.rect("desk-file");
  const grab = { x: icon.x + icon.width / 2, y: icon.y + icon.height * 0.55 };
  await a.move(grab);
  await a.wait(220);
  const off = { x: grab.x - file.x, y: grab.y - file.y };

  // 2. Carry it over the drop zone, which lights up under it
  a.mark("drag");
  const zone = a.rect("drop");
  await a.drag(
    { x: zone.x + zone.width * 0.5, y: zone.y + zone.height * 0.5 },
    (at) => a.put({ ghost: { on: true, dropped: false, off, at } }),
    { duration: 1300, cursor: "preserve" },
  );

  // 3. Drop: the zone gives way to the file row
  a.mark("drop");
  await a.set((s) => ({ file: true, ghost: { ...s.ghost, dropped: true } }));
  await a.wait(700);

  // 4. Delete after 1h
  await a.click("exp-1h");
  await a.set({ expiry: 2 });
  await a.wait(450);

  // 5. Upload: encrypted in the browser, then sent
  a.mark("upload");
  await a.click({ at: "upload", x: 0.86, y: 0.5 });
  await a.set({ phase: "up", ghost: NO_GHOST });
  for (const pct of [18, 41, 63, 86, 100]) {
    await a.set({ pct });
    await a.wait(420);
  }

  // 6. The link is ready and its clock starts
  a.mark("done");
  await a.set({ phase: "done" });
  await a.wait(900);
  await a.click({ at: "copy", x: 0.9, y: 0.78 });
  await a.set({ copied: true });
  for (const left of [3598, 3597]) {
    await a.wait(1000);
    await a.set({ left });
  }
  await a.wait(1100);

  // 7. New upload clears the page: back to the opening frame
  a.mark("reset");
  await a.click("again");
  await a.set({ phase: "idle", file: false, expiry: 0, copied: false });
  await a.wait(700);
  await a.snap({ pct: 0, left: 3599 });
  await a.move({ at: "drop", x: 0.7, y: 0.5 });
  await a.wait(300);
}

export default function CloudDemo() {
  const { resolvedTheme } = useTheme();
  return (
    <Stage<S>
      width={960}
      height={470}
      compact={{ below: 640, width: 358, height: 680 }}
      initial={initial}
      poster={poster}
      script={script}
      accent="#fb923c"
      theme={resolvedTheme === "light" ? "light" : "dark"}
      cursor={{ at: { at: "drop", x: 0.7, y: 0.5 } }}
      className="cd"
    >
      {(s, _rect, layout) => {
        const g = GEO[layout];
        const lifted = s.ghost.on && !s.ghost.dropped;
        const compact = layout === "compact";
        return (
          <>
            <div className="cd-desk" data-target="desk-file" data-lifted={lifted || undefined} style={{ left: g.desk.x, top: g.desk.y }}>
              <span data-target="desk-icon">
                <ZipIcon />
              </span>
              <span className="cd-desk__name">{FILE}</span>
            </div>

            <Window
              url="celeris.app/cloud"
              urlShape="pill"
              className="cd-window"
              style={{ left: g.win.x, top: g.win.y, width: g.win.w, height: g.win.h }}
              body={{ className: "cd-body", "data-crop": true }}
            >
              <div className="cd-page" data-compact={compact || undefined}>
                <div className="cd-left">
                  <div className="cd-title">Cloud upload</div>
                  {!compact && <div className="cd-sub">Encrypted in your browser, deleted on a timer.</div>}
                  <div className="cd-drop" data-target="drop" data-drop data-has={s.file || undefined}>
                    <States
                      value={s.file ? "file" : "empty"}
                      states={{
                        empty: (
                          <span className="cd-drop__prompt">
                            <Upload size={20} strokeWidth={1.75} />
                            <span>Drop files here</span>
                          </span>
                        ),
                        file: (
                          <span className="cd-file">
                            <ZipIcon small />
                            <span className="cd-file__name">{FILE}</span>
                            <span className="cd-file__size">248 MB</span>
                          </span>
                        ),
                      }}
                    />
                  </div>
                </div>

                <div className="cd-right">
                  <div className="cd-label">
                    <Clock size={14} strokeWidth={2} /> Delete after
                  </div>
                  <Segmented className="cd-seg" items={EXPIRY} value={s.expiry} targets={EXPIRY.map((e) => `exp-${e}`)} cursor="pointer" />

                  <div className="cd-action">
                    <States
                      value={s.phase}
                      align="start"
                      states={{
                        idle: (
                          <Button variant="primary" size="large" icon={<Upload size={14} strokeWidth={2.25} />} data-target="upload" data-cursor="pointer">
                            Upload
                          </Button>
                        ),
                        up: (
                          <span className="cd-progress">
                            <span className="cd-progress__row">
                              <span className="cd-progress__label">
                                <Lock size={12} strokeWidth={2.25} /> Encrypting and uploading
                              </span>
                              <span className="cd-progress__pct">
                                <Count value={s.pct} duration={380} />%
                              </span>
                            </span>
                            <Meter className="cd-meter" value={s.pct / 100} />
                          </span>
                        ),
                        done: (
                          <Badge tone="success" dot>
                            Uploaded and encrypted
                          </Badge>
                        ),
                      }}
                    />
                  </div>

                  <Collapse open={s.phase === "done"} reveal="drop">
                    <div className="cd-link">
                      <div className="cd-link__url">
                        <Link2 size={14} strokeWidth={2} />
                        <span>celeris.app/d/x7Qp2Lm#kF9vR2</span>
                      </div>
                      <div className="cd-link__foot">
                        <span className="cd-timer">
                          Expires in <Count value={s.left} format={mmss} duration={500} />
                        </span>
                        <Button variant="secondary" data-target="copy" data-cursor="pointer">
                          {s.copied ? "Copied" : "Copy link"}
                        </Button>
                      </div>
                    </div>
                    <div className="cd-again">
                      <Button variant="ghost" data-target="again" data-cursor="pointer">
                        New upload
                      </Button>
                    </div>
                  </Collapse>
                </div>
              </div>
            </Window>

            <DragImage ghost={s.ghost}>
              <ZipIcon />
              <span className="cd-drag__name">{FILE}</span>
            </DragImage>
          </>
        );
      }}
    </Stage>
  );
}

/** A page with a folded corner and an accent ZIP band. */
function ZipIcon({ small }: { small?: boolean }) {
  return (
    <span className="cd-zip" data-small={small || undefined}>
      <span className="cd-zip__band">{small ? null : "ZIP"}</span>
    </span>
  );
}

/** The drag image follows the cursor and lights whatever [data-drop] it is over. */
function DragImage({ ghost, children }: { ghost: Ghost; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLElement | null>(null);
  const following = ghost.on && !ghost.dropped;
  const { x: ox, y: oy } = ghost.off;
  const { x, y } = ghost.at;
  useLayoutEffect(() => {
    const root = ref.current?.closest<HTMLElement>(".ss-stage");
    let next: HTMLElement | null = null;
    if (following && root) {
      const box = root.getBoundingClientRect();
      const scale = box.width / root.offsetWidth || 1;
      const hit = document.elementFromPoint(box.left + x * scale, box.top + y * scale)?.closest<HTMLElement>("[data-drop]") ?? null;
      if (hit && root.contains(hit)) next = hit;
    }
    if (next !== over.current) {
      over.current?.removeAttribute("data-over");
      next?.setAttribute("data-over", "");
      over.current = next;
    }
  }, [following, x, y]);
  useLayoutEffect(() => () => over.current?.removeAttribute("data-over"), []);
  return (
    <div ref={ref} className="cd-drag" data-show={following || undefined} data-dropped={ghost.dropped || undefined} style={{ transform: `translate(${x - ox}px, ${y - oy}px)` }} aria-hidden>
      <div className="cd-drag__inner" style={{ transformOrigin: `${ox}px ${oy}px` }}>
        {children}
      </div>
    </div>
  );
}
