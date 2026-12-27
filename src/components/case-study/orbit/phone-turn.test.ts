import { describe, expect, test } from "vitest";
import { arriveAt, isAway, isFacing, pose, stepAt, TIP } from "./phone-turn";

describe("the phone arrives", () => {
  test("its back to us, then it turns once, one way only, and faces us just after it stops", () => {
    expect(arriveAt(1000, 1000)).toBe(-180);
    expect(isAway(arriveAt(600, 1000))).toBe(true);
    let was = -181;
    for (let top = 1000; top > -200; top -= 5) { const y = arriveAt(top, 1000); expect(y).toBeGreaterThanOrEqual(was); expect(y - was).toBeLessThan(3); was = y; }
    expect(isFacing(arriveAt(100, 1000))).toBe(true);
    expect(arriveAt(-100, 1000)).toBeCloseTo(0, 9);
    expect(arriveAt(-4000, 1000)).toBeCloseTo(0, 9);
  });
});

describe("its pose", () => {
  test("at rest on any solution it is exactly square on", () => { for (const s of [0, 1, 2, 3]) expect(pose(0, s)).toEqual({ yaw: 0, pitch: 0, scale: 1 }); });
  test("it tips a few degrees while the screen passes, most halfway, the same from both sides", () => {
    expect(pose(0, 1.5).pitch).toBe(TIP);
    expect(pose(0, 1.2).pitch).toBeCloseTo(pose(0, 1.8).pitch, 9);
    expect(pose(0, 1.05).pitch).toBeLessThan(0.3);
  });
});

test("which solution: the first before the section, the last after it, and it holds on the line", () => {
  expect(stepAt(-2, 0, 4)).toBe(0);
  expect(stepAt(9, 0, 4)).toBe(3);
  expect(stepAt(1.01, 0, 4)).toBe(0);
  expect(stepAt(1.05, 0, 4)).toBe(1);
  expect(stepAt(0.99, 1, 4)).toBe(1);
  expect(stepAt(0.9, 1, 4)).toBe(0);
});
