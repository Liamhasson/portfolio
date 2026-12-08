"use client";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { ORBIT_CHALLENGE_MEDIA, ORBIT_DRIFT_BOUNCE } from "@/content/case-studies/orbit-media";
import type { ChallengeExample, Media } from "@/lib/case-studies/types";
import { useDrawProgress } from "./draw-on-scroll";
import { orbitHand } from "./fonts";
import { pencilCircle, pencilLine, sample, type XY } from "./pencil";
import { PhoneMock } from "./phone-mock";
import { Marked, type Redline } from "./redline";
import { Drawn, Shown, win } from "./sketch-kit";

/** Challenge 02 as a road down the page (round 7, Liam, 8 Dec 2026: "a vertical section that goes down, so we can have
 *  more size to the mockups to show each off-plan turn that the AI took and how I put it back on track"). The plan is a
 *  road of long pencil lines down the left; the AI's thick white line runs down its middle. At each of the three real
 *  examples it eases off the road beside what went wrong, and where it's furthest off my orange line takes over and
 *  curves it back into the road beside the fix. Between the two sits the proof, big: the moment before and after.
 *  Each stop draws as it scrolls past (its own --p), in the pencil of his look's sketchbook. */

/** The three drifts, in order, each with its proof. */
export const DRIFTS = [
  { id: "bounce", proof: "bounce" },
  { id: "facts", proof: "facts" },
  { id: "answer", proof: "answer" },
] as const;

/** When each part of a stop draws, as a share of its scroll (--p). */
export const STOP_WINS = { out: [0.02, 0.36], ghost: 0.38, back: [0.42, 0.74], on: [0.76, 0.96] } as const;

/** The facts drift's proof: the earlier claim and the checked one, from the Researcher's fact check of 26 Nov 2026
 *  (products/orbit/work/researcher/competitors-2026-11-26.md, "Two earlier claims were wrong"). */
export const FACTS_PROOF = {
  before: { label: "Earlier claim", claim: "Knowunity doesn't know your test date.", lines: ["Knowunity doesn't know", "your test date."] },
  after: {
    label: "Checked on 26 Nov",
    claim: "It does. Its study plan asks for an exam date.",
    source: { label: "Source: Knowunity help centre", href: "https://knowunity.co.uk/help/ai-and-study-tools/study-plans-and-the-timetable" },
  },
} as const;
export const SLOWED_NOTE = "Slowed down to show the spheres.";

/** Each drift's before, marked up in my pencil (redline.tsx). The bounce is the 17 Nov dive (drift-glued at 3.7 s, his
 *  spheres landed in the same ring), the answer is before the usability round (before-1 at 2.0 s, the answer outlined and
 *  no Next); the facts are the earlier claim. */
export const REDLINES = {
  bounce: {
    id: "bounce",
    alt: "Before: Orbit has landed under the class board with his spheres in the same ring as before the dive. Over it, an orange pencil loop circles the glued ring and sketches his spheres trailing behind him, with squash lines where they land.",
    marks: [
      { id: "loop", way: "round", at: [49.5, 70.3], from: -45, w: [0.38, 0.5] },
      { id: "trail", way: "down", span: [55, 66], w: [0.5, 0.62] },
      { id: "land", way: "down", span: [63, 81], w: [0.62, 0.7] },
    ],
    notes: [{ text: "Let them trail, then bounce", x: 50, y: 83, side: "center", show: 0.68 }],
  },
  answer: {
    id: "answer",
    alt: "Before: the right answer is outlined for a moment and there's no Next button. Over it, an orange pencil loop circles the answer and sketches a Next button beside it.",
    marks: [
      { id: "loop", way: "round", at: [50, 96.1], from: -31, w: [0.38, 0.5] },
      { id: "next", way: "right", span: [56, 99], w: [0.5, 0.64] },
    ],
    notes: [
      { text: "Green, then wait", x: 67, y: 88.6, side: "left", show: 0.66 },
      { text: "Next", x: 85, y: 96.1, side: "center", show: 0.64, cls: "rl-btn" },
    ],
  },
  facts: {
    id: "facts",
    alt: "",
    marks: [
      { id: "strike", way: "right", span: [4, 87], w: [0.38, 0.5] },
      { id: "loop", way: "round", at: [52.6, 30.2], from: -24, w: [0.5, 0.62] },
    ],
    notes: [{ text: "Source?", x: 92, y: 80, side: "left", show: 0.66 }],
  },
} as const satisfies Record<string, Redline>;
/** The frames the bounce and answer redlines draw over. */
export const REDLINE_FRAMES = {
  bounce: "/case-studies/orbit/challenges/redline/bounce.jpg",
  answer: "/case-studies/orbit/challenges/redline/answer.jpg",
} as const;

/** The road in one stop, in px of its column (w wide, h tall): `cx` its middle, the AI's way off it to the right. */
function geometry(w: number, h: number) {
  const cx = w * 0.26, half = Math.max(5, w * 0.12), peak = w * 0.84;
  const off = h * 0.07, take = h * 0.42, merge = h * 0.84;
  // where it's heading when I take over: down and out, so my line starts the same way
  const hx = 0.5, hy = 1, l = Math.hypot(hx, hy);
  const dir: XY = [hx / l, hy / l];
  const T: XY = [peak, take];
  const g = Math.min(w * 0.16, 46);
  return {
    cx, half, T,
    out: `M ${cx} 0 L ${cx} ${off} C ${cx} ${off + (take - off) * 0.45} ${peak - dir[0] * (take - off) * 0.3} ${take - dir[1] * (take - off) * 0.3} ${peak} ${take}`,
    ghost: `M ${peak} ${take} L ${peak + dir[0] * g} ${take + dir[1] * g}`,
    back: `M ${peak} ${take} C ${peak + dir[0] * (merge - take) * 0.12} ${take + dir[1] * (merge - take) * 0.12} ${cx} ${merge - (merge - take) * 0.5} ${cx} ${merge}`,
    on: `M ${cx} ${merge} L ${cx} ${h}`,
  };
}

/** An element's size in px, kept current, so a pencil drawing in it is drawn at its own size and never stretched
 *  (stretching would bend the strokes and break their draw-on-scroll). `init` until it's measured. */
function useSize(ref: RefObject<HTMLElement | null>, init: { w: number; h: number }) {
  const [box, setBox] = useState(init);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const w = Math.round(el.clientWidth), h = Math.round(el.clientHeight);
      if (w && h) setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return box;
}

/** One stop's road, at the stop's own size. */
function Road({ seed, first, last }: { seed: number; first: boolean; last: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(ref, { w: 160, h: 1000 });
  const G = geometry(w, h);
  const line = (d: string, s: number, weight = 1) => pencilLine(sample(d), seed + s, weight);
  const edge = (c: number, s: number, weight: number) => pencilLine([[G.cx + c, first ? 14 : -6], [G.cx + c, last ? h - 10 : h + 6]], seed + s, weight);
  const k = Math.max(0.55, Math.min(1, w / 160));
  return (
    <div ref={ref} className="dr-road" aria-hidden="true">
      <svg viewBox={`0 0 ${w} ${h}`} focusable="false">
        <Shown cls="st-plan" show={0} passes={[...edge(-G.half, 1, 0.55 * k), ...edge(G.half, 2, 0.55 * k)]} />
        <Shown cls="st-lane" show={0} passes={[...edge(-G.half / 2, 3, 0.4 * k), ...edge(G.half / 2, 4, 0.4 * k)]} />
        <Drawn cls="st-try" w={STOP_WINS.out} passes={line(G.out, 10, 1.7 * k)} />
        <Shown cls="st-ghost" show={STOP_WINS.ghost} passes={line(G.ghost, 12, 1.1 * k).slice(0, 1)} />
        <Drawn cls="st-mine" w={STOP_WINS.back} passes={line(G.back, 11, 1.7 * k)} />
        <Drawn cls="st-try" w={STOP_WINS.on} passes={line(G.on, 13, 1.7 * k)} />
        {first && <Shown cls="st-node" show={0} passes={pencilCircle([G.cx, 8], 6 * k, seed + 60)} />}
        {last && <Shown cls="st-node" show={STOP_WINS.on[1]} passes={pencilCircle([G.cx, h - 8], 7 * k, seed + 61)} />}
      </svg>
    </div>
  );
}

/** The AI's version as a still of the app, marked up in my pencil. */
function MarkedPhone({ r }: { r: Redline & { id: keyof typeof REDLINE_FRAMES } }) {
  return (
    <figure className="ch-side before">
      <PhoneMock screen={{ width: 780, height: 1688 }}>
        <Marked r={r}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a frame of the app at the screen's own size */}
          <img className="rl-pic" src={REDLINE_FRAMES[r.id]} alt={r.alt} width={780} height={1688} loading="lazy" decoding="async" />
        </Marked>
      </PhoneMock>
      <figcaption><span className="tag">Before</span></figcaption>
    </figure>
  );
}

function Phone({ m, tag }: { m: Media; tag: "Before" | "After" }) {
  return (
    <figure className={`ch-side ${tag.toLowerCase()}`}>
      <PhoneMock screen={{ width: m.width, height: m.height }}>
        <LazyVideo deferPoster src={m.src} poster={m.poster!} label={m.alt} />
      </PhoneMock>
      <figcaption><span className="tag">{tag}</span></figcaption>
    </figure>
  );
}

/** The facts drift's proof: two notes, the earlier claim struck through in his orange, the checked one with its source. */
function Facts() {
  const { before, after } = FACTS_PROOF;
  return (
    <>
      <figure className="ch-side before">
        <div className="dr-doc">
          <Marked r={REDLINES.facts}>
            <span className="label dr-doc-label">{before.label}</span>
            <p className="dr-claim">
              <s className="dr-struck">{before.lines[0]}<br />{before.lines[1]}</s>
            </p>
          </Marked>
        </div>
        <figcaption><span className="tag">Before</span></figcaption>
      </figure>
      <figure className="ch-side after">
        <div className="dr-doc">
          <div className="dr-in">
            <span className="label dr-doc-label">{after.label}</span>
            <p className="dr-claim">{after.claim}</p>
            <a className="src dr-src" href={after.source.href} target="_blank" rel="noopener noreferrer">{after.source.label}</a>
          </div>
        </div>
        <figcaption><span className="tag">After</span></figcaption>
      </figure>
    </>
  );
}

function Proof({ id }: { id: (typeof DRIFTS)[number]["proof"] }) {
  if (id === "facts") return <div className="dr-pair docs"><Facts /></div>;
  if (id === "bounce") {
    return (
      <div className="dr-pair">
        <MarkedPhone r={REDLINES.bounce} />
        <figure className="ch-side after">
          <PhoneMock screen={{ width: ORBIT_DRIFT_BOUNCE.after.width, height: ORBIT_DRIFT_BOUNCE.after.height }}>
            <LazyVideo deferPoster src={ORBIT_DRIFT_BOUNCE.after.src} poster={ORBIT_DRIFT_BOUNCE.after.poster!} label={ORBIT_DRIFT_BOUNCE.after.alt} />
          </PhoneMock>
          <figcaption><span className="tag">After</span><span className="dr-aside label">{SLOWED_NOTE}</span></figcaption>
        </figure>
      </div>
    );
  }
  return (
    <div className="dr-pair">
      <MarkedPhone r={REDLINES.answer} />
      <Phone m={ORBIT_CHALLENGE_MEDIA[0]} tag="After" />
    </div>
  );
}

function Stop({ e, i, n }: { e: ChallengeExample; i: number; n: number }) {
  const ref = useRef<HTMLElement>(null);
  useDrawProgress(ref);
  const d = DRIFTS.find((x) => x.id === e.id) ?? DRIFTS[i];
  return (
    <section ref={ref} className="dr-stop st-ex" data-ex={e.id} style={{ "--p": 1 } as CSSProperties}>
      <Road seed={301 + i * 40} first={i === 0} last={i === n - 1} />
      <div className="dr-body">
        <div className="st-step st-drift dr-off">
          <span className="st-stage">Off plan</span>
          <span className="st-note ex-t">{e.title}</span>
          <span className="st-small ex-happened">{e.happened}</span>
        </div>
        <Proof id={d.proof} />
        <div className="st-step st-fixed dr-fix" data-f="" style={win(STOP_WINS.back[1] - 0.04, STOP_WINS.back[1] - 0.04)}>
          <span className="st-stage mine">Back on plan</span>
          <span className="st-note mine ex-fix">{e.fix}</span>
        </div>
      </div>
    </section>
  );
}

export function DriftDiagram({ examples }: { examples: readonly ChallengeExample[] }) {
  return (
    <div className={`sketch drift road ${orbitHand.variable}`} style={{ "--p": 1 } as CSSProperties} role="group" aria-label="The plan, the three times the AI drifted off it, and how I took over each time and brought it back on">
      <p className="st-key" aria-hidden="true"><span className="ai">AI</span><span className="me">Me</span></p>
      <p className="st-stage dr-start">The plan</p>
      {examples.map((e, i) => <Stop key={e.id} e={e} i={i} n={examples.length} />)}
    </div>
  );
}
