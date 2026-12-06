"use client";
import { useRef, type CSSProperties } from "react";
import { useDrawProgress } from "./draw-on-scroll";

/** Challenge 01 as a picture (Liam, 7 Dec 2026: "some flow chart that ... gets stuck in a specific part", the dashboard
 *  "in a small picture frame floating above it"). The studio's own stages, Kickoff to Build, as one smooth white line;
 *  at Build its agents try one way after another and keep hitting the same wall; then my line, in his orange, goes
 *  round it to the build. Drawn as the page scrolls. The tangle is a drawing: the only numbers are the studio's own,
 *  on its Budget card. Two layouts from one geometry: along the page when wide, down it on a phone.
 *  Geometry: `a` runs along the path (0-1200), `c` across it. */
type Pt = readonly [a: number, c: number];
type Seg = readonly (string | Pt)[];
type Orient = "h" | "v";

/** On a phone the path runs down the page, pressed to 65% so it stays about a screen tall. */
const V_ALONG = 0.65;
const BOX = { h: { w: 1200, h: 520 }, v: { w: 480, h: 1200 * V_ALONG } } as const;
const map = (o: Orient, [a, c]: Pt): [number, number] => (o === "h" ? [a, c] : [c - 80, a * V_ALONG]);
const d = (o: Orient, seg: Seg) => seg.map((s) => (typeof s === "string" ? s : map(o, s).join(" "))).join(" ");

const TRACK = 330;
/** The studio's stages on its dashboard, done before the build. */
export const STALL_STAGES = [
  { name: "Kickoff", a: 40 }, { name: "Kill", a: 170 }, { name: "Foundations", a: 300 }, { name: "Slice", a: 430 },
] as const;
const BUILD: Pt = [560, TRACK];
const WALL = { a: 800, from: 230, to: 430 } as const;
const END: Pt = [1160, TRACK];
const TRACK_WIN = [0, 0.22] as const;
const at = (a: number) => TRACK_WIN[0] + ((a - 40) / (BUILD[0] - 40)) * (TRACK_WIN[1] - TRACK_WIN[0]);

/** The agents' tries at the build: each hits the wall (x) but one, which curls back. */
export const STALL_TRIES: readonly { seg: Seg; win: readonly [number, number]; blocked: boolean }[] = [
  { seg: ["M", BUILD, "C", [640, 330], [700, 320], [786, 312]], win: [0.26, 0.36], blocked: true },
  { seg: ["M", BUILD, "C", [620, 290], [690, 245], [786, 250]], win: [0.32, 0.42], blocked: true },
  { seg: ["M", BUILD, "C", [630, 380], [700, 410], [786, 404]], win: [0.38, 0.48], blocked: true },
  { seg: ["M", BUILD, "C", [660, 270], [780, 270], [772, 330], "C", [766, 380], [680, 384], [640, 350]], win: [0.44, 0.55], blocked: false },
  { seg: ["M", BUILD, "C", [640, 370], [700, 340], [730, 300], "C", [760, 262], [776, 300], [786, 356]], win: [0.5, 0.6], blocked: true },
];
const end = (seg: Seg) => seg[seg.length - 1] as Pt;
const MINE: Seg = ["M", BUILD, "C", [620, 330], [640, 450], [720, 450], "L", [900, 450], "C", [980, 450], [1000, 330], [1080, 330], "L", END];
const MINE_WIN = [0.64, 0.92] as const;

export const STALL_NOTES = {
  research: "Strong at research",
  wall: "Many rounds per screen",
  mine: "One agent, my review per part",
  built: "Built",
} as const;

/** The studio's Budget card for Orbit, captured from its dashboard on 6 Dec 2026. */
export const STUDIO_CARD = {
  src: "/case-studies/orbit/built/studio-budget-card.webp", width: 870, height: 530,
  alt: "The AI studio's Budget card for Orbit: 9.32 million fresh tokens, 7.74 million by its agents and 1.57 million by its lead, over 32 agent runs.",
  label: "The studio on Orbit: 9.32M tokens, 32 agent runs",
} as const;

type Anchor = "below" | "above" | "left" | "right" | "below-start";
type Label = { text: string; cls: string; show: number; h: [Pt, Anchor]; v: [Pt, Anchor] };
const LABELS: readonly Label[] = [
  ...STALL_STAGES.map((s): Label => ({ text: s.name, cls: "st-stage", show: at(s.a), h: [[s.a, TRACK], "below"], v: [[s.a, TRACK], "left"] })),
  { text: "Build", cls: "st-stage", show: TRACK_WIN[1], h: [BUILD, "below"], v: [BUILD, "left"] },
  { text: STALL_NOTES.research, cls: "st-note", show: 0.12, h: [[235, 300], "above"], v: [[235, 330], "right"] },
  { text: STALL_NOTES.wall, cls: "st-note", show: 0.4, h: [[812, 250], "right"], v: [[812, 200], "below-start"] },
  { text: STALL_NOTES.mine, cls: "st-note mine", show: 0.76, h: [[810, 450], "below"], v: [[1010, 300], "left"] },
  { text: STALL_NOTES.built, cls: "st-stage mine", show: MINE_WIN[1], h: [END, "below"], v: [END, "left"] },
];

const win = (a: number, b: number) => ({ "--a": a, "--b": b }) as CSSProperties;

function Cross({ o, p, show }: { o: Orient; p: Pt; show: number }) {
  const [x, y] = map(o, p);
  const k = 7;
  return <path className="st-x" data-f="" style={win(show, show)} d={`M${x - k} ${y - k}L${x + k} ${y + k}M${x + k} ${y - k}L${x - k} ${y + k}`} />;
}

function Diagram({ o }: { o: Orient }) {
  const { w, h } = BOX[o];
  const pct = (p: Pt) => { const [x, y] = map(o, p); return { left: `${(x / w) * 100}%`, top: `${(y / h) * 100}%` }; };
  return (
    <div className={`st-${o}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        <path className="st-wall" data-f="" style={win(0.24, 0.24)} d={d(o, ["M", [WALL.a, WALL.from], "L", [WALL.a, WALL.to]])} />
        {o === "h" && <path className="st-lead" data-f="" style={win(0.3, 0.3)} d="M640 200 L575 312" />}
        <path className="st-track" data-d="" pathLength={1} style={win(...TRACK_WIN)} d={d(o, ["M", [40, TRACK], "L", BUILD])} />
        {STALL_TRIES.map((t, i) => (
          <g key={i}>
            <path className="st-try" data-d="" pathLength={1} style={win(...t.win)} d={d(o, t.seg)} />
            {t.blocked && <Cross o={o} p={end(t.seg)} show={t.win[1]} />}
          </g>
        ))}
        <path className="st-mine" data-d="" pathLength={1} style={win(...MINE_WIN)} d={d(o, MINE)} />
        {STALL_STAGES.map((s) => { const [x, y] = map(o, [s.a, TRACK]); return <circle key={s.name} className="st-node" data-f="" style={win(at(s.a), at(s.a))} cx={x} cy={y} r={7} />; })}
        {(() => { const [x, y] = map(o, BUILD); return <circle className="st-node now" data-f="" style={win(TRACK_WIN[1], TRACK_WIN[1])} cx={x} cy={y} r={10} />; })()}
        {(() => { const [x, y] = map(o, END); return <circle className="st-node mine" data-f="" style={win(MINE_WIN[1], MINE_WIN[1])} cx={x} cy={y} r={9} />; })()}
      </svg>
      {LABELS.map((l) => {
        const [p, an] = l[o];
        return <span key={l.text} className={`st-l ${l.cls} an-${an}`} data-f="" style={{ ...pct(p), ...win(l.show, l.show) }}>{l.text}</span>;
      })}
    </div>
  );
}

export function StallDiagram() {
  const ref = useRef<HTMLDivElement>(null);
  useDrawProgress(ref);
  return (
    <div ref={ref} className="stall" style={{ "--p": 1 } as CSSProperties} role="group" aria-label="How the build stalled in the studio, and the way through">
      <figure className="st-card" data-f="" style={win(0.3, 0.3)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static webp at its own size, lazy */}
        <img src={STUDIO_CARD.src} alt={STUDIO_CARD.alt} width={STUDIO_CARD.width} height={STUDIO_CARD.height} loading="lazy" decoding="async" />
        <figcaption className="label">{STUDIO_CARD.label}</figcaption>
      </figure>
      <Diagram o="h" />
      <Diagram o="v" />
    </div>
  );
}
