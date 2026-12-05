import { describe, expect, it } from "vitest";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
import { figureCovered, orbitGeometry, type HeroBoxes } from "./hero-orbit";
import { HERO_CARDS_DESKTOP, HERO_CARDS_PHONE, HERO_TIMES, attachAt, cardMotion, heroFrame, landsAt, restTransform, type ScreenRect } from "./hero-timeline";
import { TURN_FROM, faceTime, introPose, lerpPose, turnEnd, turnPose, turnProgress } from "./hero-turn";
import { GLASS_LAYER, glassFacing, glassOpacity, projectGlass } from "./phone3d";

const RECTS: readonly ScreenRect[] = rects;
/** the hero's boxes at Liam's five sizes (page px; measured headless), as hero-orbit.test.ts */
const SIZES = [
  { vw: 1280, vh: 720, layout: "desktop", sy: 0, w: 1280, stage: { x: 568.88, y: 133.33, w: 632.88, h: 1066.66 }, box: { x: 266.66, y: 177.77, w: 800, h: 693.33 } },
  { vw: 1440, vh: 900, layout: "desktop", sy: 0, w: 1440, stage: { x: 640, y: 150, w: 712, h: 1200 }, box: { x: 300, y: 200, w: 900, h: 780 } },
  { vw: 1920, vh: 1080, layout: "desktop", sy: 0, w: 1920, stage: { x: 853.33, y: 200, w: 949.33, h: 1600 }, box: { x: 400, y: 266.66, w: 1200, h: 1040 } },
  { vw: 390, vh: 844, layout: "phone", sy: 428.59, w: 390, stage: { x: 0, y: 558.59, w: 390, h: 650 }, box: { x: 0, y: 338.59, w: 390, h: 420 } },
  { vw: 430, vh: 932, layout: "phone", sy: 472.5, w: 430, stage: { x: 0, y: 615.83, w: 430, h: 716.66 }, box: { x: 0, y: 373.28, w: 430, h: 463.06 } },
] as const;
const ALL = SIZES.map((m) => {
  const rel = (b: { x: number; y: number; w: number; h: number }) => ({ ...b, y: b.y - m.sy });
  const b: HeroBoxes = { layout: m.layout, u: m.w / (m.layout === "phone" ? 390 : 1440), stage: rel(m.stage), box: rel(m.box), view: { x: 0, y: -m.sy, w: m.vw, h: m.vh } };
  const cards = m.layout === "phone" ? HERO_CARDS_PHONE : HERO_CARDS_DESKTOP;
  return { name: `${m.vw}x${m.vh}`, layout: m.layout, b, g: orbitGeometry(b), cards };
});
const T0 = HERO_TIMES.turnAt, T1 = turnEnd();
const keys = ["yaw", "pitch", "roll", "x", "y", "scale"] as const;

describe("the phone turns from its back to face us", () => {
  it.each(ALL)("$name: it starts with its back to us, three-quarters round, already drifting", ({ g, b, layout }) => {
    const p0 = turnPose(0, g.rest, b.u, layout);
    expect(p0.yaw).toBeGreaterThanOrEqual(145); expect(p0.yaw).toBeLessThanOrEqual(160);
    expect(Math.abs(TURN_FROM[layout].pitch)).toBeGreaterThan(0); expect(Math.abs(TURN_FROM[layout].roll)).toBeGreaterThan(0);
    expect(glassFacing(p0, g.view)).toBeLessThan(-0.5);   // its back faces us
    // alive before the turn: it moves (a drift), slowly
    const a = turnPose(0.2, g.rest, b.u, layout), c = turnPose(0.4, g.rest, b.u, layout);
    expect(Math.abs(c.yaw - a.yaw) + Math.abs(c.y - a.y)).toBeGreaterThan(0.05);
    expect(Math.abs(c.yaw - a.yaw)).toBeLessThan(3);
  });

  it.each(ALL)("$name: one continuous turn, eased at both ends, one soft overshoot, ending exactly at its rest pose", ({ g, b, layout }) => {
    expect(HERO_TIMES.turn).toBeGreaterThanOrEqual(1.2); expect(HERO_TIMES.turn).toBeLessThanOrEqual(1.8);
    const dt = 0.001;
    let prev = turnPose(0, g.rest, b.u, layout), maxStep = 0;
    for (let t = dt; t <= T1 + 0.5; t += dt) {
      const p = turnPose(t, g.rest, b.u, layout);
      maxStep = Math.max(maxStep, Math.abs(p.yaw - prev.yaw));
      for (const k of keys) expect(Math.abs(p[k] - prev[k])).toBeLessThan(k === "yaw" ? 0.5 : k === "y" || k === "x" ? 1 : 0.1);   // no jump
      prev = p;
    }
    // eased: the turn's progress starts and ends at rest (no speed), with no linear stretch (its speed always changing)
    const v = (t: number) => (turnProgress(t + dt) - turnProgress(t)) / dt;
    expect(v(T0)).toBeLessThan(1e-3); expect(Math.abs(v(T1 - dt))).toBeLessThan(1e-2);
    for (let t = T0 + 0.05; t < T1 - 0.05; t += 0.01) expect(Math.abs(v(t + 0.01) - v(t))).toBeGreaterThan(1e-5);
    // one overshoot: past its rest yaw once, then back to it without crossing again
    let crossings = 0, last = Math.sign(turnPose(T0, g.rest, b.u, layout).yaw - g.rest.yaw);
    let most = 0;
    for (let t = T0; t < T1; t += dt) {
      const d = turnPose(t, g.rest, b.u, layout).yaw - g.rest.yaw, sg = Math.abs(d) < 1e-6 ? 0 : Math.sign(d);
      if (sg !== 0 && sg !== last) { crossings++; last = sg; }
      if (crossings === 1) most = Math.max(most, Math.abs(d));
    }
    expect(crossings).toBe(1);
    expect(most).toBeGreaterThan(1); expect(most).toBeLessThan(8);   // soft: a few degrees
    // at rest from its end on: exactly its rest pose
    for (const t of [T1, T1 + 0.001, HERO_TIMES.end, 99]) expect(turnPose(t, g.rest, b.u, layout)).toEqual(g.rest);
  });

  it.each(ALL)("$name: its screen is hidden while its back faces us, and eases in as the glass comes round", ({ g, b, layout }) => {
    const face = faceTime(g.rest, g.view, b.u, layout);
    expect(face).toBeGreaterThan(T0); expect(face).toBeLessThan(T1);
    let prev = 0;
    for (let t = 0; t <= T1 + 0.2; t += 0.001) {
      const p = turnPose(t, g.rest, b.u, layout), o = glassOpacity(p, g.view);
      if (glassFacing(p, g.view) <= 0) expect(o).toBe(0);
      if (t < face) expect(o).toBe(0);
      expect(Math.abs(o - prev)).toBeLessThan(0.02);   // never a pop
      prev = o;
    }
    expect(glassOpacity(g.rest, g.view)).toBe(1);
  });
});

describe("the cards snap in as it turns", () => {
  it.each(ALL)("$name: no card leaves before the glass faces us, and none lands before; landings overlap the turn's end", ({ g, b, layout, cards }) => {
    const face = faceTime(g.rest, g.view, b.u, layout);
    for (const c of cards) { expect(c.delay).toBeGreaterThanOrEqual(face); expect(landsAt(c)).toBeGreaterThan(face); }
    expect(Math.min(...cards.map(landsAt))).toBeLessThan(T1);   // the first lands on the still-turning glass
  });

  it.each(ALL)("$name: a card floats in the room, then its flight carries it onto the turning glass with no jump", ({ g, b, layout, cards }) => {
    cards.forEach((c, i) => {
      const r = RECTS.find((x) => x.id === c.id)!;
      expect(attachAt(c.delay + HERO_TIMES.windUp - 0.001, c)).toBe(0);
      expect(attachAt(landsAt(c), c)).toBe(1);
      // where its top-left shows on screen: its pose in the plane between the room and the glass
      const at = (t: number) => {
        const m = cardMotion(t, c, i, r), a = attachAt(t, c), pose = introPose(t, g.rest, b.u, layout, cards, RECTS);
        return projectGlass(lerpPose(g.rest, pose, a), g.view, GLASS_LAYER.app.x + m.x, GLASS_LAYER.app.y + m.y);
      };
      let prev = at(c.delay - 0.05), most = 0;
      for (let t = c.delay - 0.05 + 0.001; t <= landsAt(c) + 0.3; t += 0.001) {
        const p = at(t); most = Math.max(most, Math.hypot(p.x - prev.x, p.y - prev.y)); prev = p;
      }
      expect(most).toBeLessThan(6 * b.u);   // under 6 px a millisecond (its flight at full speed): never a jump
    });
  });

  it.each(ALL)("$name: the scroll-skip end state is unchanged: every card on its rect, the screen on, the phone at rest", ({ g, b, layout, cards }) => {
    const f = heroFrame(HERO_TIMES.end, cards, RECTS);
    expect(f.screenOn).toBe(true); expect(f.orbit).toBe("front"); expect(f.orbitMove).toBe("rest"); expect(f.orbitShown).toBe(1);
    for (const c of f.cards) {
      expect(c.transform).toBe(restTransform(RECTS.find((x) => x.id === c.id)!));
      expect(c.attach).toBe(1); expect(c.opacity).toBe(0); expect(c.landed).toBe(true);
    }
    for (const v of Object.values(f.nudge)) expect(Math.abs(v)).toBeLessThan(1e-6);   // the landings' nudges long faded
    const end = introPose(HERO_TIMES.end, g.rest, b.u, layout, cards, RECTS);
    for (const k of keys) expect(end[k]).toBeCloseTo(g.rest[k], 6);
  });
});

describe("Orbit stays hidden while the phone turns", () => {
  it.each(ALL)("$name: never shown before the phone's body covers his hidden spot, and covered from then until his peek", ({ g, b, layout, cards }) => {
    for (let t = 0; t < HERO_TIMES.orbitAt; t += 0.01) expect(heroFrame(t, cards, RECTS).orbitShown).toBe(0);
    expect(HERO_TIMES.orbitAt).toBeGreaterThanOrEqual(T1);
    expect(HERO_TIMES.orbitAt + HERO_TIMES.orbitIn).toBeLessThanOrEqual(HERO_TIMES.peekAt);
    for (let t = HERO_TIMES.orbitAt; t <= HERO_TIMES.peekAt; t += 0.005) {
      const pose = introPose(t, g.rest, b.u, layout, cards, RECTS);
      expect(figureCovered(g.hidden, g.outline(pose))).toBe(true);
    }
  });
});
