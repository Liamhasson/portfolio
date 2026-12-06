"use client";
import { useEffect, useRef, useState } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { AV1_LEVEL, av1Type } from "@/content/case-studies/orbit-media";
import type { Media } from "@/lib/case-studies/types";
import { PhoneMock } from "./phone-mock";

/* A competitor's recording in Problem (spec 2026-12-06 §3): the loop runs on its own clock, fast between moments and
   slower on each; its lines sit under it, all readable at once, and while a moment plays its line lights, a thin ring
   marks the spot on the screen, and a small tag says how fast it runs. Scrolling never moves it (LazyVideo plays it while
   it's on screen and pauses it off). The timing comes from its cues file (scripts/capture/orbit-competitor-cuts.mjs).
   The recording is the phone's whole screen, so it fills the page's phone mockup as on a real phone (phone-mock.tsx).
   Reduced motion: the poster, every line, none lit. */

type Box = { x: number; y: number; w: number; h: number };
export type Cues = {
  duration: number;
  lines: { n: number; from: number; to: number; rings: (Box & { from: number; to: number })[] }[];
  ff: { from: number; to: number; speed: number }[];
};
type Active = { line: number | null; ring: Box | null; ff: number | null };

const inside = (t: number, s: { from: number; to: number }) => t >= s.from && t < s.to;

/** What shows at `t` seconds into the loop: the line playing, its ring, and the speed while it's sped up. */
export function activeAt(cues: Cues, t: number): Active {
  const l = cues.lines.find((x) => inside(t, x));
  const r = l?.rings.find((x) => inside(t, x));
  const f = cues.ff.find((x) => inside(t, x));
  return { line: l?.n ?? null, ring: r ? { x: r.x, y: r.y, w: r.w, h: r.h } : null, ff: f?.speed ?? null };
}

const NONE: Active = { line: null, ring: null, ff: null };
const same = (a: Active, b: Active) =>
  a.line === b.line && a.ff === b.ff && JSON.stringify(a.ring) === JSON.stringify(b.ring);
const pct = (v: number) => `${Math.round(v * 10000) / 100}%`;

export function ProblemClip({ media, cues, lines }: { media: Media; cues: Cues; lines: readonly string[] }) {
  const screenRef = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState<Active>(NONE);

  useEffect(() => {
    const v = screenRef.current?.querySelector("video");
    if (!v || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = NONE;
    const tick = () => {
      raf = 0;
      if (v.paused) return;
      const next = activeAt(cues, v.currentTime);
      if (!same(next, last)) { last = next; setOn(next); }
      raf = requestAnimationFrame(tick);
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    v.addEventListener("play", start);
    v.addEventListener("playing", start);
    v.addEventListener("pause", stop);
    return () => { stop(); v.removeEventListener("play", start); v.removeEventListener("playing", start); v.removeEventListener("pause", stop); };
  }, [cues]);

  const r = on.ring;
  return (
    <>
      <PhoneMock fit="full" screen={{ width: media.width, height: media.height }} screenRef={screenRef}>
        <LazyVideo src={media.src} webm={media.src.replace(/\.mp4$/, ".webm")} webmType={av1Type(AV1_LEVEL.loops)} poster={media.poster!} label={media.alt} />
        <span className="ring" aria-hidden="true" hidden={!r}
          style={r ? { left: pct(r.x), top: pct(r.y), width: pct(r.w), height: pct(r.h) } : undefined} />
        <span className="ff" aria-hidden="true" hidden={!on.ff}>{on.ff ? `▶▶ ${on.ff}×` : ""}</span>
      </PhoneMock>
      <ol className="moments">
        {lines.map((l, i) => <li key={l} data-on={on.line === i + 1 ? "yes" : undefined}>{l}</li>)}
      </ol>
    </>
  );
}
