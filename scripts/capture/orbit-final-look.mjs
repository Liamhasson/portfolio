// His look's Final (round 8, Liam 6 Dec 2026: "too big for the frame", "not centred", no ping-pong loops ever):
// today's Orbit Searching, cut again from the 50 s take orbit-mood-loops.mjs recorded (run that first), in a square box
// centred on his body with room for every sphere he throws out. One way, always a hard cut: never a fade at the seam,
// so nothing slides back into place.
// Usage: node scripts/capture/orbit-final-look.mjs -> public/case-studies/orbit/character/final.{mp4,webm,jpg}
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { bestLoop } from "./orbit-loop-match.mjs";

const FPS = 30;
const DIR = "test-results/orbit-mood-loops/search";
/** His body's centre over the whole take (2x px), and a box with ~70 px room past his furthest sphere on every side. */
const BODY = { x: 520, y: 525 }, SIDE = 560;
const BOX = { x: BODY.x - SIDE / 2, y: BODY.y - SIDE / 2, w: SIDE, h: SIDE };

function ff(args) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
}
if (!fs.existsSync(`${DIR}/master.mp4`)) throw new Error(`no take in ${DIR}: run scripts/capture/orbit-mood-loops.mjs moods first`);
const seconds = Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `${DIR}/master.mp4`], { encoding: "utf8" }).stdout);
const x264 = ["-c:v", "libx264", "-crf", "8", "-preset", "veryfast", "-pix_fmt", "yuv420p"];
ff(["-i", `${DIR}/master.mp4`, "-vf", `crop=${BOX.w}:${BOX.h}:${BOX.x}:${BOX.y}`, ...x264, `${DIR}/final-box.mp4`]);
const face = { x: 168, y: 168, w: 224, h: 224 };
const cut = bestLoop(`${DIR}/final-box.mp4`, 0, seconds - 0.1, { skip: 0.2, min: 5, max: 16, region: { x: 0, y: 0, w: SIDE, h: SIDE }, face }, FPS);
const [a, b] = cut;
ff(["-ss", a.toFixed(4), "-i", `${DIR}/final-box.mp4`, "-frames:v", String(Math.round((b - a) * FPS)), ...x264, `${DIR}/final-loop.mp4`]);
const r = spawnSync("bash", ["scripts/encode-video.sh", `${DIR}/final-loop.mp4`, "public/case-studies/orbit/character/final", String(SIDE), "0", "0"], { encoding: "utf8" });
if (r.status !== 0) throw new Error(r.stderr);
process.stdout.write(r.stdout);
