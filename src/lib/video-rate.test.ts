import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

/** Two videos below 60 fps playing at once drop Chrome to 30 fps for the whole page, until a reload (measured
 *  2026-12-26 on /marni-came, and seen on /eventread, /cyvore and /nordic-logic). So every loop on those pages runs at 60:
 *  scripts/video-60fps.sh brings one there. */
const ROOT = "public/case-studies";
const DIRS = ["cyvore-new", "eventread", "nordic-logic", "marni-came/video"];
/** The band site's full music video, opened by hand in a window of its own. */
const NOT_LOOPS = new Set(["after-heartbreaks.mp4"]);

/** An MP4's video frame rate, from its own tables: the media clock (mdhd) over the frames' durations (stts). */
function frameRate(file: string): number {
  const buf = readFileSync(file);
  const boxes = (start: number, end: number) => {
    const out: { type: string; start: number; end: number }[] = [];
    for (let at = start; at + 8 <= end;) {
      let size = buf.readUInt32BE(at), head = 8;
      if (size === 1) { size = Number(buf.readBigUInt64BE(at + 8)); head = 16; }
      if (size === 0) size = end - at;
      out.push({ type: buf.toString("latin1", at + 4, at + 8), start: at + head, end: at + size });
      at += size;
    }
    return out;
  };
  const at = (box: { start: number; end: number }, ...path: string[]) =>
    path.reduce((b, type) => boxes(b.start, b.end).find((x) => x.type === type)!, box);
  const moov = at({ start: 0, end: buf.length }, "moov");
  const media = boxes(moov.start, moov.end).filter((b) => b.type === "trak").map((t) => at(t, "mdia"))
    .find((m) => buf.toString("latin1", at(m, "hdlr").start + 8, at(m, "hdlr").start + 12) === "vide")!;
  const mdhd = at(media, "mdhd").start, clock = buf.readUInt32BE(mdhd + (buf[mdhd] === 1 ? 20 : 12));
  const stts = at(media, "minf", "stbl", "stts").start;
  let frames = 0, ticks = 0;
  for (let i = 0; i < buf.readUInt32BE(stts + 4); i++) {
    const n = buf.readUInt32BE(stts + 8 + i * 8);
    frames += n; ticks += n * buf.readUInt32BE(stts + 12 + i * 8);
  }
  return (frames * clock) / ticks;
}

for (const dir of DIRS) {
  test(`${dir}: every loop runs at 60 frames a second`, () => {
    const files = readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(".mp4") && !NOT_LOOPS.has(f));
    expect(files.length).toBeGreaterThan(0);
    const slow = files.map((f) => `${f} ${frameRate(join(ROOT, dir, f)).toFixed(1)}`).filter((s) => Number(s.split(" ")[1]) < 59.5);
    expect(slow).toEqual([]);
  });
}
