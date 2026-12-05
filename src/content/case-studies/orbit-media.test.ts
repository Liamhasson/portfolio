import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { ORBIT_CHALLENGE_MEDIA, ORBIT_COMIC_MEDIA, ORBIT_LOOPS, ORBIT_POSES } from "./orbit-media";

const pub = (p: string) => path.join(process.cwd(), "public", p);
const exists = (p: string) => fs.existsSync(pub(p));

describe("Orbit media", () => {
  test("every loop has its video, webm, poster and rects file", () => {
    for (const [id, loop] of Object.entries(ORBIT_LOOPS)) {
      expect(exists(loop.src), `${id} mp4`).toBe(true);
      expect(exists(loop.src.replace(/\.mp4$/, ".webm")), `${id} webm`).toBe(true);
      expect(exists(loop.poster!), `${id} poster`).toBe(true);
      expect(exists(loop.rects), `${id} rects`).toBe(true);
      expect(loop.alt.length, `${id} alt`).toBeGreaterThan(10);
      expect(fs.statSync(pub(loop.src)).size, `${id} size`).toBeLessThanOrEqual(1_500_000);
    }
    expect(Object.keys(ORBIT_LOOPS)).toEqual(["swell", "guess", "board", "ask", "explain", "teach"]);
  });

  test("rects are well-formed; swell has the test chip's measured rect and text", () => {
    for (const loop of Object.values(ORBIT_LOOPS)) {
      const rects = JSON.parse(fs.readFileSync(pub(loop.rects), "utf8"));
      expect(Array.isArray(rects)).toBe(true);
      for (const r of rects) {
        for (const k of ["x", "y", "w", "h"]) expect(typeof r[k]).toBe("number");
        expect(typeof r.id).toBe("string");
      }
    }
    const swell = JSON.parse(fs.readFileSync(pub(ORBIT_LOOPS.swell.rects), "utf8"));
    const chip = swell.find((r: { id: string }) => r.id === "test-chip");
    expect(chip.text.length).toBeGreaterThan(0);
    expect(chip.onScreen).not.toBe(false);
    // the hero's cards: Today's own pieces, all on the shown screen (Liam, 5 Dec)
    expect(swell.map((r: { id: string }) => r.id).sort()).toEqual(["class-card", "path-card", "test-chip", "title"]);
    for (const r of swell) expect(r.onScreen).toBe(true);
  });

  test("12 poses, in the app's order, with the board's labels", () => {
    const entries = Object.entries(ORBIT_POSES);
    expect(entries.map(([k]) => k)).toEqual(["calm", "search", "think", "combo", "explain", "proud", "sleep", "wrong", "focus", "stuck", "shelter", "recovered"]);
    expect(entries.map(([, v]) => v.label)).toEqual(["Calm", "Searching", "Thinking", "Combo", "Explain", "Proud", "Sleeping", "Wrong", "Again", "Stuck", "Still stuck", "Got it"]);
    for (const [k, p] of entries) {
      expect(exists(p.src), k).toBe(true);
      expect(p.alt.length).toBeGreaterThan(10);
    }
  });

  test("three comic panels", () => {
    expect(ORBIT_COMIC_MEDIA).toHaveLength(3);
    for (const p of ORBIT_COMIC_MEDIA) {
      expect(exists(p.src)).toBe(true);
      expect(p.alt.length).toBeGreaterThan(10);
    }
  });

  test("three challenge loops with posters", () => {
    expect(ORBIT_CHALLENGE_MEDIA).toHaveLength(3);
    for (const c of ORBIT_CHALLENGE_MEDIA) {
      expect(exists(c.src)).toBe(true);
      expect(exists(c.poster!)).toBe(true);
      expect(c.alt.length).toBeGreaterThan(10);
      expect(fs.statSync(pub(c.src)).size).toBeLessThanOrEqual(1_500_000);
    }
  });
});
