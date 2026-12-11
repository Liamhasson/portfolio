"use client";
import type { CSSProperties, ReactNode } from "react";
import { pencilLine, sample, type Pass, type XY } from "./pencil";

/* What the Challenges' pencil diagrams share (stall-diagram.tsx, drift-diagram.tsx): one geometry drawn two ways, along
   the page when wide (h) and down it on a phone (v); pencil lines that draw over a window of the scroll (--a to --b,
   orbit.css .sketch), marks that fade in when the drawing reaches them, and labels placed in % of the drawing. */
export type Pt = readonly [a: number, c: number];
export type Seg = readonly (string | Pt)[];
export type Orient = "h" | "v";
export type Anchor = "below" | "above" | "left" | "right" | "below-start";

export type Frame = { box: Record<Orient, { w: number; h: number }>; map: (o: Orient, p: Pt) => XY };

/** A frame: `a` runs along the drawing (its h width), `c` across; on a phone `a` is pressed by `along` and `c` moved
 *  by `shift` so the drawing sits in `vw` units. */
export function frame(w: number, h: number, vw: number, along: number, shift: number): Frame {
  return {
    box: { h: { w, h }, v: { w: vw, h: w * along } },
    map: (o, [a, c]) => (o === "h" ? [a, c] : [c - shift, a * along]),
  };
}

export const segD = (f: Frame, o: Orient, seg: Seg) => seg.map((s) => (typeof s === "string" ? s : f.map(o, s).join(" "))).join(" ");
export const pencilSeg = (f: Frame, o: Orient, seg: Seg, seed: number, weight = 1) => pencilLine(sample(segD(f, o, seg)), seed, weight);
export const fill = (ds: string[], w: number, op: number) => ds.map((dd) => ({ d: dd, w, o: op }));
export const win = (a: number, b: number) => ({ "--a": a, "--b": b }) as CSSProperties;

/** A pencil line that draws over its window (each later pass a little behind the first). */
export function Drawn({ passes, cls, w }: { passes: Pass[]; cls: string; w: readonly [number, number] }) {
  const span = w[1] - w[0];
  return (
    <>
      {passes.map((p, i) => (
        <path key={i} className={cls} data-d="" pathLength={1} d={p.d} strokeWidth={p.w} strokeOpacity={p.o}
          style={win(w[0] + p.lag * span, w[1] + p.lag * span)} />
      ))}
    </>
  );
}

/** Passes that fade in when the drawing reaches `show` (dots, crosses, guides, hatching). */
export function Shown({ passes, cls, show }: { passes: readonly Pick<Pass, "d" | "w" | "o">[]; cls: string; show: number }) {
  return <g className={cls} data-f="" style={win(show, show)}>{passes.map((p, i) => <path key={i} d={p.d} strokeWidth={p.w} strokeOpacity={p.o} />)}</g>;
}

/** A label at a point of the drawing, shown when the drawing reaches `show`. */
export function At({ f, o, p, an, show, cls, children }: { f: Frame; o: Orient; p: Pt; an: Anchor; show: number; cls: string; children: ReactNode }) {
  const { w, h } = f.box[o];
  const [x, y] = f.map(o, p);
  return <span className={`st-l ${cls} an-${an}`} data-f="" style={{ left: `${(x / w) * 100}%`, top: `${(y / h) * 100}%`, ...win(show, show) }}>{children}</span>;
}
