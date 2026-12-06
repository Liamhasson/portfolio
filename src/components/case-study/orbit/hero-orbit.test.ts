import { describe, expect, it } from "vitest";
import { HERO_TIMES } from "./hero-timeline";
import {
  CALM_RING, FIGURE, GROW, HEAD_IN, MOOD_BLEND, ringClearance, ORBIT_MOODS, ORBIT_TRIP, centreDistance, figureClearance, figureInside,
  headClearance, idleExtremes, idlePose, inFront, moodAt, moodsFor, orbitGeometry, tripAt, tripFrom, type HeroBoxes,
} from "./hero-orbit";

/** The hero's boxes as the built page lays them out (page px at the top of the page; scripts measured them headless).
    `text`: the hero's words (its title, line and button). Desktop: round 6's one-screen hero, the scene centred in --hu. The last two are short phones: his corner is below their fold. */
const SIZES = [
  { vw: 1280, vh: 720, layout: "desktop", scene: { x: 64, y: 0, w: 1152 }, stage: { x: 622.39, y: 7.19, w: 478.39, h: 806.39 }, box: { x: 304, y: 0, w: 720, h: 656 }, text: { x: 64, y: 117.33, w: 362.89, h: 301.11 } },
  { vw: 1440, vh: 900, layout: "desktop", scene: { x: 0, y: 0, w: 1440 }, stage: { x: 698, y: 9, w: 598, h: 1008 }, box: { x: 300, y: 0, w: 900, h: 820 }, text: { x: 72, y: 132, w: 408.41, h: 338.38 } },
  { vw: 1920, vh: 1080, layout: "desktop", scene: { x: 95.98, y: 0, w: 1728 }, stage: { x: 933.58, y: 10.8, w: 717.59, h: 1209.59 }, box: { x: 455.98, y: 0, w: 1080, h: 984 }, text: { x: 96, y: 176, w: 544.48, h: 451.13 } },
  { vw: 390, vh: 844, layout: "phone", scene: { x: 0, y: 428.59, w: 390 }, stage: { x: 0, y: 558.59, w: 390, h: 650 }, box: { x: 0, y: 338.59, w: 390, h: 420 }, text: { x: 16, y: 100, w: 358, h: 218.59 } },
  { vw: 430, vh: 932, layout: "phone", scene: { x: 0, y: 472.5, w: 430 }, stage: { x: 0, y: 615.83, w: 430, h: 716.66 }, box: { x: 0, y: 373.28, w: 430, h: 463.06 }, text: { x: 17.64, y: 110.25, w: 394.72, h: 240.97 } },
  { vw: 375, vh: 548, layout: "phone", scene: { x: 0, y: 412.03, w: 375 }, stage: { x: 0, y: 537.03, w: 375, h: 625 }, box: { x: 0, y: 325.5, w: 375, h: 403.84 }, text: { x: 15.38, y: 96.14, w: 344.25, h: 210.13 } },
  { vw: 360, vh: 560, layout: "phone", scene: { x: 0, y: 395.58, w: 360 }, stage: { x: 0, y: 515.58, w: 360, h: 600 }, box: { x: 0, y: 312.52, w: 360, h: 387.69 }, text: { x: 14.77, y: 92.3, w: 330.47, h: 201.75 } },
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
const { start, dur } = ORBIT_TRIP;

describe("Orbit's trip around the phone", () => {
  it.each(ALL)("$name: continuous, eased in and out, no jump in place or size and no kink", ({ g }) => {
    const T = g.trip, dt = 0.001;
    expect(tripAt(T, start - 1)).toEqual(T.from);
    const end = tripAt(T, start + dur + 1);
    expect(end.x).toBeCloseTo(T.to.x, 6); expect(end.y).toBeCloseTo(T.to.y, 6); expect(end.r).toBeCloseTo(T.to.r, 6);
    let prev = tripAt(T, start - 0.05), v0 = { x: 0, y: 0 }, maxStep = 0, maxDv = 0, maxDr = 0;
    for (let t = start - 0.05 + dt; t <= start + dur + 0.05; t += dt) {
      const p = tripAt(T, t), v = { x: (p.x - prev.x) / dt, y: (p.y - prev.y) / dt };
      maxStep = Math.max(maxStep, Math.hypot(p.x - prev.x, p.y - prev.y));
      maxDr = Math.max(maxDr, Math.abs(p.r - prev.r));
      maxDv = Math.max(maxDv, Math.hypot(v.x - v0.x, v.y - v0.y));
      prev = p; v0 = v;
    }
    const span = Math.hypot(T.to.x - T.from.x, T.to.y - T.from.y) + Math.PI * T.bulge;
    expect(maxStep).toBeLessThan((2 * span * dt) / dur);   // the peak speed of an eased path, never a jump
    expect(maxDr).toBeLessThan(0.01 * T.from.r);
    expect(maxDv).toBeLessThan(((40 * span) / dur ** 2) * dt);   // its speed changes smoothly: no kink
    // he starts and ends at rest (the speed at both ends is nothing)
    const speed = (t: number) => Math.hypot(tripAt(T, t + dt).x - tripAt(T, t).x, tripAt(T, t + dt).y - tripAt(T, t).y) / dt;
    expect(speed(start)).toBeLessThan(1);
    expect(speed(start + dur - dt)).toBeLessThan(1);
  });

  it.each(ALL)("$name: a wide arc out and around: it bulges away from the phone by more than two of his heads", ({ g }) => {
    expect(g.trip.bulge).toBeGreaterThanOrEqual(2 * g.trip.from.r);
    // the arc's middle is farther from the phone's middle than either end
    const c = g.body.reduce((s, p) => ({ x: s.x + p.x / g.body.length, y: s.y + p.y / g.body.length }), { x: 0, y: 0 });
    const d = (p: { x: number; y: number }) => Math.hypot(p.x - c.x, p.y - c.y);
    const mid = tripAt(g.trip, start + dur / 2);
    expect(d(mid)).toBeGreaterThan(d(g.trip.from));
    expect(d(mid)).toBeGreaterThan(d(g.trip.to));
  });

  it.each(ALL)("$name: he grows as he comes toward the viewer, 1 behind to GROW in front, never shrinking", ({ g }) => {
    expect(GROW).toBeGreaterThanOrEqual(1.2); expect(GROW).toBeLessThanOrEqual(1.3);
    expect(g.trip.to.r / g.trip.from.r).toBeCloseTo(GROW, 9);
    let r = 0;
    for (let t = start - 0.1; t <= start + dur + 0.1; t += 0.002) { const p = tripAt(g.trip, t); expect(p.r).toBeGreaterThanOrEqual(r - 1e-9); r = p.r; }
  });

  it.each(ALL)("$name: he swaps to the front only where nothing of him overlaps the phone's outline, once", ({ g }) => {
    const T = g.trip;
    expect(T.swapAt).toBeGreaterThan(start); expect(T.swapAt).toBeLessThan(start + dur);
    expect(T.swapAt).toBeLessThanOrEqual(ORBIT_MOODS[2].at);   // before Proud's time: Proud keeps its place (no slip to the trip's end)
    // at the swap his whole figure (spheres and all) is clear of the phone, with room to spare
    expect(figureClearance(tripAt(T, T.swapAt), g.body)).toBeGreaterThan(0.4 * T.from.r);
    // and for a few frames around it (a frame either way at 60 fps), so a late frame never pops him through
    for (const d of [-1 / 30, -1 / 60, 1 / 60, 1 / 30]) expect(figureClearance(tripAt(T, T.swapAt + d), g.body)).toBeGreaterThan(0);
    // behind before it, in front from it on: one swap
    let was = false, swaps = 0;
    for (let t = 0; t < 8; t += 0.005) { const f = inFront(T, t); if (f !== was) swaps++; was = f; }
    expect(swaps).toBe(1);
    // he starts the trip overlapping the phone (peeking from behind it) and ends overlapping it (in front)
    expect(figureClearance(T.from, g.body)).toBeLessThan(0);
    expect(headClearance(T.to, g.body)).toBeLessThan(0);
  });

  it.each(ALL)("$name: a trip begun from where he really is swaps where that path is clear; from hidden, the planned one", ({ g }) => {
    const lerp = (k: number) => ({ x: g.peek.x + (g.hidden.x - g.peek.x) * k, y: g.peek.y + (g.hidden.y - g.peek.y) * k, r: g.peek.r });
    const near = lerp(-0.04);   // just past his peek (a glide that overshoots a little)
    for (const from of [g.hidden, g.peek, near, lerp(0.1), lerp(0.5), lerp(0.9)]) {
      const T = tripFrom(g.trip, from, g.body);
      expect(T.to).toEqual(g.trip.to); expect(T.bulge).toBe(g.trip.bulge);
      // wherever it starts, at its swap nothing of him overlaps the phone, nor a frame either side
      expect(figureClearance(tripAt(T, T.swapAt), g.body)).toBeGreaterThan(0.4 * T.from.r);
      for (const d of [-1 / 30, -1 / 60, 1 / 60, 1 / 30]) expect(figureClearance(tripAt(T, T.swapAt + d), g.body)).toBeGreaterThan(0);
    }
    // from just off his peek: his own path, its swap moved to fit it
    expect(tripFrom(g.trip, near, g.body).from).toEqual(near);
    // from hidden (no frame ran while he peeked): the planned trip, whose swap the plan made clear
    expect(tripFrom(g.trip, g.hidden, g.body)).toBe(g.trip);
    expect(tripFrom(g.trip, g.peek, g.body).swapAt).toBeCloseTo(g.trip.swapAt, 9);   // from his peek: the planned swap
  });

  it.each(ALL)("$name: his whole trip stays inside his canvas's box (no clipped spheres)", ({ m, g }) => {
    const box = { x: 0, y: 0, w: m.box.w, h: m.box.h };
    for (let t = start; t <= start + dur; t += 0.01) expect(figureInside(tripAt(g.trip, t), box)).toBeGreaterThanOrEqual(-0.5);
    expect(figureInside(g.peek, box)).toBeGreaterThanOrEqual(-0.5);
  });
});

describe("his moods: Search → Combo → Proud → Calm", () => {
  it("in that order, each set after the last has finished melting in (no two blends stacked: no flicker)", () => {
    expect(ORBIT_MOODS.map((s) => s.mood)).toEqual(["search", "combo", "proud", "calm"]);
    for (let i = 1; i < ORBIT_MOODS.length; i++) expect(ORBIT_MOODS[i].at - ORBIT_MOODS[i - 1].at).toBeGreaterThanOrEqual(MOOD_BLEND);
    // the engine's blend (4.5/s): 95 % of the way in about 0.67 s
    expect(MOOD_BLEND).toBeGreaterThan(0.6); expect(MOOD_BLEND).toBeLessThan(0.7);
  });

  it("each in its part of the trip: Search as he peeks, Combo as he swings, Proud as he arrives in front, Calm for the idle", () => {
    const at = Object.fromEntries(ORBIT_MOODS.map((s) => [s.mood, s.at]));
    expect(at.search).toBe(HERO_TIMES.peekAt);
    expect(at.search + MOOD_BLEND).toBeLessThanOrEqual(HERO_TIMES.tripAt);   // fully searching before he swings
    expect(at.combo).toBe(HERO_TIMES.tripAt);
    for (const { g } of ALL) expect(moodsFor(g.trip.swapAt)).toEqual(ORBIT_MOODS);   // the planned trips keep the schedule
    for (const { g } of ALL) expect(at.proud).toBeGreaterThanOrEqual(g.trip.swapAt);   // proud once he is in front
    expect(at.proud + MOOD_BLEND).toBeLessThanOrEqual(HERO_TIMES.tripEnd);   // fully proud as he arrives
    expect(at.calm).toBeGreaterThanOrEqual(HERO_TIMES.tripEnd);
    expect(at.calm).toBeLessThanOrEqual(HERO_TIMES.end);   // the idle is Calm (and a skipped intro is too)
    expect(moodAt(0)).toBe("calm"); expect(moodAt(HERO_TIMES.peekAt + 0.3)).toBe("search"); expect(moodAt(HERO_TIMES.tripAt + 0.5)).toBe("combo");
    expect(moodAt(ORBIT_MOODS[2].at + 0.5)).toBe("proud"); expect(moodAt(HERO_TIMES.end)).toBe("calm"); expect(moodAt(1e6)).toBe("calm");
  });

  it("a late swap (a trip from where he really is) moves Proud to it, and Calm after it: still no two blends stacked", () => {
    for (let swap = start; swap <= start + dur; swap += 0.05) {
      const ms = moodsFor(swap);
      expect(ms.map((s) => s.mood)).toEqual(["search", "combo", "proud", "calm"]);
      expect(ms[2].at).toBeGreaterThanOrEqual(swap); expect(ms[2].at).toBeGreaterThanOrEqual(ORBIT_MOODS[2].at);
      for (let i = 1; i < ms.length; i++) expect(ms[i].at - ms[i - 1].at).toBeGreaterThanOrEqual(MOOD_BLEND);
      expect(moodAt(swap - 0.01, swap)).not.toBe("proud");
    }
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
