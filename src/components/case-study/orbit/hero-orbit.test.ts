import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { HERO_TIMES } from "./hero-timeline";
import { landProgress } from "./hero-timeline";
import {
  CALM_RING, FIGURE, HEAD_IN, ORBIT_RISE, ORBIT_STAGE, RISE_MIN, ringClearance, centreDistance, figureClearance, figureInside,
  headClearance, idleExtremes, idlePose, orbitGeometry, ORBIT_SPIN, riseAt, spinAt, type HeroBoxes,
} from "./hero-orbit";

/** The hero's boxes as the built page lays them out (page px at the top of the page; scripts measured them headless).
    `text`: the hero's words (its title, line and button). Desktop: round 6's one-screen hero, the scene centred in --hu. The last two are short phones: his corner is below their fold. */
const SIZES = [
  { vw: 1280, vh: 720, layout: "desktop", scene: { x: 64, y: 0, w: 1152 }, stage: { x: 622.39, y: 7.19, w: 478.39, h: 806.39 }, box: { x: 304, y: 0, w: 720, h: 976 }, text: { x: 64, y: 117.33, w: 362.89, h: 301.11 } },
  { vw: 1440, vh: 900, layout: "desktop", scene: { x: 0, y: 0, w: 1440 }, stage: { x: 698, y: 9, w: 598, h: 1008 }, box: { x: 300, y: 0, w: 900, h: 1220 }, text: { x: 72, y: 132, w: 408.41, h: 338.38 } },
  { vw: 1920, vh: 1080, layout: "desktop", scene: { x: 95.98, y: 0, w: 1728 }, stage: { x: 933.58, y: 10.8, w: 717.59, h: 1209.59 }, box: { x: 455.98, y: 0, w: 1080, h: 1464 }, text: { x: 96, y: 176, w: 544.48, h: 451.13 } },
  { vw: 390, vh: 844, layout: "phone", scene: { x: 0, y: 428.59, w: 390 }, stage: { x: 0, y: 558.59, w: 390, h: 650 }, box: { x: 0, y: 338.59, w: 390, h: 870 }, text: { x: 16, y: 100, w: 358, h: 218.59 } },
  { vw: 430, vh: 932, layout: "phone", scene: { x: 0, y: 472.5, w: 430 }, stage: { x: 0, y: 615.83, w: 430, h: 716.66 }, box: { x: 0, y: 373.28, w: 430, h: 959.23 }, text: { x: 17.64, y: 110.25, w: 394.72, h: 240.97 } },
  { vw: 375, vh: 548, layout: "phone", scene: { x: 0, y: 412.03, w: 375 }, stage: { x: 0, y: 537.03, w: 375, h: 625 }, box: { x: 0, y: 325.5, w: 375, h: 836.54 }, text: { x: 15.38, y: 96.14, w: 344.25, h: 210.13 } },
  { vw: 360, vh: 560, layout: "phone", scene: { x: 0, y: 395.58, w: 360 }, stage: { x: 0, y: 515.58, w: 360, h: 600 }, box: { x: 0, y: 312.52, w: 360, h: 803.08 }, text: { x: 14.77, y: 92.3, w: 330.47, h: 201.75 } },
] as const;
const boxesOf = (m: (typeof SIZES)[number]): HeroBoxes => {
  const rel = (b: { x: number; y: number; w: number; h: number }) => ({ x: b.x - m.scene.x, y: b.y - m.scene.y, w: b.w, h: b.h });
  return {
    layout: m.layout, u: m.scene.w / (m.layout === "phone" ? 390 : 1440),
    stage: rel(m.stage), box: rel(m.box), view: { x: -m.scene.x, y: -m.scene.y, w: m.vw, h: m.vh }, text: rel(m.text),
  };
};
const ALL = SIZES.map((m) => ({ name: `${m.vw}x${m.vh}`, m, g: orbitGeometry(boxesOf(m)) }));
/** the sizes whose first view has room for him (all Liam's sheet sizes); the short phones rest below their fold */
const ROOMY = ALL.filter((a) => a.m.vh >= 720);
const SHORT = ALL.filter((a) => a.m.vh < 720);
const { start, dur } = ORBIT_RISE;

// Liam, 8 Dec 2026: "rise from the screen bottom's edge and rise to the same ending position it has and show the bounce
// its spheres have as it lands there"
describe("Orbit's rise from the first view's bottom edge", () => {
  it("on the hero's clock, after every card has landed", () => {
    expect(start).toBe(HERO_TIMES.riseAt); expect(start + dur).toBeCloseTo(HERO_TIMES.riseEnd, 9);
    expect(start).toBeGreaterThanOrEqual(HERO_TIMES.snapEnd);
    expect(HERO_TIMES.end - HERO_TIMES.riseEnd).toBeGreaterThanOrEqual(1);   // a second for his spheres' bounce before the idle
  });

  it("his size at rest is the one he always rested at (50 and 30 heads behind the phone, × 1.25 in front)", () => {
    expect(ORBIT_STAGE.desktop.head.r).toBe(50 * 1.25); expect(ORBIT_STAGE.phone.head.r).toBe(30 * 1.25);
    for (const { m, g } of ALL) expect(g.end.r).toBeCloseTo(ORBIT_STAGE[m.layout].head.r * boxesOf(m).u, 9);
  });

  it.each(ALL)("$name: he starts wholly below the first view's bottom edge, inside his canvas (never clipped by it)", ({ m, g }) => {
    const { from, to } = g.rise, bottom = g.firstView.y + g.firstView.h;
    expect(from.y - FIGURE.ry * from.r).toBeGreaterThanOrEqual(bottom);
    expect(from.y - to.y).toBeGreaterThanOrEqual(RISE_MIN * to.r);
    expect(figureInside(from, { x: 0, y: 0, w: m.box.w, h: m.box.h })).toBeGreaterThanOrEqual(0);
  });

  it.each(ALL)("$name: straight up to his resting spot, his size never changing", ({ g }) => {
    const { from, to } = g.rise;
    expect(from.x).toBe(to.x); expect(from.r).toBe(to.r);
    expect(riseAt(g.rise, start - 1)).toEqual(from);
    expect(riseAt(g.rise, start + dur + 1)).toEqual(to);
    for (let t = start; t <= start + dur; t += 0.01) { const p = riseAt(g.rise, t); expect(p.x).toBe(to.x); expect(p.r).toBe(to.r); }
  });

  it.each(ALL)("$name: continuous, starting at rest, landing with one soft overshoot and no speed left", ({ g }) => {
    const { from, to } = g.rise, D = from.y - to.y, dt = 0.001;
    let prev = riseAt(g.rise, start - 0.05), most = 0, highest = Infinity;
    for (let t = start - 0.05 + dt; t <= start + dur + 0.05; t += dt) {
      const p = riseAt(g.rise, t);
      most = Math.max(most, Math.abs(p.y - prev.y)); highest = Math.min(highest, p.y); prev = p;
    }
    expect(most).toBeLessThan((3 * D * dt) / dur);   // an eased path's peak speed, never a jump
    expect(highest).toBeLessThan(to.y);              // past his spot, a hair...
    expect(to.y - highest).toBeLessThan(0.05 * D);   // ...never a second jump
    const speed = (t: number) => Math.abs(riseAt(g.rise, t + dt).y - riseAt(g.rise, t).y) / dt;
    expect(speed(start)).toBeLessThan((0.01 * D) / dur);
    expect(speed(start + dur - dt)).toBeLessThan((0.01 * D) / dur);
    // it is the hero's own landing curve (the cards' and the phone's turn)
    expect(riseAt(g.rise, start + dur / 2).y).toBeCloseTo(from.y + (to.y - from.y) * landProgress(0.5), 9);
  });
});

// Liam, 8 Dec 2026: "make him spin as he rises"
describe("his spin on the way up: the lab's whirl", () => {
  const lab = fs.readFileSync(path.join(process.cwd(), "public/case-studies/orbit/app/js/motion.js"), "utf8");
  const num = (k: string) => Number(lab.match(new RegExp(`\\b${k}:\\s*([\\d.]+),`))![1]);
  const rise = ALL[0].g.rise;
  it("the lab's turns over the lab's time (the rise takes as long as its spin)", () => {
    expect(ORBIT_SPIN.turns).toBe(num("turns"));
    expect(dur).toBeCloseTo(num("spin"), 9);
  });
  it("none before or after his rise, so his spheres whirl only while he spins", () => {
    expect(spinAt(rise, start - 0.5)).toBe(0); expect(spinAt(rise, start)).toBe(0);
    expect(spinAt(rise, start + dur)).toBe(0); expect(spinAt(rise, HERO_TIMES.end)).toBe(0);
  });
  it("turns one way, fast at first and slowing to a stop on whole turns, so he ends facing you", () => {
    const N = 120, a = Array.from({ length: N + 1 }, (_, i) => spinAt(rise, start + (dur * i) / N));
    for (let i = 2; i < N; i++) {
      expect(a[i]).toBeGreaterThan(a[i - 1]);
      expect(a[i] - a[i - 1]).toBeLessThanOrEqual(a[i - 1] - a[Math.max(0, i - 2)] + 1e-9);
    }
    expect(spinAt(rise, start + dur - 1e-6)).toBeCloseTo(ORBIT_SPIN.turns * 2 * Math.PI, 4);
  });
});

describe("his resting spot", () => {
  it.each(ALL)("$name: inside his box, clear of the hero's words, never parked in the middle of the view", ({ m, g }) => {
    const box = { x: 0, y: 0, w: m.box.w, h: m.box.h }, b = boxesOf(m);
    expect(figureInside(g.end, box)).toBeGreaterThanOrEqual(0);
    expect(figureInside(g.endCloser, box)).toBeGreaterThanOrEqual(0);
    const t = b.text!, words = { x: t.x - b.box.x, y: t.y - b.box.y, w: t.w, h: t.h };
    const rect = [{ x: words.x, y: words.y }, { x: words.x + words.w, y: words.y }, { x: words.x + words.w, y: words.y + words.h }, { x: words.x, y: words.y + words.h }];
    expect(figureClearance(g.end, rect)).toBeGreaterThanOrEqual(0);
    expect(figureClearance(g.endCloser, rect)).toBeGreaterThanOrEqual(0);
    // on the phone, not wherever the middle of the first view happens to be
    expect(headClearance(g.end, g.body)).toBeLessThan(0);
  });

  it.each(ROOMY)("$name: fully inside the first view, and inside his box", ({ m, g }) => {
    expect(figureInside(g.end, g.firstView)).toBeGreaterThanOrEqual(0);
    expect(figureInside(g.end, { x: 0, y: 0, w: m.box.w, h: m.box.h })).toBeGreaterThanOrEqual(0);
  });

  it.each(ALL)("$name: in front over the phone's edge, his head clear of the app's words and buttons, however the idle leans", ({ m, g }) => {
    const u = boxesOf(m).u;
    expect(headClearance(g.end, g.body)).toBeLessThan(-0.15 * g.end.r);   // overlapping the phone
    for (const pose of [g.rest, ...idleExtremes(g.rest, u, 0)]) for (const q of g.ui(pose)) expect(headClearance(g.end, q)).toBeGreaterThanOrEqual(0);
    // brought closer (a click), he moves with the phone and stays clear too
    const closer = idlePose(g.rest, u, { s: 0, k: 0, lean: { x: 0, y: 0 }, ck: 1 });
    for (const pose of [closer, ...idleExtremes(g.rest, u, 1)]) for (const q of g.ui(pose)) expect(headClearance(g.endCloser, q)).toBeGreaterThanOrEqual(0);
    expect(headClearance(g.endCloser, g.outline(closer))).toBeLessThan(0);
    if (m.vh >= 720) expect(figureInside(g.endCloser, g.firstView)).toBeGreaterThanOrEqual(0);
  });

  it.each(ALL.filter((a) => a.m.layout === "phone"))("$name: the head you see (radius r, not its ears) overlaps the phone", ({ g }) => {
    // its centre within HEAD_IN of the phone's outline: the drawn head reaches 1 - HEAD_IN of its radius over the phone
    expect(HEAD_IN).toBeLessThanOrEqual(0.6);
    expect(centreDistance(g.end, g.body)).toBeLessThanOrEqual(HEAD_IN * g.end.r + 1e-6);
    expect(centreDistance(g.end, g.body)).toBeLessThan(g.end.r);
  });

  it.each(SHORT)("$name: a short phone: his corner is below the fold, and he rests on it all the same", ({ g }) => {
    const left = Math.min(...g.body.map((p) => p.x)), top = Math.min(...g.body.map((p) => p.y));
    expect(Math.hypot(g.end.x - left, g.end.y - top)).toBeLessThan(3 * g.end.r);
    expect(g.end.y).toBeGreaterThan(g.firstView.y + g.firstView.h / 2);   // not pulled up to the view's middle
    expect(figureInside(g.end, g.firstView)).toBeLessThan(0);   // (so this case is really the short one)
  });

  // phones: his head over the phone wins over his ring (the corner sits right by 9:41: both can't hold there)
  it.each(ROOMY.filter((a) => a.m.layout === "desktop"))("$name: his calm ring of spheres stays off the status bar's 9:41 and icons", ({ m, g }) => {
    const u = boxesOf(m).u;
    for (const pose of [g.rest, ...idleExtremes(g.rest, u, 0)]) for (const q of g.status(pose)) expect(ringClearance(g.end, q)).toBeGreaterThanOrEqual(0);
    expect(CALM_RING.rx).toBeGreaterThanOrEqual(2.7);
  });

  it.each(ALL.filter((a) => a.m.layout === "desktop"))("$name: on the phone's left edge, held around the middle of the first view", ({ g }) => {
    const c = g.body.reduce((s, p) => ({ x: s.x + p.x / g.body.length, y: s.y + p.y / g.body.length }), { x: 0, y: 0 });
    const left = Math.min(...g.body.map((p) => p.x));
    expect(g.end.x).toBeLessThan(c.x);
    expect(Math.abs(g.end.x - left)).toBeLessThan(2 * g.end.r);
    const mid = g.firstView.y + g.firstView.h / 2;
    // just below the middle: his spheres keep off the 9:41 above him
    expect(Math.abs(g.end.y - mid)).toBeLessThan(0.15 * g.firstView.h);
  });

  it.each(ALL.filter((a) => a.m.layout === "phone"))("$name: over the phone's top edge by its upper-left corner, just past 9:41", ({ g }) => {
    const left = Math.min(...g.body.map((p) => p.x)), top = Math.min(...g.body.map((p) => p.y)), right = Math.max(...g.body.map((p) => p.x));
    expect(Math.hypot(g.end.x - left, g.end.y - top)).toBeLessThan(3 * g.end.r);
    expect(g.end.x).toBeLessThan((left + right) / 2);   // the left half
    expect(g.end.y).toBeLessThan(top + g.end.r);
  });

  it("his figure's reach is what the engine draws (spheres 2.7 heads to each side, Proud's halo 1.9 above)", () => {
    expect(FIGURE.rx).toBeGreaterThanOrEqual(2.7); expect(FIGURE.ry).toBeGreaterThanOrEqual(1.9);
  });
});
