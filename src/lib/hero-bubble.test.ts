import { expect, test } from "vitest";
import { POINT, bubble } from "./hero-bubble";

/** Every place the line goes through or bends at. */
const places = (d: string) => [...d.matchAll(/([MLQHV])([^MLQHVZ]*)/g)].flatMap(([, k, v]) => { const n = v.trim().split(/[ ,]+/).map(Number); return k === "H" || k === "V" ? [] : n.reduce<number[][]>((a, x, i) => (i % 2 ? a[a.length - 1].push(x) : a.push([x]), a), []); });

test("the bubble and its point are one closed line, whatever step it is at", () => {
  for (const [w, h] of [[120, 68], [270, 92], [300, 134]]) for (const side of ["left", "below"] as const) {
    const d = bubble(w, h, side), all = places(d);
    expect(d.match(/M/g)).toHaveLength(1); expect(d.match(/Z/g)).toHaveLength(1); expect(d).not.toContain("NaN");
    const far = side === "left" ? -Math.min(...all.map((p) => p[0])) : Math.max(...all.map((p) => p[1])) - h;
    expect(far).toBeGreaterThan(POINT.out - 2); expect(far).toBeLessThan(POINT.out + 2);
  }
});
