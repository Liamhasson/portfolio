import { describe, expect, test } from "vitest";
import { aim, isAway, isFacing, isStill, leanAt, LEAN, move, pose, stepAt, turnAt, type Turn } from "./phone-turn";

const run = (t: Turn, s: number, fps = 60, each?: (t: Turn) => void) => { for (let i = 0; i < s * fps; i++) { t = move(t, 0, 1 / fps); each?.(t); } return t; };

describe("the phone's turn", () => {
  test("one turn: the screen changes only while its back is to us, and it never passes its rest", () => {
    let was = 0, last = 0, max = 0;
    const end = run(aim(turnAt(0), 1), 2.5, 60, (t) => {
      if (t.shown !== was) { expect(isAway(t)).toBe(true); was = t.shown; }
      expect(t.yaw).toBeGreaterThanOrEqual(last - 1e-9); last = t.yaw; max = Math.max(max, t.yaw);
    });
    expect(end.shown).toBe(1);
    expect(max).toBeLessThanOrEqual(360);
    expect(isStill(end, 0)).toBe(true);
  });
  test("about a second, starting softly", () => {
    const t = aim(turnAt(0), 1);
    expect(run(t, 0.05).yaw).toBeLessThan(3);
    expect(360 - run(t, 1.2).yaw).toBeLessThan(6);
    expect(isFacing(run(t, 0.35))).toBe(false);
    expect(isFacing(run(t, 1))).toBe(true);
  });
  test("the same turn at 60 and at 120 pictures a second", () => {
    expect(run(aim(turnAt(0), 1), 0.5, 60).yaw).toBeCloseTo(run(aim(turnAt(0), 1), 0.5, 120).yaw, 3);
  });
  test("scrolling fast past three solutions is one turn, not three", () => {
    let t = run(aim(turnAt(0), 1), 0.1);
    t = run(aim(t, 2), 0.1);
    t = run(aim(t, 3), 2.5);
    expect(t.goal).toBe(360);
    expect(t.shown).toBe(3);
  });
  test("back up the page it goes round the other way", () => {
    const t = run(aim(turnAt(2), 1), 2.5);
    expect(t.goal).toBe(-360);
    expect(t.shown).toBe(1);
  });
  test("turning back before the screen changed only undoes the lean into it", () => {
    let t = run(aim(turnAt(0), 1), 0.15);
    expect(isAway(t)).toBe(false);
    t = run(aim(t, 0), 2.5);
    expect(t.goal).toBe(0);
    expect(t.shown).toBe(0);
  });
  test("a change that comes after the screen changed still never shows it", () => {
    let t = run(aim(turnAt(0), 1), 0.8);
    expect(isAway(t)).toBe(false);
    t = aim(t, 2);
    expect(t.shown).toBe(1);
    let was = 1;
    t = run(t, 2.5, 60, (n) => { if (n.shown !== was) { expect(isAway(n)).toBe(true); was = n.shown; } });
    expect(t.shown).toBe(2);
    expect(t.goal).toBe(720);
  });
  test("at rest it is exactly square on", () => { expect(pose(turnAt(0))).toEqual({ yaw: 0, pitch: 0, scale: 1 }); });
});

describe("the page and the phone", () => {
  test("which solution: the first before the section, the last after it, and it holds on the line", () => {
    expect(stepAt(-2, 0, 4)).toBe(0);
    expect(stepAt(9, 0, 4)).toBe(3);
    expect(stepAt(1.01, 0, 4)).toBe(0);
    expect(stepAt(1.05, 0, 4)).toBe(1);
    expect(stepAt(0.99, 1, 4)).toBe(1);
    expect(stepAt(0.9, 1, 4)).toBe(0);
  });
  test("it leans into the change from both sides, never before the first or after the last", () => {
    expect(leanAt(0.5, 0, 4)).toBe(0);
    expect(leanAt(1, 0, 4)).toBe(LEAN);
    expect(leanAt(1, 1, 4)).toBe(-LEAN);
    expect(leanAt(0, 0, 4)).toBe(0);
    expect(leanAt(3.9, 3, 4)).toBe(0);
  });
});
