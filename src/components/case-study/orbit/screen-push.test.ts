import { describe, expect, test } from "vitest";
import { AWAY, isResting, place, push, pushAt, target, type Push } from "./screen-push";

const run = (p: Push, on: number, s: number, each?: (p: Push) => void) => { for (let i = 0; i < s * 60; i++) { p = push(p, on, 1 / 60); each?.(p); } return p; };

describe("the phone's next screen", () => {
  test("forward: it comes in from the right over the one before, one way only, and is in place within 0.6 seconds", () => {
    let was = 1;
    const end = run(pushAt(0), 1, 0.6, (p) => {
      const x = place(p, 1)!.x, below = place(p, 0);
      expect(x).toBeLessThanOrEqual(was); was = x;
      if (below) { expect(below.x).toBeCloseTo(-AWAY * (1 - x), 9); expect(below.dim).toBeGreaterThan(0); }
      expect(place(p, 2)).toBeNull();
    });
    expect(end).toEqual(pushAt(1));
  });
  test("back: it slides off to the right and the one before is there again", () => {
    const mid = run(pushAt(2), 1, 0.1);
    expect([mid.under, mid.over]).toEqual([1, 2]);
    expect(place(mid, 2)!.x).toBeGreaterThan(0);
    expect(run(mid, 1, 0.8)).toEqual(pushAt(1));
  });
  test("past three solutions at once is one push", () => {
    const mid = run(pushAt(0), 3, 0.1);
    expect([mid.under, mid.over]).toEqual([0, 3]);
    expect(run(mid, 3, 0.8)).toEqual(pushAt(3));
  });
  test("turned back midway it goes back; sent further midway it lands first, then goes on", () => {
    const mid = run(pushAt(0), 1, 0.12);
    expect(target(push(mid, 0, 1 / 60))).toBe(0);
    expect(run(mid, 0, 0.8)).toEqual(pushAt(0));
    const seen = new Set<number>();
    expect(run(mid, 2, 1.6, (p) => { if (isResting(p)) seen.add(p.over); })).toEqual(pushAt(2));
    expect([...seen]).toEqual([1, 2]);
  });
  test("at rest it fills the phone to the pixel", () => { expect(place(pushAt(2), 2)).toEqual({ x: 0, dim: 0 }); });
});
