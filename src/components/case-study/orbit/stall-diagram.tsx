"use client";
import { useRef, type CSSProperties } from "react";
import { useDrawProgress } from "./draw-on-scroll";
import { orbitHand } from "./fonts";
import { hatch, pencilCircle, pencilLine, sample, type Pass, type XY } from "./pencil";

/** Challenge 01 as a picture (Liam, 7 Dec 2026: "some flow chart that ... gets stuck in a specific part", the dashboard
 *  "in a small picture frame floating above it"). The studio's own stages, Kickoff to Build, as one smooth white line;
 *  at Build its agents try one way after another and keep hitting the same wall; then my line, in his orange, goes
 *  round it to the build. Drawn as the page scrolls, in the pencil of his look's sketchbook (pencil.ts), each stage
 *  with a short note in the app's hand on what it is. The tangle is a drawing: the only numbers are the studio's own,
 *  on its Budget card. Two layouts from one geometry: along the page when wide, down it on a phone.
 *  Geometry: `a` runs along the path (0-1200), `c` across it. */
type Pt = readonly [a: number, c: number];
type Seg = readonly (string | Pt)[];
type Orient = "h" | "v";

/** On a phone the path runs down the page, pressed to 85% so it stays near a screen tall with room for each stage note. */
const V_ALONG = 0.85;
const BOX = { h: { w: 1200, h: 540 }, v: { w: 480, h: 1200 * V_ALONG } } as const;
const map = (o: Orient, [a, c]: Pt): XY => (o === "h" ? [a, c] : [c - 80, a * V_ALONG]);
const d = (o: Orient, seg: Seg) => seg.map((s) => (typeof s === "string" ? s : map(o, s).join(" "))).join(" ");

const TRACK = 330;
/** The studio's stages before the build, each with what it is (from the studio's own rules: its lead's playbook). */
export const STALL_STAGES = [
  { name: "Kickoff", a: 80, def: "The brief: who and why" },
  { name: "Kill", a: 200, def: "Should it exist at all?" },
  { name: "Foundations", a: 320, def: "Research and brand groundwork" },
  { name: "Slice", a: 440, def: "Rival takes on one key screen" },
] as const;
export const BUILD_DEF = "The full app";
const BUILD: Pt = [560, TRACK];
const WALL = { a: 800, from: 230, to: 430 } as const;
const END: Pt = [1160, TRACK];
const TRACK_WIN = [0, 0.22] as const;
const at = (a: number) => TRACK_WIN[0] + ((a - 80) / (BUILD[0] - 80)) * (TRACK_WIN[1] - TRACK_WIN[0]);

/** The agents' tries at the build: each hits the wall (x) but one, which curls back. */
export const STALL_TRIES: readonly { seg: Seg; win: readonly [number, number]; blocked: boolean }[] = [
  { seg: ["M", BUILD, "C", [640, 330], [700, 320], [786, 312]], win: [0.26, 0.36], blocked: true },
  { seg: ["M", BUILD, "C", [620, 290], [690, 245], [786, 250]], win: [0.32, 0.42], blocked: true },
  { seg: ["M", BUILD, "C", [630, 380], [700, 410], [786, 404]], win: [0.38, 0.48], blocked: true },
  { seg: ["M", BUILD, "C", [660, 270], [780, 270], [772, 330], "C", [766, 380], [680, 384], [640, 350]], win: [0.44, 0.55], blocked: false },
  { seg: ["M", BUILD, "C", [640, 370], [700, 340], [730, 300], "C", [760, 262], [776, 300], [786, 356]], win: [0.5, 0.6], blocked: true },
];
const end = (seg: Seg) => seg[seg.length - 1] as Pt;
const MINE: Seg = ["M", BUILD, "C", [620, 330], [640, 460], [720, 460], "L", [900, 460], "C", [980, 460], [1000, 330], [1080, 330], "L", END];
const MINE_WIN = [0.64, 0.92] as const;
/** The Budget card's place when wide (h units). */
const CARD = { x: 590, y: 14, w: 300, h: 183 } as const;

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
type Label = { text: string; def?: string; cls: string; show: number; h: [Pt, Anchor]; v: [Pt, Anchor] };
const LABELS: readonly Label[] = [
  ...STALL_STAGES.map((s): Label => ({ text: s.name, def: s.def, cls: "st-stage", show: at(s.a), h: [[s.a, TRACK], "below"], v: [[s.a, TRACK], "left"] })),
  { text: "Build", def: BUILD_DEF, cls: "st-stage", show: TRACK_WIN[1], h: [BUILD, "below"], v: [[498, TRACK], "right"] },
  { text: STALL_NOTES.research, cls: "st-note", show: 0.12, h: [[260, 292], "above"], v: [[260, 330], "right"] },
  { text: STALL_NOTES.wall, cls: "st-note", show: 0.4, h: [[818, 250], "right"], v: [[812, 200], "below-start"] },
  { text: STALL_NOTES.mine, cls: "st-note mine", show: 0.76, h: [[810, 466], "below"], v: [[1010, 335], "left"] },
  { text: STALL_NOTES.built, cls: "st-stage mine", show: MINE_WIN[1], h: [END, "below"], v: [END, "left"] },
];

const win = (a: number, b: number) => ({ "--a": a, "--b": b }) as CSSProperties;

/** A pencil line that draws over its window (each later pass a little behind the first). */
function Drawn({ passes, cls, w }: { passes: Pass[]; cls: string; w: readonly [number, number] }) {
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
function Shown({ passes, cls, show }: { passes: readonly Pick<Pass, "d" | "w" | "o">[]; cls: string; show: number }) {
  return <g className={cls} data-f="" style={win(show, show)}>{passes.map((p, i) => <path key={i} d={p.d} strokeWidth={p.w} strokeOpacity={p.o} />)}</g>;
}

const fill = (ds: string[], w: number, op: number) => ds.map((dd) => ({ d: dd, w, o: op }));

function Diagram({ o }: { o: Orient }) {
  const { w, h } = BOX[o];
  const seed = o === "h" ? 11 : 37;
  const line = (seg: Seg, s: number, weight = 1) => pencilLine(sample(d(o, seg)), seed + s, weight);
  const pct = (p: Pt) => { const [x, y] = map(o, p); return { left: `${(x / w) * 100}%`, top: `${(y / h) * 100}%` }; };
  const [wx0, wy0] = map(o, [WALL.a - 7, WALL.from]), [wx1, wy1] = map(o, [WALL.a + 7, WALL.to]);
  const wallBox = { x: Math.min(wx0, wx1), y: Math.min(wy0, wy1), w: Math.abs(wx1 - wx0), h: Math.abs(wy1 - wy0) };
  const dot = (p: Pt, r: number, s: number, hatched: boolean, weight = 1) => {
    const c = map(o, p);
    return [...pencilCircle(c, r, seed + s, weight), ...(hatched ? fill(hatch({ x: c[0] - r, y: c[1] - r, w: 2 * r, h: 2 * r }, seed + s + 1, 1.5, true), 1.5, 0.9) : [])];
  };
  return (
    <div className={`st-${o}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        {/* the hand's faint guides: the track's axis run long, and the wall's line */}
        <Shown cls="st-guide" show={0} passes={[
          ...pencilLine([map(o, [-10, TRACK]), map(o, [1210, TRACK])], seed + 1, 0.45),
          ...pencilLine([map(o, [WALL.a, WALL.from - 40]), map(o, [WALL.a, WALL.to + 40])], seed + 2, 0.45),
        ]} />
        {/* the wall: two edges and hand hatching between them */}
        <Shown cls="st-wall" show={0.24} passes={[
          ...line(["M", [WALL.a - 7, WALL.from], "L", [WALL.a - 7, WALL.to]], 3, 0.6),
          ...line(["M", [WALL.a + 7, WALL.from + 6], "L", [WALL.a + 7, WALL.to - 4]], 4, 0.6),
          ...fill(hatch(wallBox, seed + 5, 7), 1.2, 0.7),
        ]} />
        {o === "h" && (
          <>
            <Shown cls="st-frame" show={0.3} passes={pencilLine([[CARD.x - 6, CARD.y - 5], [CARD.x + CARD.w + 5, CARD.y - 7], [CARD.x + CARD.w + 7, CARD.y + CARD.h + 5], [CARD.x - 5, CARD.y + CARD.h + 6], [CARD.x - 7, CARD.y - 9]], seed + 6, 0.6)} />
            <Shown cls="st-lead" show={0.3} passes={pencilLine([[640, CARD.y + CARD.h + 10], [578, 314]], seed + 7, 0.5)} />
          </>
        )}
        <Drawn cls="st-track" w={TRACK_WIN} passes={line(["M", [80, TRACK], "L", BUILD], 8, 1.2)} />
        {STALL_TRIES.map((t, i) => (
          <g key={i}>
            <Drawn cls="st-try" w={t.win} passes={line(t.seg, 20 + i, 0.8)} />
            {t.blocked && (() => {
              const [ea, c] = end(t.seg), a = ea + 6, k = 10;
              return <Shown cls="st-x" show={t.win[1]} passes={[
                ...line(["M", [a - k, c - k], "L", [a + k, c + k]], 40 + i, 0.9),
                ...line(["M", [a + k, c - k], "L", [a - k, c + k]], 50 + i, 0.9),
              ]} />;
            })()}
          </g>
        ))}
        <Drawn cls="st-mine" w={MINE_WIN} passes={line(MINE, 9, 1.4)} />
        {STALL_STAGES.map((s, i) => <Shown key={s.name} cls="st-node" show={at(s.a)} passes={dot([s.a, TRACK], 6.5, 60 + i * 3, true)} />)}
        <Shown cls="st-node" show={TRACK_WIN[1]} passes={dot(BUILD, 11, 80, false, 1.1)} />
        <Shown cls="st-node mine" show={MINE_WIN[1]} passes={dot(END, 9, 90, true, 1.1)} />
      </svg>
      {LABELS.map((l) => {
        const [p, an] = l[o];
        const style = { ...pct(p), ...win(l.show, l.show) };
        return l.def ? (
          <span key={l.text} className={`st-l st-step an-${an}`} data-f="" style={style}>
            <span className={l.cls}>{l.text}</span>
            <span className="st-def">{l.def}</span>
          </span>
        ) : (
          <span key={l.text} className={`st-l ${l.cls} an-${an}`} data-f="" style={style}>{l.text}</span>
        );
      })}
    </div>
  );
}

export function StallDiagram() {
  const ref = useRef<HTMLDivElement>(null);
  useDrawProgress(ref);
  return (
    <div ref={ref} className={`stall ${orbitHand.variable}`} style={{ "--p": 1 } as CSSProperties} role="group" aria-label="How the build stalled in the studio, and the way through">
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
