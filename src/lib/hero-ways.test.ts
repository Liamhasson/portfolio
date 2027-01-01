import { afterEach, describe, expect, it } from "vitest";
import { BEATS } from "@/three/sand/story-timeline";
import { KIND, facesOf } from "./hero-things";
import { frameOn, placeOn, TIMES, apart, formed, lids, turned, ways } from "./hero-ways";

describe("the hero's sand as the things I build", () => {
  afterEach(() => { Object.assign(ways, { on: false, k: 0, q: 0 }); });
  it("stands where the page says, whatever the height of the canvas the sand is drawn on (a phone's browser bars)", () => {
    for (const canvas of [695, 874]) {
      const f = frameOn([201, 320], [90, 90], [402, canvas]), at = placeOn(f, [402, canvas]);
      expect(at[0]).toBeCloseTo(201); expect(at[1]).toBeCloseTo(320); expect((f[3] * canvas) / 2).toBeCloseTo(90);
    }
  });
  it("is whole at the top and let go before the ball is done", () => {
    expect(apart(0)).toBe(0);
    expect(TIMES.apart[1]).toBeLessThan((BEATS.compact[0] + BEATS.compact[1]) / 2);
    expect(apart(TIMES.apart[1])).toBe(1);
  });
  it("breaks only one way as the page scrolls down", () => {
    let was = -1; for (let s = 0; s < 1; s += 0.01) { const q = apart(s); expect(q).toBeGreaterThanOrEqual(was); was = q; }
  });
  it("goes round all four in under half a minute, each long enough to read", () => { expect(4 * (TIMES.turn + TIMES.stay)).toBeLessThan(26); expect(TIMES.stay - TIMES.leaves).toBeGreaterThan(3.5); });
  it("is nobody's while the hero is not this one, or once broken", () => {
    ways.k = 1; expect(formed()).toBe(0);
    ways.on = true; expect(formed()).toBe(1); ways.q = 1; expect(formed()).toBe(0);
  });
  it("turns once round itself, and faces you as it lands", () => {
    expect(turned(KIND.solid, 0)).toBe(0); expect(turned(KIND.solid, TIMES.round)).toBeCloseTo(Math.PI * 2);
    expect(turned(KIND.mark, 5)).toBe(0); expect(turned(KIND.film, 5)).toBe(0);
  });
  it("Orbit looks at you first, spins all the way round within his turn, and never jumps", () => {
    expect(turned(KIND.orbit, 0.7)).toBe(0); expect(turned(KIND.orbit, TIMES.stay + 0.2)).toBeCloseTo(Math.PI * 2, 2);
    let was = 0; for (let t = 0; t < 15; t += 1 / 60) { const a = turned(KIND.orbit, t); expect(a - was).toBeGreaterThanOrEqual(-1e-9); expect(a - was).toBeLessThan(0.2); was = a; }
  });
  it("blinks, and is open otherwise", () => { expect(lids(1)).toBe(1); expect(lids(2.68)).toBeLessThan(0.05); expect(lids(-1)).toBe(1); });
  it("cuts a picture out with thickness: fronts, backs, and sides only where it ends", () => {
    const data = new Uint8ClampedArray(3 * 1 * 4); data[3] = data[7] = 255;   // two cells side by side, then nothing
    const { flat, sides } = facesOf({ w: 3, h: 1, data });
    expect(flat).toHaveLength(4); expect(sides).toHaveLength(6);
  });
});
