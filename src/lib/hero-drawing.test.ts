import { existsSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { PACE, SKILLS, distanceTo, layoutDrawing, nearestSkill, slide, tunnelTo, turned, within } from "./hero-drawing";

const wide = (w: number, h: number) => layoutDrawing(w, h, { nav: 92, copyTop: h - Math.min(290, h * 0.35), copyBottom: h - 150, cueTop: h - 64 });
const phone = (w: number, h: number) => layoutDrawing(w, h, { nav: 56, copyTop: h - 230, copyBottom: h - 96, cueTop: h - 40 });
/** A skill's frame, and its word with the project under it: left, right, top, bottom. */
const parts = (l: ReturnType<typeof wide>, i: number) => {
  const { box: b, size, align } = l.spots[i], long = Math.max(SKILLS[i].word.length * size * 0.54, SKILLS[i].project.length * Math.max(12, l.w * 0.0095) * 0.61), y = b.y + b.h;
  return [[b.x, b.x + b.w, b.y, y], align === "left" ? [b.x, b.x + long, y + 10, y + 12 + size * 1.12 + 22] : [b.x + b.w - long, b.x + b.w, y + 10, y + 12 + size * 1.12 + 22]] as const;
};
const SIZES = [[1024, 768], [1280, 720], [1440, 900], [1728, 958], [1920, 1080], [2560, 1440]] as const;

describe("what stands round the hero's sand (Liam, 2026-12-29)", () => {
  test("six skills, each project a page of this site", () => {
    expect(SKILLS.map((s) => s.word)).toEqual(["Apps", "Websites", "Brands", "Films", "Music", "3D"]);
    SKILLS.forEach((s) => expect(existsSync(`src/app${s.href}/page.tsx`) || existsSync(`src/app/(case-studies)${s.href}/page.tsx`), s.href).toBe(true));
  });
  test.each(SIZES)("at %i x %i the skills are clear of the nav, the name, the cue and each other", (w, h) => {
    const l = wide(w, h);
    expect(l.mode).toBe("labels"); expect(l.centre).toEqual([w / 2, h / 2]);
    l.spots.forEach((_, i) => parts(l, i).forEach(([x0, x1, y0, y1]) => {
      expect(x0).toBeGreaterThanOrEqual(w * 0.048); expect(x1).toBeLessThanOrEqual(w * 0.952);
      expect(y0).toBeGreaterThan(92 + 20); expect(y1).toBeLessThan(x0 < w / 2 ? h - Math.min(290, h * 0.35) + 16 : h - 64);
      l.spots.forEach((_, j) => { if (j > i) parts(l, j).forEach((b) => expect(x1 <= b[0] || b[1] <= x0 || y1 <= b[2] || b[3] <= y0, `${i} on ${j}`).toBe(true)); });
    }));
  });
  test("uneven, yet even: no two on one row or at one distance; some nearer than the vortex, some behind it; both sides hold some", () => {
    const l = wide(1440, 900);
    for (const of of [l.spots.map((s) => Math.round(s.box.y + s.box.h)), l.spots.map((s) => s.z)]) expect(new Set(of).size).toBe(6);
    expect(l.spots.some((s) => s.z > 0.5) && l.spots.some((s) => s.z < -1.5)).toBe(true);
    expect(l.spots.filter((s) => s.box.x < 720)).toHaveLength(2);
    expect(Math.sign(slide(-1))).toBe(1); expect(slide(-2)).toBeGreaterThan(slide(-1)); expect(slide(0)).toBeCloseTo(0);   // (the nearer, the farther it goes with the cursor)
  });
  test.each([[390, 844], [360, 740], [768, 1024]])("no labels at %i x %i: one frame, under the vortex and over the name", (w, h) => {
    const l = phone(w, h);
    expect(l.mode).toBe("compact");
    l.spots.forEach(({ box: b }) => { expect(b.x + b.w / 2).toBeCloseTo(w / 2); expect(b.y + b.h).toBeLessThan(h - 230 - 20); expect(b.y + b.h).toBeGreaterThan(l.centre[1] + l.radius * 0.9); });
    [132, 48, 180, 0, -132, -48].forEach((a, i) => { const t = (a * Math.PI) / 180; expect(nearestSkill(l, l.centre[0] + Math.cos(t) * l.radius * 0.7, l.centre[1] - Math.sin(t) * l.radius * 0.7, 2)).toBe(i); });
  });
  test("a low window has no room beside the copy: no labels", () => expect(wide(1280, 520).mode).toBe("compact"));
  test("at its word, in its frame or on the way there from the vortex, it is that skill's", () => {
    const l = wide(1440, 900);
    l.spots.forEach((s, i) => {
      const { x, y, w, h } = s.box, mid: [number, number] = [x + w / 2, y + h / 2], way: [number, number] = [l.centre[0] + (mid[0] - l.centre[0]) * 0.45, l.centre[1] + (mid[1] - l.centre[1]) * 0.45];
      for (const p of [mid, [s.align === "left" ? x + 20 : x + w - 20, y + h + s.size], way] as [number, number][]) { for (const from of p === way ? [-1] : [-1, 5]) expect(nearestSkill(l, ...p, from), `${i}`).toBe(i); expect(distanceTo(l, s, ...p)).toBeLessThan(PACE.near); }
    });
    expect(nearestSkill(l, 722, 455, 3)).toBe(3);   // (in the vortex's own middle the current one stays)
    expect(PACE.dwell).toBeLessThan(200);
  });
  test("the tunnel to a skill's frame: out of the vortex's opening, its frames running together into the skill's own (Liam, 2026-12-29)", () => {
    const l = wide(1440, 900), own = l.spots[3].box, c = l.centre, mid = (b: typeof own) => [b.x + b.w / 2, b.y + b.h / 2];
    expect(tunnelTo(c, own, 0)).toBeNull();
    let far = 0;
    for (let o = 0.05; o <= 1; o += 0.05) {
      const t = tunnelTo(c, own, o)!; expect(t.to).toBeGreaterThanOrEqual(far); far = t.to;
      t.rings.forEach((g, i) => expect(g.at).toBeLessThanOrEqual(i ? t.rings[i - 1].at : t.to));   // (after its near end, one after another)
    }
    const whole = tunnelTo(c, own, 1)!;
    expect(whole.rings).toEqual([]); expect(whole.to).toBe(1); Object.entries(own).forEach(([k, v]) => expect(whole.near[k as "x"]).toBeCloseTo(v, 6));   // (only that one stays)
    const [fx, fy] = mid(whole.far), [ox, oy] = mid(own), [hx, hy] = mid(within(c, own, 0.5));
    expect(Math.hypot(fx - c[0], fy - c[1])).toBeLessThan(l.radius * 0.3); expect(whole.far.w).toBeCloseTo(own.w / 2);
    expect((hx - fx) / (ox - fx)).toBeCloseTo(0.5); expect(Math.abs((hy - fy) * (ox - fx) - (oy - fy) * (hx - fx))).toBeLessThan(1e-6);   // (straight)
  });
  test("a frame turned to the cursor: the side it faces goes back, the other comes nearer; square again when let go", () => {
    const b = { x: 0, y: 0, w: 200, h: 100 }, side = (c: [number, number][], i: number, j: number, h: number) => h + c[j][1] - c[i][1];
    const right = turned(b, [1, 0], 1); expect(right.ry).toBeGreaterThan(0); expect(side(right.corners, 0, 3, 100)).toBeGreaterThan(side(right.corners, 1, 2, 100)); expect(right.shift[0]).toBeGreaterThan(0);
    turned(b, [1, 1], 0).corners.flat().forEach((v) => expect(v).toBeCloseTo(0));
  });
});
