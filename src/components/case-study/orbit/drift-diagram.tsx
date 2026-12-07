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
 *  and then a nudge back to the right path by me", AI in white, me in his orange, notes on what happened).
 *  Round 3 (Liam, 7 Dec 2026: the hooks read as going backwards; "a road of a lot of lines", the AI a thicker line that
 *  goes straight and then starts deviating, then "I just take over" and the orange line "merges into the plan again" in
 *  a smooth, seamless transition, forward). So: the plan is a road of long pencil lines. The AI's thick white line runs
 *  down the middle and three times eases off it, once for each real example. Where it's furthest off my orange line
 *  takes over, carries on forward and curves back into the middle of the road further on, and the white goes on from
 *  there. The answer state keeps its proof, the screen before the usability round's fix and after it.
 *  In the pencil of his look's sketchbook, drawn as the page scrolls; along the page when wide, down it on a phone. */
const PLAN = 300;
/** Half the road's width. */
const ROAD = 30;
/** On a phone the road runs down the left third and every drift goes left, so all the notes share the free right side. */
const F = frame(1200, 680, 480, 1.4, 150);

type Drift = { id: string; a0: number; peak: number; at: number };
/** Each drift: where the AI starts easing off the road (`a0`), how far off it gets (`peak`, across), when it draws. */
export const DRIFTS: readonly Drift[] = [
  { id: "bounce", a0: 45, peak: 245, at: 0.08 },
  { id: "facts", a0: 430, peak: 355, at: 0.36 },
  { id: "answer", a0: 810, peak: 245, at: 0.64 },
];
/** How long the AI takes to drift off, and how long my line takes to bring it back into the road. */
const OFF = 150, BACK = 190;
const START: Pt = [40, PLAN], END: Pt = [1160, PLAN];
const side = (x: Drift) => Math.sign(x.peak - PLAN);
/** Where I take over: while it is still heading off. */
const takeOf = (x: Drift): Pt => [x.a0 + OFF, x.peak];
/** Where my line is back in the middle of the road. */
const mergeOf = (x: Drift): Pt => [x.a0 + OFF + BACK, PLAN];
/** The way the AI is heading when I take over: on and out, so my line starts in that same direction. */
const heading = (x: Drift): Pt => { const l = Math.hypot(1, 0.42); return [1 / l, (side(x) * 0.42) / l]; };
/** Where the AI was heading had I not taken over: on out, the way it was going. */
const GHOST = 95;
const ghostOf = (x: Drift): Pt => { const [tx, ty] = takeOf(x), [hx, hy] = heading(x); return [tx + hx * GHOST, ty + hy * GHOST]; };
/** The AI's line: straight down the road, then easing off it. */
const out = (from: Pt, x: Drift): Seg => {
  const [tx, ty] = takeOf(x), [hx, hy] = heading(x), k = OFF * 0.3;
  return ["M", from, "L", [x.a0, PLAN], "C", [x.a0 + OFF * 0.4, PLAN], [tx - hx * k, ty - hy * k], takeOf(x)];
};
/** My line: from where it's furthest off, on in the way it was heading, then curving back into the road, level with it. */
const back = (x: Drift): Seg => {
  const [tx, ty] = takeOf(x), [hx, hy] = heading(x), k = BACK * 0.12, [mx] = mergeOf(x);
  return ["M", takeOf(x), "C", [tx + hx * k, ty + hy * k], [mx - BACK * 0.5, PLAN], mergeOf(x)];
};
const WINS = DRIFTS.map((x) => ({ out: [x.at, x.at + 0.13] as const, ghost: [x.at + 0.13, x.at + 0.16] as const, back: [x.at + 0.16, x.at + 0.25] as const }));
const LAST = [0.89, 0.95] as const;

/** Where each drift's notes sit: what happened beyond where it got to, the fix (mine) across the road from my line. */
function places(x: Drift): { note: [Pt, Anchor]; fix: [Pt, Anchor]; vNote: [Pt, Anchor]; vFix: [Pt, Anchor] } {
  const up = x.peak < PLAN;
  const [tx] = takeOf(x), [mx] = mergeOf(x), mid = (tx + mx) / 2;
  return {
    note: up ? [[ghostOf(x)[0], ghostOf(x)[1] - 14], "above"] : [[ghostOf(x)[0], ghostOf(x)[1] + 14], "below"],
    fix: up ? [[mid, PLAN + ROAD + 10], "below"] : [[mid, PLAN - ROAD - 10], "above"],
    // on a phone every drift goes left, so both sit on the right
    vNote: [[x.a0 - 10, PLAN + ROAD + 20], "right"],
    vFix: [[tx + 40, PLAN + ROAD + 20], "right"],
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

/** The road's lines, across it: its two edges firmer, the lines between them fainter (the middle is the AI's). */
const ROAD_LINES = [-ROAD, -20, -10, 10, 20, ROAD] as const;

function Diagram({ o, examples }: { o: Orient; examples: readonly ChallengeExample[] }) {
  const { w, h } = F.box[o];
  const drifts = o === "h" ? DRIFTS : DRIFTS.map((x) => ({ ...x, peak: PLAN - Math.abs(x.peak - PLAN) }));
  const seed = o === "h" ? 101 : 131;
  const line = (seg: Seg, s: number, weight = 1) => pencilSeg(F, o, seg, seed + s, weight);
  const road = (c: number, s: number, weight: number) => pencilLine([F.map(o, [10, PLAN + c]), F.map(o, [1190, PLAN + c])], seed + s, weight);
  return (
    <div className={`st-${o}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        {/* the plan: settled up front, so the road is there from the start */}
        <Shown cls="st-plan" show={0} passes={[...road(-ROAD, 1, 0.55), ...road(ROAD, 2, 0.55)]} />
        <Shown cls="st-lane" show={0} passes={ROAD_LINES.filter((c) => Math.abs(c) < ROAD).flatMap((c, i) => road(c, 3 + i, 0.4))} />
        {drifts.map((x, i) => (
          <g key={x.id} data-ex={x.id}>
            <Drawn cls="st-try" w={WINS[i].out} passes={line(out(i === 0 ? START : mergeOf(drifts[i - 1]), x), 10 + i * 10, 1.7)} />
            <Shown cls="st-ghost" show={WINS[i].ghost[0]} passes={line(["M", takeOf(x), "L", ghostOf(x)], 12 + i * 10, 1.1).slice(0, 1)} />
            <Drawn cls="st-mine" w={WINS[i].back} passes={line(back(x), 11 + i * 10, 1.7)} />
          </g>
        ))}
        <Drawn cls="st-try" w={LAST} passes={line(["M", mergeOf(DRIFTS[DRIFTS.length - 1]), "L", END], 50, 1.7)} />
        <Shown cls="st-node" show={0} passes={pencilCircle(F.map(o, START), 6, seed + 60)} />
        <Shown cls="st-node" show={LAST[1]} passes={pencilCircle(F.map(o, END), 7, seed + 61)} />
      </svg>
      <At f={F} o={o} p={[START[0], o === "h" ? PLAN + ROAD : PLAN - ROAD]} an={o === "h" ? "below-start" : "left"} show={0} cls="st-stage">The plan</At>
      {drifts.map((x, i) => {
        const e = examples.find((ex) => ex.id === x.id);
        if (!e) return null;
        const pl = places(x);
        const [np, na] = o === "h" ? pl.note : pl.vNote;
        const [fp, fa] = o === "h" ? pl.fix : pl.vFix;
        return (
          <span key={x.id} className="st-ex" data-ex={x.id}>
            <At f={F} o={o} p={np} an={na} show={WINS[i].out[1] - 0.03} cls="st-step st-drift">
              <span className="st-stage">Off plan</span>
              <span className="st-note ex-t">{e.title}</span>
              <span className="st-small ex-happened">{e.happened}</span>
            </At>
            <At f={F} o={o} p={fp} an={fa} show={WINS[i].back[1]} cls="st-step st-fixed">
              <span className="st-stage mine">Back on plan</span>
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
    <div ref={ref} className={`sketch drift ${orbitHand.variable}`} style={{ "--p": 1 } as CSSProperties} role="group" aria-label="The plan, the three times the AI drifted off it, and how I took over each time and brought it back on">
      <p className="st-key" aria-hidden="true"><span className="ai">AI</span><span className="me">Me</span></p>
      <Diagram o="h" examples={examples} />
      <Diagram o="v" examples={examples} />
      {examples.some((e) => e.id === "answer") && (
        <div className="st-proof ch-shot" data-f="" style={win(answer.back[1], answer.back[1])}>
          <Phone m={ORBIT_CHALLENGE_BEFORE[ANSWER]} tag="Before" />
          <Phone m={ORBIT_CHALLENGE_MEDIA[ANSWER]} tag="After" />
        </div>
      )}
    </div>
  );
}
