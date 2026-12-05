import { describe, expect, it } from "vitest";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
import { HERO_CARDS_DESKTOP, HERO_CARDS_PHONE, HERO_TIMES, cardMotion, heroFrame, landsAt, restTransform, type HeroCard } from "./hero-timeline";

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
  it("are the board's five on desktop and three on phones", () => {
    expect(HERO_CARDS_DESKTOP.map((c) => c.id).sort()).toEqual(["answer-a", "answer-b", "cut-line", "test-chip", "tripped-card"]);
    expect(HERO_CARDS_PHONE.map((c) => c.id)).toEqual(["test-chip", "answer-a", "cut-line"]);
  });
});

describe("heroFrame", () => {
  for (const [name, cards] of [["desktop", HERO_CARDS_DESKTOP], ["phone", HERO_CARDS_PHONE]] as const) {
    it(`${name}: at 0 s every card is off its rect and the screen is dark`, () => {
      const f = heroFrame(0, cards, rects);
      expect(f.screenOn).toBe(false);
      expect(f.orbit).toBe("inside");
      expect(f.cards).toHaveLength(cards.length);
      for (const c of f.cards) expect(c.transform).not.toBe(restTransform(rectOf(c.id)));
    });

    it(`${name}: at 2.2 s every card sits exactly on its rect and the screen is on`, () => {
      const f = heroFrame(HERO_TIMES.snapEnd, cards, rects);
      expect(HERO_TIMES.snapEnd).toBe(2.4);   // stretched from 2.2 for the smoother push (Liam, 5 Dec)
      expect(f.screenOn).toBe(true);
      for (const c of f.cards) expect(c.transform).toBe(restTransform(rectOf(c.id)));
    });

    it(`${name}: cards land in delay order, all inside the snap (0.6–2.4 s)`, () => {
      const byDelay = [...cards].sort((a, b) => a.delay - b.delay);
      const lands = byDelay.map((c) => landing(c, cards));
      for (let i = 1; i < lands.length; i++) expect(lands[i]).toBeGreaterThan(lands[i - 1]);
      expect(byDelay[0].delay).toBeGreaterThanOrEqual(0.6);
      expect(Math.max(...lands)).toBeLessThanOrEqual(HERO_TIMES.snapEnd + 1e-9);
    });

    it(`${name}: the screen comes on as the first card (the test chip) lands`, () => {
      const first = [...cards].sort((a, b) => a.delay - b.delay)[0];
      expect(first.id).toBe("test-chip");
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

  it("Orbit is inside until the snap ends (2.4 s), leaving until 4.2 s, then outside", () => {
    expect(HERO_TIMES.out).toBe(4.2);
    expect(heroFrame(2.39, HERO_CARDS_DESKTOP, rects).orbit).toBe("inside");
    expect(heroFrame(2.4, HERO_CARDS_DESKTOP, rects).orbit).toBe("leaving");
    expect(heroFrame(3.2, HERO_CARDS_DESKTOP, rects).orbit).toBe("leaving");
    expect(heroFrame(4.2, HERO_CARDS_DESKTOP, rects).orbit).toBe("outside");
    expect(heroFrame(60, HERO_CARDS_DESKTOP, rects).orbit).toBe("outside");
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

describe("Orbit's way out of the glass", () => {
  it("the glass lets him go over an eased moment, not a cut", () => {
    const c = (t: number) => heroFrame(t, HERO_CARDS_DESKTOP, rects).orbitClip;
    expect(c(HERO_TIMES.snapEnd - 0.01)).toBe(0);
    expect(c(HERO_TIMES.snapEnd + HERO_TIMES.release)).toBe(1);
    const s = range(HERO_TIMES.snapEnd, HERO_TIMES.snapEnd + HERO_TIMES.release, 0.005).map(c);
    for (let k = 1; k < s.length; k++) expect(s[k]).toBeGreaterThanOrEqual(s[k - 1]);
    expect(s[1] - s[0]).toBeLessThan(0.01);                // eases in
    expect(s[s.length - 1] - s[s.length - 2]).toBeLessThan(0.01);   // and out
  });
});
