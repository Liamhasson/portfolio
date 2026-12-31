"use client";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { ORBIT_CHALLENGE_MEDIA, ORBIT_DRIFT_BOUNCE } from "@/content/case-studies/orbit-media";
import type { ChallengeExample, Media } from "@/lib/case-studies/types";
import { useDrawProgress } from "./draw-on-scroll";
import { orbitHand } from "./fonts";
import { pencilLine, sample, type XY } from "./pencil";
import { PhoneMock } from "./phone-mock";
import { CommentCard, Marked, type Redline } from "./redline";
import { Drawn, Shown } from "./sketch-kit";

/** Challenge 02 as a task flow (round 9, Liam, 8 Dec 2026: "show it like a task flow instead, line connecting squares,
 *  with the AI going sideways while we go downwards. Mark very clearly that the AI steps are corrected and what was wrong
 *  with them, and then draw the line to lead to the corrected version of each, as we go forward step by step"). The
 *  plan goes down the page as steps. At each of the three real drifts the AI's step goes off to the side, marked
 *  Corrected with what was wrong, its screen under my pencil and my comment on it (redline.tsx); from it my orange line
 *  leads back to the corrected step, and the flow goes on down to the next. The lines are drawn in the pencil of his
 *  look's sketchbook, measured from where the steps sit, and draw with the scroll. */

/** The three drifts, in order, each with the plan's step it left. */
export const DRIFTS = [
  { id: "bounce", step: "His dive into the class board" },
  { id: "facts", step: "Compare the competitors" },
  { id: "answer", step: "Answer a class question" },
] as const;
type DriftId = (typeof DRIFTS)[number]["id"];

/** When each line draws, as a share of its stop's scroll (--p); the pencil on the AI's screen draws between them. */
export const FLOW_WINS = { into: [0, 0.06], ai: [0.04, 0.26], back: [0.6, 0.74], on: [0.8, 0.98] } as const;
export const CORRECTED = "Corrected";

/** The facts drift's proof: the earlier claim and the checked one, from the Researcher's fact check of 26 Nov 2026
 *  (products/orbit/work/researcher/competitors-2026-11-26.md, "Two earlier claims were wrong"). */
export const FACTS_PROOF = {
  before: { label: "Earlier claim", claim: "Knowunity doesn’t know your test date.", lines: ["Knowunity doesn’t know", "your test date."] },
  after: {
    label: "Checked on 26 Nov",
    claim: "It does. Its study plan asks for an exam date.",
    source: { label: "Source: Knowunity help centre", href: "https://knowunity.co.uk/help/ai-and-study-tools/study-plans-and-the-timetable" },
  },
} as const;
export const SLOWED_NOTE = "Slowed down to show the spheres.";

/** Each drift's AI step, marked up in my pencil with my comment on it (redline.tsx). The bounce is the 17 Nov dive
 *  (drift-glued at 3.7 s, his spheres landed in the same ring), the answer is before the usability round (before-1 at
 *  2.0 s, the answer outlined and no Next); the facts are the earlier claim. */
export const REDLINES = {
  bounce: {
    id: "bounce",
    alt: "The AI’s step: Orbit has landed under the class board with his spheres in the same ring as before the dive. Over it, an orange pencil loop circles the glued ring and sketches his spheres trailing behind him, with squash lines where they land.",
    marks: [
      { id: "loop", way: "round", at: [49.5, 70.3], from: -45, w: [0.38, 0.5] },
      { id: "trail", way: "down", span: [55, 66], w: [0.5, 0.62] },
      { id: "land", way: "down", span: [63, 81], w: [0.62, 0.7] },
    ],
    notes: [],
    comment: { text: "Let them trail, then bounce.", pin: [76, 64], card: 50, show: 0.5 },
  },
  answer: {
    id: "answer",
    alt: "The AI’s step: the right answer is outlined for a moment and there’s no Next button. Over it, an orange pencil loop circles the answer and sketches a Next button beside it.",
    marks: [
      { id: "loop", way: "round", at: [50, 96.1], from: -31, w: [0.38, 0.5] },
      { id: "next", way: "right", span: [56, 99], w: [0.5, 0.64] },
    ],
    notes: [{ text: "Next", x: 85, y: 96.1, side: "center", show: 0.64, cls: "rl-btn" }],
    comment: { text: "Turn it green, then wait.", pin: [70, 92], card: 72, show: 0.5 },
  },
  facts: {
    id: "facts",
    alt: "",
    marks: [
      { id: "strike", way: "right", span: [4, 87], w: [0.38, 0.5] },
      { id: "loop", way: "round", at: [52.6, 30.2], from: -24, w: [0.5, 0.62] },
    ],
    notes: [],
    comment: { text: "Where’s the source for this?", pin: [67, 22], card: 44, show: 0.5 },
  },
} as const satisfies Record<DriftId, Redline>;
/** The frames the bounce and answer redlines draw over. */
export const REDLINE_FRAMES = {
  bounce: "/case-studies/orbit/challenges/redline/bounce.jpg",
  answer: "/case-studies/orbit/challenges/redline/answer.jpg",
} as const;

type Box = { l: number; t: number; r: number; b: number; cx: number; cy: number };
export type FlowLayout = { w: number; h: number; plan: Box; ai: Box; fix: Box };

/** Where a stop's three steps sit, in px of the stop, kept current. */
function useLayout(stop: RefObject<HTMLElement | null>, parts: readonly RefObject<HTMLElement | null>[]) {
  const [lay, setLay] = useState<FlowLayout | null>(null);
  useEffect(() => {
    const el = stop.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const o = el.getBoundingClientRect();
      const box = (n: HTMLElement | null): Box => {
        const r = n!.getBoundingClientRect();
        const l = r.left - o.left, t = r.top - o.top;
        return { l, t, r: l + r.width, b: t + r.height, cx: l + r.width / 2, cy: t + r.height / 2 };
      };
      const [plan, ai, fix] = parts.map((p) => box(p.current));
      setLay({ w: Math.round(o.width), h: Math.round(o.height), plan, ai, fix });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    parts.forEach((p) => p.current && ro.observe(p.current));
    return () => ro.disconnect();
  }, [stop, parts]);
  return lay;
}

/** A flow line through `pts` with round corners, as path data (M, L and C only, for the pencil). */
export function elbow(pts: readonly XY[], r = 18): string {
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, c, n] = [pts[i - 1], pts[i], pts[i + 1]];
    const a = Math.min(r, Math.hypot(c[0] - p[0], c[1] - p[1]) / 2), b = Math.min(r, Math.hypot(n[0] - c[0], n[1] - c[1]) / 2);
    const toward = (q: XY, k: number): XY => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1; return [c[0] + ((q[0] - c[0]) / l) * k, c[1] + ((q[1] - c[1]) / l) * k]; };
    const s = toward(p, a), e = toward(n, b);
    d += ` L ${s[0]} ${s[1]} C ${c[0]} ${c[1]} ${c[0]} ${c[1]} ${e[0]} ${e[1]}`;
  }
  const z = pts[pts.length - 1];
  return `${d} L ${z[0]} ${z[1]}`;
}

/** The flow's lines for one stop, as corner points: into its plan step, the plan's way straight down (faint), the AI
 *  going sideways to its step, my line from it back to the corrected step, and on down to the next. Wide, the AI's step
 *  sits to the right of the plan; on a phone it sits indented under it. */
export function flowLines({ h, plan, ai, fix }: FlowLayout, first: boolean, last: boolean) {
  const wide = ai.l > plan.r + 10;
  const x = wide ? plan.cx : Math.min(plan.cx, ai.l - 14);
  const aiX = Math.max(ai.cx, plan.r + 28);
  let back: XY[];
  if (wide) {
    const y = Math.min(fix.t + Math.min(140, (fix.b - fix.t) * 0.22), ai.b - 40);
    back = y > fix.t + 20 ? [[ai.l, y], [fix.r, y]] : [[ai.cx, ai.b], [ai.cx, fix.t - 36], [fix.cx, fix.t - 36], [fix.cx, fix.t]];
  } else {
    const bx = Math.min(ai.cx, fix.r - 24);
    back = [[bx, ai.b], [bx, fix.t]];
  }
  const aiLine: XY[] = [[plan.r, plan.cy], [aiX, plan.cy], [aiX, ai.t]];
  const end = (p: readonly XY[]) => {
    const [a, b] = [p[p.length - 2], p[p.length - 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { at: b, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as XY };
  };
  return {
    into: first ? undefined : ([[plan.cx, 0], [plan.cx, plan.t]] as XY[]),
    plan: [[x, plan.b], [x, fix.t]] as XY[],
    ai: aiLine,
    back,
    on: last ? undefined : ([[fix.cx, fix.b], [fix.cx, h]] as XY[]),
    heads: [end(aiLine), end(back)],
  };
}

/** An open arrowhead at `at`, pointing along `dir`. */
const head = (at: XY, dir: XY, k = 11): XY[][] => {
  const [dx, dy] = dir, [nx, ny] = [-dy, dx];
  return [[[at[0] - dx * k + nx * k * 0.6, at[1] - dy * k + ny * k * 0.6], at], [[at[0] - dx * k - nx * k * 0.6, at[1] - dy * k - ny * k * 0.6], at]];
};

function Lines({ lay, seed, first, last }: { lay: FlowLayout; seed: number; first: boolean; last: boolean }) {
  const L = flowLines(lay, first, last);
  const line = (pts: XY[], s: number, weight = 1) => pencilLine(sample(elbow(pts), 8), seed + s, weight);
  const arrow = (i: 0 | 1, s: number, weight: number) => head(L.heads[i].at, L.heads[i].dir).flatMap((p, k) => pencilLine(p, seed + s + k, weight));
  return (
    <svg className="fl-lines" viewBox={`0 0 ${lay.w} ${lay.h}`} width={lay.w} height={lay.h} aria-hidden="true" focusable="false">
      {L.into && <Drawn cls="st-plan" w={FLOW_WINS.into} passes={line(L.into, 1, 0.9)} />}
      <Shown cls="st-ghost fl-planned" show={0} passes={line(L.plan, 2, 0.8).slice(0, 1)} />
      <Drawn cls="st-try" w={FLOW_WINS.ai} passes={line(L.ai, 3, 1.25)} />
      <Shown cls="st-try" show={FLOW_WINS.ai[1]} passes={arrow(0, 20, 1.1)} />
      <Drawn cls="st-mine" w={FLOW_WINS.back} passes={line(L.back, 4, 1.35)} />
      <Shown cls="st-mine" show={FLOW_WINS.back[1]} passes={arrow(1, 30, 1.2)} />
      {L.on && <Drawn cls="st-plan" w={FLOW_WINS.on} passes={line(L.on, 5, 0.9)} />}
    </svg>
  );
}

function Phone({ m }: { m: Media }) {
  return (
    <figure className="fl-shot">
      <PhoneMock screen={{ width: m.width, height: m.height }}>
        <LazyVideo deferPoster src={m.src} poster={m.poster!} label={m.alt} />
      </PhoneMock>
    </figure>
  );
}

/** The AI's step as it was: a still of the app (or the earlier note) under my pencil, my comment beside it. */
function AiShot({ id }: { id: DriftId }) {
  const r = REDLINES[id];
  if (id === "facts") {
    const { before } = FACTS_PROOF;
    return (
      <figure className="fl-shot doc">
        <div className="dr-doc">
          <Marked r={r}>
            <span className="label dr-doc-label">{before.label}</span>
            <p className="dr-claim"><s className="dr-struck">{before.lines[0]}<br />{before.lines[1]}</s></p>
          </Marked>
        </div>
        <CommentCard c={r.comment} />
      </figure>
    );
  }
  return (
    <figure className="fl-shot">
      <PhoneMock screen={{ width: 780, height: 1688 }}>
        <Marked r={r}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a frame of the app at the screen's own size */}
          <img className="rl-pic" src={REDLINE_FRAMES[id]} alt={r.alt} width={780} height={1688} loading="lazy" decoding="async" />
        </Marked>
      </PhoneMock>
      <CommentCard c={r.comment} />
    </figure>
  );
}

/** The corrected step as it shipped. */
function FixShot({ id }: { id: DriftId }) {
  if (id === "facts") {
    const { after } = FACTS_PROOF;
    return (
      <figure className="fl-shot doc">
        <div className="dr-doc">
          <div className="dr-in">
            <span className="label dr-doc-label">{after.label}</span>
            <p className="dr-claim">{after.claim}</p>
            <a className="src dr-src" href={after.source.href} target="_blank" rel="noopener noreferrer">{after.source.label}</a>
          </div>
        </div>
      </figure>
    );
  }
  if (id === "bounce") {
    return (
      <>
        <Phone m={ORBIT_DRIFT_BOUNCE.after} />
        <p className="dr-aside label">{SLOWED_NOTE}</p>
      </>
    );
  }
  return <Phone m={ORBIT_CHALLENGE_MEDIA[0]} />;
}

function Stop({ e, i, n }: { e: ChallengeExample; i: number; n: number }) {
  const ref = useRef<HTMLElement>(null);
  const plan = useRef<HTMLDivElement>(null), ai = useRef<HTMLDivElement>(null), fix = useRef<HTMLDivElement>(null);
  const [parts] = useState(() => [plan, ai, fix] as const);
  useDrawProgress(ref);
  const lay = useLayout(ref, parts);
  const d = DRIFTS.find((x) => x.id === e.id) ?? DRIFTS[i];
  return (
    <section ref={ref} className="fl-stop st-ex" data-ex={e.id} style={{ "--p": 1 } as CSSProperties}>
      {lay && <Lines lay={lay} seed={301 + i * 40} first={i === 0} last={i === n - 1} />}
      <div ref={plan} className="fl-step fl-plan">
        <span className="st-stage">Plan, step {i + 1}</span>
        <span className="fl-t">{d.step}</span>
      </div>
      <div ref={ai} className="fl-step fl-ai">
        <div className="fl-head">
          <span className="st-stage fl-who">AI&rsquo;s step</span>
          <span className="fl-stamp">
            <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 2.5 L9.5 9.5 M9.5 2.5 L2.5 9.5" /></svg>
            {CORRECTED}
          </span>
        </div>
        <span className="label fl-k">What was wrong</span>
        <span className="fl-t ex-t">{e.title}</span>
        <span className="st-small ex-happened">{e.happened}</span>
        <AiShot id={d.id} />
      </div>
      <div ref={fix} className="fl-step fl-fix">
        <span className="st-stage mine">Back on plan</span>
        <span className="st-note mine ex-fix">{e.fix}</span>
        <FixShot id={d.id} />
      </div>
    </section>
  );
}

export function DriftDiagram({ examples }: { examples: readonly ChallengeExample[] }) {
  return (
    <div className={`sketch drift flow ${orbitHand.variable}`} style={{ "--p": 1 } as CSSProperties} role="group"
      aria-label="The plan as steps down the page: three times the AI’s step went off to the side, what was wrong with it, and the corrected step it was brought back to">
      <p className="st-key" aria-hidden="true"><span className="ai">AI</span><span className="me">Me</span></p>
      {examples.map((e, i) => <Stop key={e.id} e={e} i={i} n={examples.length} />)}
    </div>
  );
}
