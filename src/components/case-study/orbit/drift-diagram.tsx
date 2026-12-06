"use client";
import { useRef, type CSSProperties } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { ORBIT_CHALLENGE_BEFORE, ORBIT_CHALLENGE_MEDIA } from "@/content/case-studies/orbit-media";
import type { ChallengeExample } from "@/lib/case-studies/types";
import { useDrawProgress } from "./draw-on-scroll";
import { orbitHand } from "./fonts";
import { pencilCircle, pencilLine } from "./pencil";
import { PhoneMock } from "./phone-mock";
import { At, Drawn, Shown, frame, pencilSeg, win, type Anchor, type Orient, type Pt, type Seg } from "./sketch-kit";

/** Challenge 02 as a picture (Liam, 7 Dec 2026: "the AI having a plan, and every step of it, there is a deviation ...
 *  and then a nudge back to the right path by me", AI in white, me in his orange, notes on what happened). The plan is
 *  a faint straight line. The AI's line follows it most of the way, since it decides well where something is
 *  objectively right, and drifts three times: once for each real example. At each drift my orange nudge brings it back,
 *  with the fix. The answer state keeps its proof, the screen before the usability round's fix and after it.
 *  In the pencil of his look's sketchbook, drawn as the page scrolls; along the page when wide, down it on a phone. */
const PLAN = 300;
/** On a phone the plan runs down the left third and every drift goes left, so all the notes share the free right side. */
const F = frame(1200, 680, 480, 1.25, 150);

type Drift = { id: string; a0: number; peak: number; at: number };
/** Each example's drift: where it leaves the plan (`a0`), how far it goes (`peak`, across), and when it draws. */
export const DRIFTS: readonly Drift[] = [
  { id: "bounce", a0: 150, peak: 190, at: 0.08 },
  { id: "facts", a0: 500, peak: 410, at: 0.36 },
  { id: "answer", a0: 830, peak: 190, at: 0.64 },
];
const START: Pt = [40, PLAN], END: Pt = [1160, PLAN];
const peakOf = (x: Drift): Pt => [x.a0 + 95, x.peak];
const backOf = (x: Drift): Pt => [x.a0 + 190, PLAN];
/** The AI's line: along the plan, then out to the drift's peak, where it stops. */
const out = (from: Pt, x: Drift): Seg => ["M", from, "L", [x.a0, PLAN], "C", [x.a0 + 40, PLAN], [x.a0 + 55, x.peak], peakOf(x)];
/** My nudge: from the peak back onto the plan, with an open arrowhead. */
const nudge = (x: Drift): Seg => ["M", peakOf(x), "C", [x.a0 + 135, x.peak], [x.a0 + 150, PLAN], backOf(x)];
const WINS = DRIFTS.map((x) => ({ out: [x.at, x.at + 0.14] as const, nudge: [x.at + 0.15, x.at + 0.22] as const }));
const LAST = [0.86, 0.94] as const;

/** Where each drift's notes sit: its story by the peak, the fix (mine) by the nudge. */
function places(x: Drift): { note: [Pt, Anchor]; fix: [Pt, Anchor]; vNote: [Pt, Anchor]; vFix: [Pt, Anchor] } {
  const up = x.peak < PLAN;
  return {
    note: up ? [[x.a0 + 95, x.peak - 16], "above"] : [[x.a0 + 95, x.peak + 16], "below"],
    fix: up ? [[x.a0 + 160, PLAN + 20], "below"] : [[x.a0 + 160, PLAN - 20], "above"],
    // on a phone every drift goes left, so both sit on the right
    vNote: [[x.a0 + 20, PLAN + 30], "right"],
    vFix: [[x.a0 + 175, PLAN + 30], "right"],
  };
}

/** The answer state's proof: the screen before the fix and after it, each whole in the page's phone. */
const ANSWER = 0;
function Phone({ m, tag }: { m: (typeof ORBIT_CHALLENGE_MEDIA)[number]; tag: "Before" | "After" }) {
  return (
    <figure className={`ch-side ${tag.toLowerCase()}`}>
      <PhoneMock screen={{ width: m.width, height: m.height }}>
        <LazyVideo deferPoster src={m.src} poster={m.poster!} label={m.alt} />
      </PhoneMock>
      <figcaption><span className="tag">{tag}</span></figcaption>
    </figure>
  );
}

function Diagram({ o, examples }: { o: Orient; examples: readonly ChallengeExample[] }) {
  const { w, h } = F.box[o];
  const drifts = o === "h" ? DRIFTS : DRIFTS.map((x) => ({ ...x, peak: PLAN - Math.abs(x.peak - PLAN) }));
  const seed = o === "h" ? 101 : 131;
  const line = (seg: Seg, s: number, weight = 1) => pencilSeg(F, o, seg, seed + s, weight);
  const arrow = (x: Drift, s: number) => {
    const [a, c] = backOf(x);
    return [...line(["M", [a - 14, c - 9], "L", [a + 1, c]], s, 0.9), ...line(["M", [a - 14, c + 9], "L", [a + 1, c]], s + 1, 0.9)];
  };
  return (
    <div className={`st-${o}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        {/* the plan: settled up front, so it's there from the start, faint and straight */}
        <Shown cls="st-plan" show={0} passes={pencilLine([F.map(o, [10, PLAN]), F.map(o, [1190, PLAN])], seed, 0.7)} />
        {drifts.map((x, i) => (
          <g key={x.id} data-ex={x.id}>
            <Drawn cls="st-try" w={WINS[i].out} passes={line(out(i === 0 ? START : backOf(drifts[i - 1]), x), 10 + i * 10, 1)} />
            <Drawn cls="st-mine" w={WINS[i].nudge} passes={line(nudge(x), 11 + i * 10, 1.3)} />
            <Shown cls="st-node mine" show={WINS[i].nudge[1]} passes={arrow(x, 12 + i * 10)} />
          </g>
        ))}
        <Drawn cls="st-try" w={LAST} passes={line(["M", backOf(DRIFTS[DRIFTS.length - 1]), "L", END], 50, 1)} />
        <Shown cls="st-node" show={0} passes={pencilCircle(F.map(o, START), 6, seed + 60)} />
        <Shown cls="st-node" show={LAST[1]} passes={pencilCircle(F.map(o, END), 7, seed + 61)} />
      </svg>
      <At f={F} o={o} p={START} an={o === "h" ? "below" : "left"} show={0} cls="st-stage">The plan</At>
      {drifts.map((x, i) => {
        const e = examples.find((ex) => ex.id === x.id);
        if (!e) return null;
        const pl = places(x);
        const [np, na] = o === "h" ? pl.note : pl.vNote;
        const [fp, fa] = o === "h" ? pl.fix : pl.vFix;
        return (
          <span key={x.id} className="st-ex" data-ex={x.id}>
            <At f={F} o={o} p={np} an={na} show={WINS[i].out[1] - 0.03} cls="st-step st-drift">
              <span className="st-note ex-t">{e.title}</span>
              <span className="st-small ex-happened">{e.happened}</span>
            </At>
            <At f={F} o={o} p={fp} an={fa} show={WINS[i].nudge[1]} cls="st-step st-fixed">
              <span className="st-note mine ex-fix">{e.fix}</span>
            </At>
          </span>
        );
      })}
    </div>
  );
}

export function DriftDiagram({ examples }: { examples: readonly ChallengeExample[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useDrawProgress(ref);
  const answer = WINS[DRIFTS.findIndex((x) => x.id === "answer")];
  return (
    <div ref={ref} className={`sketch drift ${orbitHand.variable}`} style={{ "--p": 1 } as CSSProperties} role="group" aria-label="The plan, the three times the AI drifted from it, and how I brought it back each time">
      <Diagram o="h" examples={examples} />
      <Diagram o="v" examples={examples} />
      {examples.some((e) => e.id === "answer") && (
        <div className="st-proof ch-shot" data-f="" style={win(answer.nudge[1], answer.nudge[1])}>
          <Phone m={ORBIT_CHALLENGE_BEFORE[ANSWER]} tag="Before" />
          <Phone m={ORBIT_CHALLENGE_MEDIA[ANSWER]} tag="After" />
        </div>
      )}
    </div>
  );
}
