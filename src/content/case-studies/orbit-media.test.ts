import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { AV1_LEVEL, ORBIT_CHALLENGE_MEDIA, ORBIT_HERO_FILM, ORBIT_LOOPS, ORBIT_MORE, ORBIT_POSES, ORBIT_PROBLEM_LOOP, ORBIT_TODAY_LOOP, av1Type } from "./orbit-media";

const pub = (p: string) => path.join(process.cwd(), "public", p);
const exists = (p: string) => fs.existsSync(pub(p));

/** A video's colour tags, from its container: the MP4's `colr` nclx box, or the WebM's Colour element. */
function colourTags(file: string) {
  const b = fs.readFileSync(file);
  if (file.endsWith(".mp4")) {
    const i = b.indexOf("colrnclx");
    if (i < 0) return null;
    return { primaries: b.readUInt16BE(i + 8), transfer: b.readUInt16BE(i + 10), matrix: b.readUInt16BE(i + 12), fullRange: (b[i + 14] & 0x80) !== 0 };
  }
  const el = (a: number, c: number) => { const j = b.indexOf(Buffer.from([a, c, 0x81])); return j < 0 ? null : b[j + 3]; };
  // Matroska: MatrixCoefficients 55B1, Range 55B9 (1 broadcast, 2 full), TransferCharacteristics 55BA, Primaries 55BB
  return { primaries: el(0x55, 0xbb), transfer: el(0x55, 0xba), matrix: el(0x55, 0xb1), fullRange: el(0x55, 0xb9) === 2 };
}

/** A WebP's pixel size, from its header (VP8X, VP8L or VP8). */
function webpSize(file: string) {
  const b = fs.readFileSync(file);
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === "VP8L") { const v = b.readUInt32LE(21); return { w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff) }; }
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}

/** A WebM's AV1 codec string, from its CodecPrivate (63A2) av1C record: profile, level, tier, bit depth. */
function av1Codec(file: string) {
  const b = fs.readFileSync(file);
  const i = b.indexOf(Buffer.from([0x63, 0xa2]));
  if (i < 0) return null;
  const c = i + 3;                                   // after the ID and a one-byte size: the av1C record
  if (b[c] !== 0x81) return null;                    // marker 1, version 1
  const profile = b[c + 1] >> 5, level = b[c + 1] & 0x1f;
  const tier = b[c + 2] >> 7, high = (b[c + 2] >> 6) & 1, twelve = (b[c + 2] >> 5) & 1;
  return `av01.${profile}.${String(level).padStart(2, "0")}${tier ? "H" : "M"}.${high ? (twelve ? "12" : "10") : "08"}`;
}

describe("Orbit media", () => {
  test("each AV1 twin's declared codec is the one its file holds (a browser without AV1 then takes the mp4)", () => {
    const codec = (t: string) => t.match(/codecs="([^"]+)"/)![1];
    for (const l of Object.values(ORBIT_LOOPS)) expect(av1Codec(pub(l.src.replace(/\.mp4$/, ".webm"))), l.src).toBe(codec(av1Type(AV1_LEVEL.loops)));
    expect(av1Codec(pub(ORBIT_PROBLEM_LOOP.src.replace(/\.mp4$/, ".webm")))).toBe(codec(av1Type(AV1_LEVEL.problem)));
    expect(av1Type(12)).toBe('video/webm; codecs="av01.0.12M.08"');
  });

  test("the app snapshot is the commit the captures are pinned to", () => {
    const pin = fs.readFileSync(path.join(process.cwd(), "scripts/capture/orbit-pin.mjs"), "utf8").match(/SNAPSHOT_COMMIT = "([0-9a-f]{40})"/)?.[1];
    const snap = fs.readFileSync(pub("/case-studies/orbit/app/SNAPSHOT.txt"), "utf8").split("\n")[0];
    expect(pin).toBe("2cd7e3702466988d7ad778c3df8b6fc877de6ce7");   // the slower, softer swell (5 Dec)
    expect(snap).toBe(pin);
  });

  test("each hero piece's picture is exactly its box in swell.rects.json, at 3x (drawn 1:1, never stretched)", () => {
    const swell = JSON.parse(fs.readFileSync(pub(ORBIT_LOOPS.swell.rects), "utf8"));
    for (const r of swell) {
      const s = webpSize(pub(`/case-studies/orbit/hero-pieces/${r.id}.webp`));
      expect(r.img, r.id).toBeDefined();
      expect({ w: s.w / 3, h: s.h / 3 }, r.id).toEqual({ w: r.img.w, h: r.img.h });
      // the box holds the rect: it starts at or before it (by under a px) and ends at or after it
      expect(r.img.dx).toBeLessThanOrEqual(0); expect(r.img.dx).toBeGreaterThan(-1);
      expect(r.img.dy).toBeLessThanOrEqual(0); expect(r.img.dy).toBeGreaterThan(-1);
      expect(r.img.dx + r.img.w).toBeGreaterThanOrEqual(r.w - 0.05);
      expect(r.img.dy + r.img.h).toBeGreaterThanOrEqual(r.h - 0.05);
    }
  });

  test("every loop and challenge clip is limited range, BT.709 matrix and primaries, sRGB transfer, tagged as such", () => {
    // full range, Chrome showed the AV1 twin range-expanded (Today's ground 0,1,20 for the app's 13,16,33)
    const want = { primaries: 1, transfer: 13, matrix: 1, fullRange: false };
    const files = [
      ...Object.values(ORBIT_LOOPS).flatMap((l) => [l.src, l.src.replace(/\.mp4$/, ".webm")]),
      ...ORBIT_CHALLENGE_MEDIA.map((c) => c.src),
    ];
    for (const f of files) expect(colourTags(pub(f)), f).toEqual(want);
  });

  test("every loop has its video, webm, poster and rects file", () => {
    for (const [id, loop] of Object.entries(ORBIT_LOOPS)) {
      expect(exists(loop.src), `${id} mp4`).toBe(true);
      expect(exists(loop.src.replace(/\.mp4$/, ".webm")), `${id} webm`).toBe(true);
      expect(exists(loop.poster!), `${id} poster`).toBe(true);
      expect(exists(loop.rects), `${id} rects`).toBe(true);
      expect(loop.alt.length, `${id} alt`).toBeGreaterThan(10);
      expect(fs.statSync(pub(loop.src)).size, `${id} size`).toBeLessThanOrEqual(1_500_000);
    }
    expect(Object.keys(ORBIT_LOOPS)).toEqual(["swell", "board", "guess", "ask", "explain", "teach"]);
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

  test("each mood moves: mp4, webm at its AV1 level, and a poster, light, in the moods' box", () => {
    for (const [k, p] of Object.entries(ORBIT_POSES)) {
      const webm = p.video.replace(/\.mp4$/, ".webm");
      for (const f of [p.video, webm, p.poster]) expect(exists(f), `${k} ${f}`).toBe(true);
      expect(av1Type(p.av1Level), k).toContain(av1Codec(pub(webm))!);
      expect(fs.statSync(pub(p.video)).size, k).toBeLessThanOrEqual(400_000);
    }
  });

  test("the comic is gone (round 4: the persona board replaced it); the board's sketch is on disk", () => {
    expect(exists("/case-studies/orbit/comic/panel-1.png")).toBe(false);
    expect(exists("/case-studies/orbit/character/sketch-ad43.webp")).toBe(true);
  });

  test("more of the app: mp4 + webm at the loops' level + poster, tagged, light, the app whole; the lab's recording is gone (it's live in Character)", () => {
    expect(exists("/case-studies/orbit/built/lab.mp4")).toBe(false);
    const want = { primaries: 1, transfer: 13, matrix: 1, fullRange: false };
    for (const m of Object.values(ORBIT_MORE)) {
      const webm = m.src.replace(/\.mp4$/, ".webm");
      for (const f of [m.src, webm, m.poster!]) expect(exists(f), f).toBe(true);
      expect(av1Type(AV1_LEVEL.loops), m.src).toContain(av1Codec(pub(webm))!);
      for (const f of [m.src, webm]) {
        expect(colourTags(pub(f)), f).toEqual(want);
        expect(fs.statSync(pub(f)).size, f).toBeLessThanOrEqual(2_000_000);
      }
      expect([m.width, m.height]).toEqual([780, 1688]);
      expect(m.alt.length).toBeGreaterThan(10);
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
  test("Problem's loop: the today recording and the phone baked from it, each mp4 + webm + poster, tagged, light", () => {
    const want = { primaries: 1, transfer: 13, matrix: 1, fullRange: false };
    for (const m of [ORBIT_TODAY_LOOP, ORBIT_PROBLEM_LOOP]) {
      const webm = m.src.replace(/\.mp4$/, ".webm");
      for (const f of [m.src, webm, m.poster!]) expect(exists(f), f).toBe(true);
      for (const f of [m.src, webm]) {
        expect(colourTags(pub(f)), f).toEqual(want);
        expect(fs.statSync(pub(f)).size, f).toBeLessThanOrEqual(1_500_000);
      }
      expect(m.alt.length).toBeGreaterThan(10);
    }
    // the baked loop is the panel's shape (416 x 470 at 1440), at least 1.6x the panel's 2x size at 1440 across
    expect(ORBIT_PROBLEM_LOOP.width / ORBIT_PROBLEM_LOOP.height).toBeCloseTo(416 / 470, 2);
    expect(ORBIT_PROBLEM_LOOP.width).toBeGreaterThanOrEqual(1331);
    // the still it replaced is gone
    expect(exists("/case-studies/orbit/problem-today.webp")).toBe(false);
  });
  test("the Solution's four step loops: mp4, webm and poster, their AV1 level, 4 to 20 s each", () => {
    for (const id of ["guess", "ask", "explain", "teach"] as const) {
      const m = ORBIT_LOOPS[id];
      for (const f of [m.src, m.poster!, m.src.replace(/\.mp4$/, ".webm")]) expect(exists(f), f).toBe(true);
      expect(av1Type(AV1_LEVEL.loops)).toContain(av1Codec(pub(m.src.replace(/\.mp4$/, ".webm")))!);
      // the mp4's length, from its movie header (mvhd: version 0, timescale then duration)
      const b = fs.readFileSync(pub(m.src));
      const h = b.indexOf("mvhd");
      const seconds = b.readUInt32BE(h + 20) / b.readUInt32BE(h + 16);
      expect(seconds, id).toBeGreaterThan(4);
      expect(seconds, id).toBeLessThan(20);
    }
    // the reel they replaced is gone
    expect(exists("/case-studies/orbit/loops/reel.mp4")).toBe(false);
  });
});

describe("the hero's film", () => {
  test.each(["wide", "upright"] as const)("%s: every file is there, colours tagged alike, the AV1 type as the file says", (shape) => {
    const m = ORBIT_HERO_FILM[shape];
    for (const p of [m.start, m.end]) expect(webpSize(pub(p))).toEqual({ w: m.width, h: m.height });
    for (const part of [m.film, m.rest]) {
      for (const f of [part.mp4, part.webm]) { expect(exists(f), f).toBe(true); expect(colourTags(pub(f)), f).toEqual({ primaries: 1, transfer: 13, matrix: 1, fullRange: false }); }
      expect(part.type).toContain(av1Codec(pub(part.webm)));
    }
  });
});
