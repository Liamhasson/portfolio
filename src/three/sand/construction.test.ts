import { describe, expect, test } from "vitest";
import { construction, tunnelLines, tunnelWalls, type ConstructionView, type P3 } from "./construction";
import { depthAt, tunnelTo } from "@/lib/hero-drawing";

const view = (o: Partial<ConstructionView> = {}): ConstructionView => ({ centre: [720, 450], r: 300, lens: 1600, axis: [0, 0, 1], held: 0, grow: 1, ...o });
const ends = (v: ConstructionView): P3[] => construction(v).flatMap((s) => [s.a, s.b]);
const n = Math.hypot(0.5, 0.3, 0.8), right = [0.5 / n, 0.3 / n, 0.8 / n] as const;

describe("the loader's drawing round the vortex (Liam, 2026-12-29)", () => {
  test("nothing until it draws itself in; then even about the vortex's middle, as in the loader", () => {
    expect(construction(view({ grow: 0 }))).toEqual([]);
    const p = ends(view()), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(1440, 3); expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(900, 3);
    expect(construction(view()).filter((s) => s.dash > 0)).toHaveLength(2);   // (its centre lines)
    expect(ends(view({ grow: 0.3 })).every(([x, y]) => Math.abs(x - 720) < 120 && Math.abs(y - 450) < 120)).toBe(true);   // (out of the middle)
  });
  test("it turns with the vortex: the side it faces away from comes nearer the visitor, and so stands taller", () => {
    const [tl, tr, br, bl] = construction(view({ axis: right })).slice(4 + 16, 4 + 16 + 4).map((s) => s.a);
    expect(tl[2]).toBeLessThan(tr[2]); expect(bl[1] - tl[1]).toBeGreaterThan(br[1] - tr[1]);
  });
  test("as it opens, a circle slides out along the axis to where the visitor is", () => {
    const nearest = (held: number) => ends(view({ axis: right, held })).reduce((a, b) => (b[2] < a[2] ? b : a));
    const extra = construction(view({ axis: right, held: 1 })).slice(construction(view({ axis: right })).length).map((s) => s.a);
    const mid = [0, 1].map((k) => extra.reduce((a, p) => a + p[k], 0) / extra.length);
    expect(mid[0]).toBeGreaterThan(720 + 80); expect(mid[1]).toBeLessThan(450 - 40); expect(nearest(1)[2]).toBeLessThan(nearest(0)[2]);
  });
  test("few enough lines for one draw", () => {
    const all = [0.3, 0.5, 0.7, 1, 1, 1].map((o) => tunnelTo([720, 450], { x: 900, y: 100, w: 200, h: 100 }, o)!);
    expect(construction(view({ held: 1 })).length + tunnelLines(all, 300).length).toBeLessThan(900); expect(tunnelWalls(all, 300)).toHaveLength(24);
  });
  test("the tunnel: its edges, one line each, end at the skill's frame, which nothing crosses (Liam, 2026-12-29)", () => {
    for (const own of [{ x: 1130, y: 370, w: 286, h: 160 }, { x: 70, y: 340, w: 258, h: 140 }, { x: 1040, y: 110, w: 212, h: 112 }, { x: 1240, y: 630, w: 134, h: 112 }]) {
      const lines = tunnelLines([tunnelTo([720, 450], own, 1)!], 300), edges = lines.filter((s) => s.a[2] !== s.b[2]);
      expect(edges).toHaveLength(4); expect(lines).toHaveLength(4);   // (no frame in between, and none where it starts)
      edges.forEach((s) => expect(s.from).toBe(0));   // (it comes out of nothing: Liam, "I don't want to see the origin of the tunnel")
      const at = ([x, y]: P3) => x > own.x + 0.6 && x < own.x + own.w - 0.6 && y > own.y + 0.6 && y < own.y + own.h - 0.6;
      edges.forEach((s) => { for (let k = 0; k <= 1; k += 0.05) expect(at(s.a.map((v, i) => v + (s.b[i] - v) * k) as P3)).toBe(false); });
      expect(edges.filter((s) => Math.abs(s.b[2] - depthAt(1) * 300) < 1e-6).length).toBeGreaterThanOrEqual(2);
    }
  });
});
