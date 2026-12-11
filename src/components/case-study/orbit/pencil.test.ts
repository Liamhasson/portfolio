import { describe, expect, test } from "vitest";
import { hatch, pencilCircle, pencilLine, rng, sample } from "./pencil";

describe("pencil (the sketchbook's hand)", () => {
  test("the same seed draws the same line, so the server and the browser agree", () => {
    expect(pencilLine([[0, 0], [300, 0]], 5)).toEqual(pencilLine([[0, 0], [300, 0]], 5));
    expect(pencilLine([[0, 0], [300, 0]], 5)[0].d).not.toBe(pencilLine([[0, 0], [300, 0]], 6)[0].d);
    const r = rng(1);
    expect(r()).toBeGreaterThanOrEqual(0);
  });
  test("a long line gets three passes, a short one two, the first the firmest", () => {
    const long = pencilLine([[0, 0], [400, 0]], 2), short = pencilLine([[0, 0], [40, 0]], 2);
    expect(long).toHaveLength(3);
    expect(short).toHaveLength(2);
    expect(long[0].w).toBeGreaterThan(long[1].w);
    expect(long[0].o).toBeGreaterThan(long[1].o);
  });
  test("a pass stays near its line and runs a little past its ends", () => {
    const xs = pencilLine([[100, 50], [500, 50]], 3)[0].d.match(/-?\d+\.\d/g)!.map(Number);
    const x = xs.filter((_, i) => i % 2 === 0), y = xs.filter((_, i) => i % 2 === 1);
    expect(Math.min(...x)).toBeLessThan(100);
    expect(Math.max(...x)).toBeGreaterThan(500);
    y.forEach((v) => expect(Math.abs(v - 50)).toBeLessThan(4));
  });
  test("curves are sampled through their end; circles go round more than once; hatching stays inside", () => {
    const pts = sample("M0 0 C 10 0, 20 10, 30 30 L 40 40");
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[pts.length - 1]).toEqual([40, 40]);
    expect(pencilCircle([0, 0], 10, 1)).toHaveLength(2);
    hatch({ x: 0, y: 0, w: 20, h: 20 }, 1, 3).forEach((d) => d.match(/-?\d+\.\d/g)!.map(Number).forEach((v) => { expect(v).toBeGreaterThan(-3); expect(v).toBeLessThan(23); }));
  });
});
