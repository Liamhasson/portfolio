import { describe, expect, test } from "vitest";
import { NEXT, onRim, PAST, rim, screenAt, wheelAt } from "./words-wheel";

describe("the words' wheel", () => {
  test("it rolls one way only, with no jumps, from the first solution to the last", () => {
    let was = 0;
    for (let p = -0.5; p <= 4.5; p += 0.01) { const w = wheelAt(p, 4); expect(w).toBeGreaterThanOrEqual(was - 1e-9); expect(w - was).toBeLessThan(0.05); was = w; }
    expect([wheelAt(-1, 4), wheelAt(9, 4)]).toEqual([0, 3]);
  });
  test("it rests at each solution and is midway, at its fastest, between two", () => {
    for (const i of [1, 2]) { expect(wheelAt(i + 0.5, 4)).toBe(i); expect(Math.abs(wheelAt(i + 0.35, 4) - i)).toBeLessThan(0.05); }
    for (const i of [1, 2, 3]) expect(wheelAt(i, 4)).toBeCloseTo(i - 0.5, 9);
    expect(wheelAt(1.01, 4) - wheelAt(0.99, 4)).toBeGreaterThan(wheelAt(1.21, 4) - wheelAt(1.19, 4));
  });
  test("the phone's screen: whole and still while the words rest, and with them in between, no jumps", () => {
    for (const i of [0, 1, 2, 3]) for (const u of [0.3, 0.5, 0.7]) expect(screenAt(wheelAt(i + u, 4))).toBe(i);
    expect(screenAt(1.5)).toBeCloseTo(1.5, 9);
    let was = 0;
    for (let w = 0; w <= 3; w += 0.002) { const s = screenAt(w); expect(s).toBeGreaterThanOrEqual(was - 1e-9); expect(s - was).toBeLessThan(0.01); was = s; }
    expect(was).toBeCloseTo(3, 6);
  });
  test("the one we're at is flat, whole and strongest; the next is below it, further back and faded; the one after isn't there", () => {
    const at = rim([200, 360, 200, 240], 60), r = [0, 1, 2, 3].map((k) => onRim(k, 1, at, 700));
    expect(r[1]).toEqual({ y: 0, z: 0, tilt: -0, opacity: 1 });
    expect(r[2].y - 100).toBeGreaterThan(180);          // clear of the one above it
    expect(r[2].z).toBeLessThan(0);
    expect(r[2].tilt).toBeLessThan(0);
    expect(r[2].opacity).toBeCloseTo(NEXT);
    expect(r[0].y).toBeLessThan(0);
    expect(r[0].opacity).toBeCloseTo(PAST);
    expect(r[3].opacity).toBe(0);
  });
});
