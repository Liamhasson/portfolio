import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
import { HERO_CARDS_DESKTOP, HERO_CARDS_PHONE, HERO_TIMES, cardMotion, heroFrame, landsAt, restTransform, type HeroCard, glassFillGrid } from "./hero-timeline";
import { ORBIT_TRIP } from "./hero-orbit";

const rectOf = (id: string) => rects.find((r) => r.id === id)!;
const landing = (card: HeroCard, cards: readonly HeroCard[]) => {
  // the first moment (10 ms steps) from which the card stays exactly on its rect
  let at = Infinity;
  for (let t = 4.5; t >= 0; t -= 0.01) {
    const c = heroFrame(t, cards, rects).cards.find((x) => x.id === card.id)!;
    if (c.transform !== restTransform(rectOf(card.id))) break;
    at = t;
  }
  return at;
};

describe("the hero's cards", () => {
  it("are Today's own pieces: four on desktop, three on phones (Liam, 5 Dec)", () => {
    expect(HERO_CARDS_DESKTOP.map((c) => c.id)).toEqual(["title", "class-card", "test-chip", "path-card"]);
    expect(HERO_CARDS_PHONE.map((c) => c.id)).toEqual(["class-card", "test-chip", "path-card"]);
  });

  it("each lands on a rect that is on the shown screen, whose words are the app's own (the snapshot)", () => {
    const js = path.resolve(__dirname, "../../../../public/case-studies/orbit/app/js");
    const source = ["flow.js", "lessons/catalog.js", "lessons/uk-history.js"].map((f) => fs.readFileSync(path.join(js, f), "utf8")).join("\n").toLowerCase();
    const date = /\b(mon|tue|wed|thu|fri|sat|sun) \d{1,2} (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/gi;   // her test date, from her state
    for (const c of [...HERO_CARDS_DESKTOP, ...HERO_CARDS_PHONE]) {
      const r = rectOf(c.id) as (typeof rects)[number] & { parts: string[] };
      expect(r.onScreen, c.id).toBe(true);
      expect(r.parts.join(" "), c.id).toBe(r.text);
      for (const part of r.parts)
        for (const bit of part.replace(date, "").split("·").map((b) => b.trim()).filter(Boolean))
          expect(source, `${c.id}: "${bit}"`).toContain(bit.toLowerCase());
    }
    // the app sets a first test date a month from the day it runs: the hero loop was recorded on 6 Dec 2026 (round 4)
    expect(rectOf("test-chip").text).toBe("Life in the UK Test · Tue 5 Jan");
    expect(rectOf("class-card").parts).toEqual(["YOUR FIRST CLASS", "A long and illustrious history", "AD 43 to 1215, as one timeline · 10 min", "Start"]);
  });
});

describe("heroFrame", () => {
  for (const [name, cards] of [["desktop", HERO_CARDS_DESKTOP], ["phone", HERO_CARDS_PHONE]] as const) {
    it(`${name}: at 0 s every card is off its rect and the screen is dark`, () => {
      const f = heroFrame(0, cards, rects);
      expect(f.screenOn).toBe(false);
      expect(f.orbit).toBe("behind");
      expect(f.cards).toHaveLength(cards.length);
      for (const c of f.cards) expect(c.transform).not.toBe(restTransform(rectOf(c.id)));
    });

    it(`${name}: at the snap's end every card sits exactly on its rect and the screen is on`, () => {
      const f = heroFrame(HERO_TIMES.snapEnd, cards, rects);
      expect(HERO_TIMES.snapEnd).toBe(2.9);   // 2.4, later by the phone's turn (Liam, round 4)
      expect(f.screenOn).toBe(true);
      for (const c of f.cards) expect(c.transform).toBe(restTransform(rectOf(c.id)));
    });

    it(`${name}: cards land in delay order, all inside the snap (1.1–2.9 s)`, () => {
      const byDelay = [...cards].sort((a, b) => a.delay - b.delay);
      const lands = byDelay.map((c) => landing(c, cards));
      for (let i = 1; i < lands.length; i++) expect(lands[i]).toBeGreaterThan(lands[i - 1]);
      expect(byDelay[0].delay).toBeGreaterThanOrEqual(HERO_TIMES.snapStart);
      expect(Math.max(...lands)).toBeLessThanOrEqual(HERO_TIMES.snapEnd + 1e-9);
    });

    it(`${name}: the screen comes on as the first card lands`, () => {
      const first = [...cards].sort((a, b) => a.delay - b.delay)[0];
      const at = landing(first, cards);
      expect(heroFrame(at - 0.02, cards, rects).screenOn).toBe(false);
      expect(heroFrame(at, cards, rects).screenOn).toBe(true);
    });
  }

  it("each card is seen while it flies, then fades into the glass after landing", () => {
    const f = heroFrame(0.6, HERO_CARDS_DESKTOP, rects);
    for (const c of f.cards) expect(c.opacity).toBe(1);
    const end = heroFrame(HERO_TIMES.end, HERO_CARDS_DESKTOP, rects);
    for (const c of end.cards) expect(c.opacity).toBe(0);
  });

  it("Orbit is behind the phone, peeks out, swings around it, then rests in front (never inside the glass)", () => {
    const at = (t: number) => heroFrame(t, HERO_CARDS_DESKTOP, rects);
    expect(at(0).orbit).toBe("behind");
    expect(at(0).orbitMove).toBe("hidden");
    expect(at(HERO_TIMES.peekAt - 0.01).orbit).toBe("behind");
    expect(at(HERO_TIMES.peekAt).orbitMove).toBe("peek");
    expect(at(HERO_TIMES.peekAt).orbit).toBe("peeking");
    expect(at(HERO_TIMES.tripAt).orbitMove).toBe("trip");
    expect(at(HERO_TIMES.tripAt).orbit).toBe("orbiting");
    expect(at(HERO_TIMES.tripEnd).orbitMove).toBe("rest");
    expect(at(HERO_TIMES.tripEnd).orbit).toBe("front");
    expect(HERO_TIMES.peekAt).toBeGreaterThan(HERO_TIMES.orbitAt + HERO_TIMES.orbitIn);   // he is there (behind) before he peeks
    // the trip is hero-orbit.ts's, and the idle starts once he has arrived
    expect(HERO_TIMES.tripAt).toBe(ORBIT_TRIP.start);
    expect(HERO_TIMES.tripEnd).toBeCloseTo(ORBIT_TRIP.start + ORBIT_TRIP.dur, 9);
    expect(HERO_TIMES.end).toBeGreaterThanOrEqual(HERO_TIMES.tripEnd);
    for (let t = 0; t < 7; t += 0.01) expect(["behind", "peeking", "orbiting", "front"]).toContain(at(t).orbit);
    expect(heroFrame(60, HERO_CARDS_DESKTOP, rects).orbit).toBe("front");
  });

  it("is pure: the same moment gives the same frame", () => {
    expect(heroFrame(1.37, HERO_CARDS_DESKTOP, rects)).toEqual(heroFrame(1.37, HERO_CARDS_DESKTOP, rects));
  });
});

// ---------- the motion (Liam, 5 Dec): the cards float, then get pushed in; the phone takes each landing ----------
type V3 = [number, number, number];
const ALL = [["desktop", HERO_CARDS_DESKTOP], ["phone", HERO_CARDS_PHONE]] as const;
const pos = (t: number, c: HeroCard, i: number): V3 => { const m = cardMotion(t, c, i, rectOf(c.id)); return [m.x, m.y, m.z]; };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: V3) => Math.hypot(...a);
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const speed = (t: number, c: HeroCard, i: number, h = 1e-3) => len(sub(pos(t + h, c, i), pos(t - h, c, i))) / (2 * h);
const vel = (t: number, c: HeroCard, i: number, h = 1e-4): V3 => sub(pos(t + h, c, i), pos(t - h, c, i)).map((d) => d / (2 * h)) as V3;
const goal = (c: HeroCard): V3 => [rectOf(c.id).x, rectOf(c.id).y, 0];
const start = (c: HeroCard): V3 => [c.from.x, c.from.y, c.from.z];
/** the card as if its turn never came: its float alone */
const floating = (c: HeroCard): HeroCard => ({ ...c, delay: 99 });
const range = (a: number, b: number, step: number) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, k) => a + k * step);

describe("the float (before a card's turn)", () => {
  for (const [name, cards] of ALL) {
    it(`${name}: each card breathes in place, a few px at most, calm, fading in from 0 s`, () => {
      cards.forEach((c, i) => {
        const dev = range(0, 8, 0.01).map((t) => len(sub(pos(t, floating(c), i), start(c))));
        expect(Math.max(...dev)).toBeGreaterThan(1);       // it moves: not fully stable
        expect(Math.max(...dev)).toBeLessThan(9);          // a few px (app px)
        expect(dev[0]).toBe(0);                            // nothing pops: it starts where it floats
        expect(Math.max(...dev.slice(0, 6))).toBeLessThan(0.05);
        const fastest = Math.max(...range(0.01, 8, 0.05).map((t) => speed(t, floating(c), i)));
        expect(fastest).toBeLessThan(15);                  // breathing, never jitter (px/s)
        // it really floats up to its turn
        const before = pos(c.delay - 0.001, c, i);
        expect(len(sub(before, start(c)))).toBeGreaterThan(0.3);
      });
    });

    it(`${name}: no two cards drift in step`, () => {
      const series = cards.map((c, i) => {
        const ys = range(1, 9, 0.02).map((t) => pos(t, floating(c), i)[1] - c.from.y);
        const m = Math.max(...ys.map(Math.abs));
        return ys.map((y) => y / m);
      });
      for (let a = 0; a < series.length; a++)
        for (let b = a + 1; b < series.length; b++)
          expect(Math.max(...series[a].map((y, k) => Math.abs(y - series[b][k])))).toBeGreaterThan(0.5);
    });
  }

  it("deeper cards drift a bit more", () => {
    const amp = (c: HeroCard, i: number) => Math.max(...range(1, 9, 0.02).map((t) => len(sub(pos(t, floating(c), i), start(c)))));
    const deep = { ...HERO_CARDS_DESKTOP[0], from: { ...HERO_CARDS_DESKTOP[0].from, z: 300 } };
    const shallow = { ...deep, from: { ...deep.from, z: 60 } };
    expect(amp(deep, 0)).toBeGreaterThan(amp(shallow, 0) * 1.3);
  });
});

describe("the push in (a card's turn)", () => {
  for (const [name, cards] of ALL) {
    it(`${name}: the flight starts from where the card floats, at the speed it floats (no jump)`, () => {
      cards.forEach((c, i) => {
        expect(len(sub(pos(c.delay + 1e-5, c, i), pos(c.delay - 1e-5, c, i)))).toBeLessThan(0.01);
        expect(len(sub(vel(c.delay + 2e-4, c, i), vel(c.delay - 2e-4, c, i)))).toBeLessThan(1);
      });
    });

    it(`${name}: it eases in: nearly still as its turn starts, fast in mid-flight`, () => {
      cards.forEach((c, i) => {
        const peak = Math.max(...range(c.delay, landsAt(c), 0.005).map((t) => speed(t, c, i)));
        expect(peak).toBeGreaterThan(500);
        expect(speed(c.delay + 0.005, c, i)).toBeLessThan(0.05 * peak);
      });
    });

    it(`${name}: a small wind-up first: it eases back a few px, a hair smaller`, () => {
      cards.forEach((c, i) => {
        const n = (v: V3) => v.map((x) => x / len(v)) as V3;
        const away = n(sub(start(c), goal(c)));
        const e = (t: number) => dot(sub(pos(t, c, i), goal(c)), away);
        const back = Math.max(...range(c.delay, c.delay + HERO_TIMES.windUp, 0.005).map(e)) - e(c.delay);
        expect(back).toBeGreaterThan(3);
        expect(back).toBeLessThan(14);
        const smallest = Math.min(...range(c.delay, landsAt(c), 0.005).map((t) => cardMotion(t, c, i, rectOf(c.id)).scale));
        expect(smallest).toBeLessThan(1);
        expect(smallest).toBeGreaterThan(0.95);
      });
    });

    it(`${name}: one soft overshoot on landing, then settled, no second bounce`, () => {
      cards.forEach((c, i) => {
        const travel = len(sub(start(c), goal(c)));
        const away = sub(start(c), goal(c)).map((x) => x / travel) as V3;
        const e = range(c.delay, landsAt(c) - 1e-4, 0.002).map((t) => dot(sub(pos(t, c, i), goal(c)), away));
        let flips = 0;
        for (let k = 1; k < e.length; k++) if (Math.sign(e[k]) !== Math.sign(e[k - 1])) flips++;
        expect(flips).toBe(1);                              // past the glass once, and back
        expect(Math.min(...e)).toBeLessThan(0);
        expect(-Math.min(...e)).toBeLessThan(0.05 * travel);  // modest
        expect(len(sub(pos(landsAt(c) - 0.03, c, i), goal(c)))).toBeLessThan(0.01 * travel);
        expect(pos(landsAt(c), c, i)).toEqual(goal(c));
      });
    });
  }
});

describe("the phone takes each landing", () => {
  const f = (t: number) => heroFrame(t, HERO_CARDS_DESKTOP, rects).nudge;
  const size = (n: ReturnType<typeof f>) => Math.max(Math.abs(n.x), Math.abs(n.y), Math.abs(n.yaw), Math.abs(n.pitch));

  it("is still until the first card reaches the glass", () => {
    for (const t of range(0, landsAt(HERO_CARDS_DESKTOP[0]) - 0.25, 0.01)) expect(size(f(t))).toBe(0);
  });

  it("gets a small eased nudge, a degree or less and a few px, then returns to rest", () => {
    const all = range(0, HERO_TIMES.end + 1, 0.005).map(f);
    expect(Math.max(...all.map(size))).toBeGreaterThan(0.5);
    for (const n of all) { expect(Math.abs(n.yaw)).toBeLessThanOrEqual(1); expect(Math.abs(n.pitch)).toBeLessThanOrEqual(1); expect(Math.hypot(n.x, n.y)).toBeLessThan(8); }
    for (let k = 1; k < all.length; k++) expect(Math.abs(all[k].x - all[k - 1].x)).toBeLessThan(0.25);   // continuous
    const first = all.findIndex((n) => size(n) > 0);
    expect(size(all[first])).toBeLessThan(0.01);           // eased in: it starts at rest, no kick
    expect(size(f(HERO_TIMES.end))).toBeLessThan(1e-3);
    expect(size(f(HERO_TIMES.end + 1))).toBeLessThan(1e-6);
  });
});

describe("a card hands over to the screen", () => {
  it("is landed (its piece on the screen shows) from its landing on, never before", () => {
    HERO_CARDS_DESKTOP.forEach((c, i) => {
      expect(heroFrame(landsAt(c) - 0.01, HERO_CARDS_DESKTOP, rects).cards[i].landed).toBe(false);
      expect(heroFrame(landsAt(c), HERO_CARDS_DESKTOP, rects).cards[i].landed).toBe(true);
      expect(heroFrame(landsAt(c), HERO_CARDS_DESKTOP, rects).cards[i].opacity).toBe(1);   // it is still all there as the piece appears under it
    });
  });
});

describe("glassFillGrid: the glass's margins, from the loop averaged into cells", () => {
  const glass = { width: 441.307, height: 937.778, app: { x: 25.654, y: 66.196, width: 390, height: 844 } };
  const g = glassFillGrid(glass, { width: 780, height: 1688 });
  it("averages by halving (each step after the first an exact 2x2 box average) to cells of about 16 app px", () => {
    expect(780 / 2 - g.steps[0].w).toBeGreaterThanOrEqual(0); expect(780 / 2 - g.steps[0].w).toBeLessThan(16);
    expect(1688 / 2 - g.steps[0].h).toBeGreaterThanOrEqual(0); expect(1688 / 2 - g.steps[0].h).toBeLessThan(16);
    for (let i = 1; i < g.steps.length; i++) expect(g.steps[i]).toEqual({ w: g.steps[i - 1].w / 2, h: g.steps[i - 1].h / 2 });
    expect(g.cells).toEqual(g.steps.at(-1));
    expect(g.cw).toBeGreaterThan(12); expect(g.cw).toBeLessThan(20);
    expect(g.ch).toBeGreaterThan(12); expect(g.ch).toBeLessThan(20);
    expect(g.cw * g.cells.w).toBeCloseTo(390, 6); expect(g.ch * g.cells.h).toBeCloseTo(844, 6);
  });
  it("lays the cells exactly on the app, and its carried-out edges reach past every edge of the glass", () => {
    expect(g.at.x + g.pad.left * g.cw).toBeCloseTo(glass.app.x, 6);
    expect(g.at.y + g.pad.top * g.ch).toBeCloseTo(glass.app.y, 6);
    expect(g.grid).toEqual({ w: g.cells.w + g.pad.left + g.pad.right, h: g.cells.h + g.pad.top + g.pad.bottom });
    // a smooth draw reads a cell past its last: a cell and a half beyond the glass on every side
    expect(g.at.x).toBeLessThanOrEqual(-1.5 * g.cw);
    expect(g.at.y).toBeLessThanOrEqual(-1.5 * g.ch);
    expect(g.at.x + g.grid.w * g.cw).toBeGreaterThanOrEqual(glass.width + 1.5 * g.cw);
    expect(g.at.y + g.grid.h * g.ch).toBeGreaterThanOrEqual(glass.height + 1.5 * g.ch);
  });
});

describe("the cards against the swell loop", () => {
  it("every card has landed and faded into the loop while it still holds Today at rest (1.5 s before Start, orbit-clip.mjs)", () => {
    const TODAY_HOLD = 1.5;   // the loop starts on Today at rest and taps Start 1.5 s in (the class's swell follows)
    for (const cards of [HERO_CARDS_DESKTOP, HERO_CARDS_PHONE]) {
      const first = Math.min(...cards.map(landsAt)), last = Math.max(...cards.map(landsAt));
      // the loop starts at the first landing (the screen comes on); the last card has faded by last + fade
      expect(last + HERO_TIMES.fade - first).toBeLessThan(TODAY_HOLD);
    }
  });
});
