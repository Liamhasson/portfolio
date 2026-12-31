import { existsSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("@/components/case-study/orbit/orbit-engine", () => ({ loadOrbitEngine: () => new Promise(() => {}), startOrbit: vi.fn() }));
import { among, createActors, outward, sizeAt, songAt, songMark } from "./hero-actors";
import { TUNNEL, layoutDrawing } from "@/lib/hero-drawing";

const layout = layoutDrawing(1440, 900, { nav: 92, copyTop: 600, copyBottom: 750, cueTop: 836 }), frames = layout.spots.map((s) => s.box);
const run = (a: ReturnType<typeof createActors>, on: number, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) a.frame(on, frames, 1 / 60, t * 1000); };
const shown = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>(".hd-actor")].filter((e) => e.style.visibility !== "hidden").map((e) => e.className.split(" ")[1]);
const place = (e: HTMLElement) => /translate3d\((-?[\d.]+)px,(-?[\d.]+)px/.exec(e.style.transform)!.slice(1).map(Number);

afterEach(() => { document.body.innerHTML = ""; });
const setup = () => {
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined); HTMLMediaElement.prototype.pause = vi.fn();
  const root = document.body.appendChild(document.createElement("div")), a = createActors(root); a.room.core = layout.centre; return { root, a };
};

describe("what comes out of the hero's sand (Liam, 2026-12-29)", () => {
  test("nothing until a skill is chosen; one at a time; it goes back in", () => {
    const { root, a } = setup();
    run(a, -1, 0.5); expect(shown(root)).toEqual([]);
    run(a, 1, 1); expect(shown(root)).toEqual(["hd-cat"]);
    run(a, 2, 1); expect(shown(root)).toEqual(["hd-truck"]);
    run(a, 5, 1); expect(shown(root)).toEqual(["hd-pendant"]);
    run(a, -1, 1); expect(shown(root)).toEqual([]);
  });
  test("each stops with what is seen of it in the very middle of its frame, and inside it (Liam, 2026-12-29)", () => {
    // what is seen of each in its box (0..1): left, right, top, bottom, measured on the pictures
    const seen = { orbit: [0.29, 0.71, 0.29, 0.71], cat: [0.13, 0.94, 0.03, 1], truck: [13 / 420, 386 / 420, 43 / 300, 253 / 300], film: [0, 1, 0, 1], record: [0, 1, 0, 1], pendant: [0.04, 0.96, 0.027, 0.993] };
    Object.entries(seen).forEach(([cls, [x0, x1, y0, y1]], i) => {
      document.body.innerHTML = "";
      const { root, a } = setup(), el = root.querySelector<HTMLElement>(`.hd-${cls}`)!, b = frames[i];
      run(a, i, 6); const [x, y] = place(el), w = parseFloat(el.style.width), h = parseFloat(el.style.height);
      expect(Math.abs(x + (w * (x0 + x1)) / 2 - b.x - b.w / 2), `${cls} across`).toBeLessThan(2.5);
      expect(Math.abs(y + (h * (y0 + y1)) / 2 - b.y - b.h / 2), `${cls} down`).toBeLessThan(cls === "record" ? 4.5 : 2.5);   // (the record moves to the song)
      if (cls !== "orbit") { expect(w * (x1 - x0), cls).toBeLessThan(b.w - 8); expect(h * (y1 - y0), cls).toBeLessThan(b.h - 4); }
      expect(h * (y1 - y0), cls).toBeGreaterThan(b.h * 0.6);   // (and none is lost in it)
    });
  });
  test("cut out: only the film has a background", () => {
    const css = readFileSync("src/app/lab/sand/hero-drawing.css", "utf8");
    for (const c of ["hd-cat", "hd-truck", "hd-orbit", "hd-pendant"]) expect(css).not.toMatch(new RegExp(`\\.${c}[^{]*\\{[^}]*background`));
    for (const f of ["cat.png", "truck.webp", "record.webp", "pendant.webp", "after-heartbreaks.mp4", "after-heartbreaks.jpg"]) expect(existsSync(`public/hero/${f}`), f).toBe(true);
  });
  test("the marks along its frame move to the song", () => {
    for (let s = 0; s < 30; s += 0.37) { expect(songAt(s)).toBeGreaterThanOrEqual(0); expect(songAt(s)).toBeLessThanOrEqual(1); }
    for (let d = 0; d < 220; d += 9) { expect(songMark(d, 3)).toBeGreaterThanOrEqual(0); expect(songMark(d, 3)).toBeLessThanOrEqual(1); }
    expect(songMark(40, 9)).not.toBeCloseTo(songMark(120, 9), 3);
  });
  test("each comes out of the vortex's own middle, not from its edge (Liam, 2026-12-29)", () => {
    for (const [i, cls] of [[1, "cat"], [2, "truck"], [3, "film"], [4, "record"], [5, "pendant"]] as const) {
      document.body.innerHTML = "";
      const { root, a } = setup(), el = root.querySelector<HTMLElement>(`.hd-${cls}`)!;
      const middle = () => { const [x, y] = place(el); return Math.hypot(x + parseFloat(el.style.width) / 2 - 720, y + parseFloat(el.style.height) / 2 - 450); };
      run(a, i, 0.1); expect(middle(), cls).toBeLessThan(10);
      let far = 0; for (let k = 0; k < 14; k++) { run(a, i, 0.1); expect(middle() + 1, cls).toBeGreaterThanOrEqual(far); far = middle(); }   // (only ever outward)
      run(a, i, 3); expect(middle(), cls).toBeGreaterThan(200);
      run(a, -1, 0.55); expect(middle(), cls).toBeLessThan(60);                 // (and back in the way it came)
      run(a, -1, 0.2); expect(shown(root), cls).toEqual([]);
    }
  });
  test("it stays for as long as the visitor does (Liam, 2026-12-29)", () => {
    const { root, a } = setup(); run(a, 1, 60); expect(shown(root)).toEqual(["hd-cat"]);
    const [x, y] = place(root.querySelector<HTMLElement>(".hd-cat")!); expect(a.over(1, x + 40, y + 40)).toBe(true); expect(a.over(1, x - 200, y)).toBe(false); expect(a.over(2, x + 40, y + 40)).toBe(false);
  });
  test("among the grains at first, covered by the nearer ones; clear of them all once it is out", () => {
    expect(among(0).depth).toBeGreaterThan(0); expect(among(0).covered).toBe(1); expect(among(1).depth).toBeLessThan(-1); expect(among(1).covered).toBe(0);
    expect(among(1).light).toBeCloseTo(1);
    expect(outward(0)).toBe(0); expect(outward(1)).toBe(1); expect(outward(0.15)).toBeLessThan(0.06);
  });
  test("it grows as the tunnel it comes through does", () => {
    expect(sizeAt(0)).toBe(TUNNEL.size); expect(sizeAt(TUNNEL.from)).toBe(TUNNEL.size); expect(sizeAt(1)).toBe(1); expect(sizeAt((1 + TUNNEL.from) / 2)).toBeCloseTo((1 + TUNNEL.size) / 2);
  });
});
