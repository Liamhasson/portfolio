"use client";
import type { CSSProperties, ReactNode } from "react";
import { win } from "./sketch-kit";

/** Challenge 02's redlines (Liam, 8 Dec 2026: "go with Redline but make it look like a pencil sketching over the design,
 *  not just a computer circling something ... the same approach we used in the character build"). Each drift's before is
 *  the AI's version, and over it my orange pencil marks what's wrong and sketches what it should be, drawn in the hand of
 *  his look's sketchbook: loose tapered strokes gone over two or three times, faint construction lines, hand hatching and
 *  graphite grain (the layers are drawn by scripts/capture/orbit-redline.py, over frames of the real app). Each mark is
 *  its own layer, so it draws in as the page scrolls: a loop is swept round from where the hand starts, a sketch is
 *  wiped on the way the hand moved, and the handwritten notes come last. */

/** One pencil layer: `round` sweeps it round `at` (in % of the picture) from `from` degrees (clockwise from 12 o'clock),
 *  any other way wipes it on in that direction across `span` (% of the picture, where the mark is). `w`: its window of
 *  the stop's scroll. */
export type Mark = {
  id: string; way: "round" | "down" | "right"; w: readonly [number, number];
  at?: readonly [number, number]; from?: number; span?: readonly [number, number];
};
/** A note in the hand, at `x`, `y` (% of the picture), its `side` on that point. */
export type Note = { text: string; x: number; y: number; side: "left" | "center" | "right"; show: number; cls?: string };
export type Redline = { id: string; marks: readonly Mark[]; notes: readonly Note[]; alt: string };

export const redlineLayer = (id: string, mark: string) => `/case-studies/orbit/challenges/redline/${id}-${mark}.webp`;

function markStyle(m: Mark): CSSProperties {
  const s: Record<string, string | number> = { ...(win(m.w[0], m.w[1]) as Record<string, number>) };
  if (m.way === "round") {
    s["--cx"] = `${m.at![0]}%`;
    s["--cy"] = `${m.at![1]}%`;
    s["--from"] = `${m.from ?? 0}deg`;
  } else {
    s["--dir"] = `to ${m.way === "down" ? "bottom" : "right"}`;
    s["--s0"] = m.span?.[0] ?? 0;
    s["--s1"] = m.span?.[1] ?? 100;
  }
  return s as CSSProperties;
}

/** The pencil over a picture of the AI's version: `children` is the picture (a frame of the app, or a note), sized by its
 *  container; the layers and notes sit on it at the same size. */
export function Marked({ r, children }: { r: Redline; children: ReactNode }) {
  return (
    <div className="rl" data-rl={r.id}>
      {children}
      {r.marks.map((m) => (
        // eslint-disable-next-line @next/next/no-img-element -- a transparent pencil layer at the picture's own size
        <img key={m.id} className={`rl-l ${m.way === "round" ? "round" : "wipe"}`} src={redlineLayer(r.id, m.id)} alt="" aria-hidden="true"
          loading="lazy" decoding="async" style={markStyle(m)} />
      ))}
      {r.notes.map((n) => (
        <span key={n.text} className={`rl-note ${n.side}${n.cls ? ` ${n.cls}` : ""}`} data-f="" aria-hidden="true"
          style={{ left: `${n.x}%`, top: `${n.y}%`, ...win(n.show, n.show) }}>{n.text}</span>
      ))}
    </div>
  );
}
