import { describe, expect, test } from "vitest";
import { arriveAt, isAway, isFacing, pose, stepAt } from "./phone-turn";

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

test("facing us it is exactly square on", () => { expect(pose(0)).toEqual({ yaw: 0, pitch: 0, scale: 1 }); });

test("which solution: the first before the section, the last after it, and it holds on the line", () => {
  expect(stepAt(-2, 0, 4)).toBe(0);
  expect(stepAt(9, 0, 4)).toBe(3);
  expect(stepAt(1.01, 0, 4)).toBe(0);
  expect(stepAt(1.05, 0, 4)).toBe(1);
  expect(stepAt(0.99, 1, 4)).toBe(1);
  expect(stepAt(0.9, 1, 4)).toBe(0);
});
