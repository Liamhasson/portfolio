"use client";

/**
 * Who I am and how I work, in a few lines, in front of the finished ball, its light turned down for them (Liam, 2026-12-30:
 * "it's like a mini history of the person and his workflow"). When: story-timeline.ts SAY.
 */
import Link from "next/link";
import { forwardRef, useImperativeHandle, useRef } from "react";
import { SAY } from "@/three/sand/story-timeline";
import "./manifesto.css";

/** What I am like to work with, in three large lines on the middle of the ball (what I do is under the name: hero-copy.tsx); who I do it with, small, over them; what else I
 *  bring, small, under them (Liam, 2026-12-30: "balance the text ... easier to scan and actually read"). The word that carries
 *  each large line stands in the loader's frame and opens the project that proves it; the one underlined link opens my story, About. */
export interface Door { t: string; href: string; project: string }
/** A run of small words: quiet, bright (`hi`), or a link (`href`; `label`: what a screen reader says). */
export type Part = string | { hi: string } | { t: string; href: string; label: string };
export const BIG: readonly { before: string; key: Door; after?: string; from: "corner" | "middle" | "below" }[] = [
  { before: "If I can", key: { t: "imagine", href: "/orbit", project: "Orbit" }, after: "it,", from: "corner" },
  { before: "I can", key: { t: "build", href: "/eventread", project: "Eventread" }, after: "it,", from: "middle" },
  { before: "from research to", key: { t: "launch.", href: "/nordic-logic", project: "Nordic Logic" }, from: "below" },
];
export const OVER: readonly Part[] = ["I work side by side with", { hi: "founders and their teams." }];
export const UNDER: readonly Part[] = ["I also led", { t: "two rock bands", href: "/about", label: "two rock bands: more about me" }, "for eight years, so I know when people feel something, and when they don’t."];
/** (two tones, as the case studies' texts: in the large lines only the framed words are bright, in the small ones the words that say it, the rest at their 66%; Liam, 2026-12-30) */
/** The order they come in: the large lines first, then the one over them, then the one under. */
const LINES = 5, AT = { over: 3, under: 4 } as const;
/** How far a frame is still closed on each side (top, right, bottom, left; shares), `p` of the way open: drawn from its corner
 *  as in a design tool, put together from the middle, or rising. */
export function sides(from: "corner" | "middle" | "below", p: number): [number, number, number, number] {
  const c = 1 - p; return from === "corner" ? [0, c, c, 0] : from === "middle" ? [0, c / 2, 0, c / 2] : [c, 0, 0, 0];
}
/** How much of the sand's light goes while they are read. */
export const DIM = 0.9;

const smooth = (x: number) => { const t = Math.min(Math.max(x, 0), 1); return t * t * (3 - 2 * t); };
const over = (s: number, [a, b]: readonly [number, number]) => smooth((s - a) / (b - a));
/** How far word `i` of `n` in the `j`-th line to come is in at `s` (screens scrolled), its line's frame, and how far they have all left. */
const span = (j: number) => { const [a, b] = SAY.words, step = (b - a) / LINES; return [a + step * j, a + step * (j + 1)] as const; };
export function wordIn(s: number, j: number, i: number, n: number): number {
  const [a, b] = span(j), each = (b - a) * 0.6, at = a + (i / Math.max(n - 1, 1)) * (b - a - each);
  return over(s, [at, at + each]);
}
export const frameIn = (s: number, j: number) => { const [a, b] = span(j); return over(s, [a + (b - a) * 0.5, b + (b - a) * 0.6]); };
export const wordsOut = (s: number) => over(s, SAY.leave);
/** How far the light is down for them: before the first is in, and back up before the camera tilts. */
export const dimAt = (s: number) => over(s, SAY.dim) * (1 - over(s, SAY.back));

export interface ManifestoHandle {
  /** `s`: screens scrolled. `still`: reduced motion, all of it at once. */
  update(s: number, still?: boolean): void;
}

const Words = ({ t }: { t: string }) => t.split(" ").map((w, i) => <span key={i}>{i > 0 && " "}<i>{w}</i></span>);
const Small = ({ parts }: { parts: readonly Part[] }) => parts.map((p, i) => <span key={i}>{i > 0 && " "}{typeof p === "string" ? <Words t={p} />
  : "hi" in p ? <span className="mf-hi"><Words t={p.hi} /></span> : <Link href={p.href} aria-label={p.label}><Words t={p.t} /></Link>}</span>);

export const Manifesto = forwardRef<ManifestoHandle>(function Manifesto(_, ref) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    update(s, still) {
      const el = root.current; if (!el) return;
      const inside = still ? s > 0 : s > SAY.words[0] && s < SAY.leave[1], to = inside ? "visible" : "hidden";
      if (el.style.visibility !== to) el.style.visibility = to;
      if (!inside) return;
      const out = still ? 0 : wordsOut(s);
      el.querySelectorAll<HTMLElement>("[data-line]").forEach((line) => {
        const j = Number(line.dataset.line), words = line.querySelectorAll<HTMLElement>("i"), frame = line.querySelector<HTMLElement>("[data-from]");
        words.forEach((word, i) => { const a = still ? 1 : wordIn(s, j, i, words.length); word.style.opacity = String(a * (1 - out)); word.style.transform = a < 1 || out > 0 ? `translate3d(0,${((1 - a) * 0.4 - out * 0.9).toFixed(3)}em,0)` : ""; });
        if (!frame) return;
        const p = still ? 1 : frameIn(s, j); frame.style.opacity = p > 0 ? "1" : "0";
        frame.style.inset = sides(frame.dataset.from as "corner", p).map((x) => `${(x * 100).toFixed(2)}%`).join(" ");
      });
    },
  }), []);
  return (
    <div ref={root} className="manifesto">
      <p data-testid="manifesto">
        <span className="mf-over" data-line={AT.over}><Small parts={OVER} /></span>{" "}
        <span className="mf-big">
          {BIG.map(({ before, key, after, from }, j) => (
            <span key={j} data-line={j}>
              <Words t={before} />{" "}
              <i><Link href={key.href} aria-label={`${key.t.replace(/\.$/, "")}: ${key.project}, the case study`}>{key.t}<b data-from={from} aria-hidden><b /><b /><b /><b /><em>{key.project}</em></b></Link></i>
              {after && <>{" "}<Words t={after} /></>}{" "}
            </span>
          ))}
        </span>
        <span className="mf-under" data-line={AT.under}><Small parts={UNDER} /></span>
      </p>
    </div>
  );
});
