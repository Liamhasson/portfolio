import { describe, expect, it } from "vitest";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
// the app's own springs (the snapshot, never modified): the cards land on Orbit's "arrive" spring
import { SPRINGS, springAt as appSpringAt } from "../../../../public/case-studies/orbit/app/js/springs.js";
import { ARRIVE, HERO_CARDS_DESKTOP, HERO_CARDS_PHONE, HERO_TIMES, heroFrame, restTransform, springAt, type HeroCard } from "./hero-timeline";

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

  it("land on Orbit's own arrive spring (js/springs.js)", () => {
    expect(ARRIVE).toEqual(SPRINGS.arrive);
    for (const t of [0, 0.05, 0.12, 0.2, 0.33, 0.5]) expect(springAt(t, ARRIVE, 0, 1)).toBeCloseTo(appSpringAt(t, SPRINGS.arrive, 0, 1), 12);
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
      expect(HERO_TIMES.snapEnd).toBe(2.2);
      expect(f.screenOn).toBe(true);
      for (const c of f.cards) expect(c.transform).toBe(restTransform(rectOf(c.id)));
    });

    it(`${name}: cards land in delay order, all inside the snap (0.6–2.2 s)`, () => {
      const byDelay = [...cards].sort((a, b) => a.delay - b.delay);
      const lands = byDelay.map((c) => landing(c, cards));
      for (let i = 1; i < lands.length; i++) expect(lands[i]).toBeGreaterThan(lands[i - 1]);
      expect(byDelay[0].delay).toBeGreaterThanOrEqual(0.6);
      expect(Math.max(...lands)).toBeLessThanOrEqual(2.2 + 1e-9);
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

  it("Orbit is inside until 2.2 s, leaving until 4 s, then outside", () => {
    expect(heroFrame(2.19, HERO_CARDS_DESKTOP, rects).orbit).toBe("inside");
    expect(heroFrame(2.2, HERO_CARDS_DESKTOP, rects).orbit).toBe("leaving");
    expect(heroFrame(3.2, HERO_CARDS_DESKTOP, rects).orbit).toBe("leaving");
    expect(heroFrame(4, HERO_CARDS_DESKTOP, rects).orbit).toBe("outside");
    expect(heroFrame(60, HERO_CARDS_DESKTOP, rects).orbit).toBe("outside");
  });

  it("is pure: the same moment gives the same frame", () => {
    expect(heroFrame(1.37, HERO_CARDS_DESKTOP, rects)).toEqual(heroFrame(1.37, HERO_CARDS_DESKTOP, rects));
  });
});
