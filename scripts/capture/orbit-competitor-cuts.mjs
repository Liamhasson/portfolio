// Problem's two competitor loops (docs/superpowers/specs/2026-12-06-orbit-round-3-design.md §3), re-cut from Liam's own
// screen recordings of 5 Dec 2026. The raw files stay on his Mac: their paths are arguments, never in the repo.
// Each loop runs straight through its recording with the speed changing: fast between moments, slower on each moment
// (its line on the page lights while it plays). The whole screen, status bar and all, with the recording's red pill taken out.
// Writes <id>.mp4 (H.264), <id>.webm (AV1), <id>.jpg (poster) and <id>.cues.json into public/case-studies/orbit/problem.
// Usage: node scripts/capture/orbit-competitor-cuts.mjs <duolingo recording> <knowunity recording>
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const OUT = "public/case-studies/orbit/problem";
const SCRATCH = "test-results/orbit-competitor-cuts";
const FPS = 30;
// the recordings are 1284 x 2778, the iPhone's whole screen: kept whole (round 4), status bar and all, so the page's phone
// mockup shows them as on a phone and no side of the app is cut (the old crop took 33 px off each side and the status bar
// off the top). Then 780 wide: 780 x 1688, the loops' size.
const FRAME = `scale=780:1688:flags=lanczos,setsar=1,fps=${FPS},format=yuv420p`;
// round 5: the red pill iOS draws round the time while it records (x 124-327, y 32-99 on every frame) is taken out and the
// time kept, as on a phone that isn't recording. Each pill pixel is a mix of the pill's red (255, 57, 61), the time's
// white and the background under it; the background comes from delogo (filled in from round the pill), the red and
// white shares from the pixel's red and green, and the red share goes back to the background. Pixels with no red in
// them keep their own value, so a frame with no pill (the Super pitch's video) is untouched.
const PILL = { x: 112, y: 22, w: 228, h: 88 };
const UNPILL = (() => {
  const { x, y, w, h } = PILL, bg = (c) => `${c}(X+${w},Y)`;
  const white = `clip(st(0,clip((r(X,Y)-${bg("r")})/max(255-${bg("r")},1),0,1))-(ld(0)*(255-${bg("g")})-(g(X,Y)-${bg("g")}))/198,0,1)`;
  const ch = (c) => `if(gt(r(X,Y)-max(g(X,Y),b(X,Y)),12),st(1,${white})*255+(1-ld(1))*${bg(c)},${c}(X,Y))`;
  return `split=3[p0][p1][p2];[p1]crop=${w}:${h}:${x}:${y},format=gbrp[po];` +
    `[p2]delogo=x=${x}:y=${y}:w=${w}:h=${h},crop=${w}:${h}:${x}:${y},format=gbrp[pf];` +
    `[po][pf]hstack,geq=r='${ch("r")}':g='${ch("g")}':b='${ch("b")}',crop=${w}:${h}:0:0,format=yuv444p[pk];[p0][pk]overlay=${x}:${y}`;
})();
/** The rings below were measured on the old crop (1218 x 2637 from x 33, y 141): move them onto the whole screen. */
const wholeScreen = ([x, y, w, h]) => [(x * 1218 + 33) / 1284, (y * 2637 + 141) / 2778, (w * 1218) / 1284, (h * 2637) / 2778];

/** [from, to] seconds of the recording, its speed, the line it shows (if any), and where on the screen to ring it
 *  if not the line's own place. `ring`: where on the screen each line's moment is, as [x, y, w, h] in fractions of the
 *  old 780 x 1688 frame (wholeScreen() moves them onto the new one). `poster`: the line whose middle is the poster. */
const CUTS = {
  duolingo: {
    segs: [
      [2, 20, 9],
      [20, 23.5, 1, 1],          // matching word pairs (they run 4 to 92 s)
      [23.5, 138, 20],           // the rest of the lesson, Lesson complete, "I really missed you!"
      [138, 155.5, 4, 2],        // the Super pitch: two screens, 17 seconds
      [155.5, 169.5, 7],         // the streak
      [169.5, 173.8, 1, 3],      // "Let's commit to learning with a Streak Goal!", gems for each length
      [173.8, 199, 8],           // the widget, a quest, a chest, the Pokémon promo
      [199, 200.6, 1],           // home
    ],
    ring: { 1: [0.01, 0.245, 0.98, 0.5], 2: [0.04, 0.08, 0.92, 0.17], 3: [0.03, 0.52, 0.94, 0.41] },
    poster: 2,
  },
  knowunity: {
    segs: [
      [34.5, 38.8, 1, 1],        // "You get 1 free whiteboard question every 5 days"
      [38.8, 56, 8],             // the request typed, Knowie thinking
      [56, 150, 12, 2],          // the board drawing England's history: no question for the learner
      [150, 161.5, 8],
      [161.5, 166, 2, 3, [0.01, 0.53, 0.98, 0.07]],   // a follow-up typed: "Test about this" (ringed in its field)
      [166, 171.5, 1, 3],        // "You've used your free whiteboard questions", Upgrade to Pro, the countdown
    ],
    ring: { 1: [0.03, 0.56, 0.94, 0.42], 2: [0.03, 0.08, 0.94, 0.8], 3: [0.03, 0.51, 0.94, 0.47] },
    poster: 3,
  },
};

function ff(args) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
}
function probe(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  return Number(r.stdout.trim());
}
const round = (x) => Math.round(x * 1000) / 1000;

const [duoRaw, knoRaw] = process.argv.slice(2);
if (!duoRaw || !knoRaw) throw new Error("usage: orbit-competitor-cuts.mjs <duolingo recording> <knowunity recording>");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(SCRATCH, { recursive: true });

for (const [id, raw] of [["duolingo", duoRaw], ["knowunity", knoRaw]]) {
  const cut = CUTS[id];
  // one filter graph: each stretch trimmed, sped, framed; then joined (they follow on in the recording, so no cut shows)
  const parts = cut.segs.map(([a, b, speed], i) => `[r${i}]trim=start=${a}:end=${b},setpts=(PTS-STARTPTS)/${speed},${FRAME}[s${i}]`);
  const graph = `[0:v]${UNPILL},split=${cut.segs.length}${cut.segs.map((_, i) => `[r${i}]`).join("")};${parts.join(";")};${cut.segs.map((_, i) => `[s${i}]`).join("")}concat=n=${cut.segs.length}:v=1:a=0[v]`;
  const master = `${SCRATCH}/${id}-master.mp4`;
  ff(["-i", raw, "-an", "-filter_complex", graph, "-map", "[v]", "-c:v", "libx264", "-crf", "8", "-preset", "veryfast", master]);

  // the timeline in the loop's own seconds
  let t = 0;
  const lines = new Map(), fast = [];
  for (const [a, b, speed, line, at] of cut.segs) {
    const d = (b - a) / speed;
    if (line) {
      const l = lines.get(line) ?? { n: line, from: t, to: t, rings: [] };
      l.to = t + d;
      const [x, y, w, h] = wholeScreen(at ?? cut.ring[line]);
      const last = l.rings.at(-1);
      if (last && last.x === x && last.y === y && last.w === w && last.h === h) last.to = t + d;
      else l.rings.push({ from: t, to: t + d, x, y, w, h });
      lines.set(line, l);
    }
    if (speed > 1) {
      const last = fast.at(-1);
      if (last && last.speed === speed && Math.abs(last.to - t) < 1e-6) last.to = t + d;
      else fast.push({ from: t, to: t + d, speed });
    }
    t += d;
  }
  const duration = probe(master);
  const k = duration / t;   // the encoded length can differ from the sum by a frame: scale to it
  const cues = {
    duration: round(duration),
    lines: [...lines.values()].map((l) => ({
      n: l.n, from: round(l.from * k), to: round(l.to * k),
      rings: l.rings.map((r) => ({ from: round(r.from * k), to: round(r.to * k), x: r.x, y: r.y, w: r.w, h: r.h })),
    })),
    ff: fast.map((f) => ({ from: round(f.from * k), to: round(f.to * k), speed: f.speed })),
  };
  fs.writeFileSync(`${OUT}/${id}.cues.json`, JSON.stringify(cues, null, 1) + "\n");

  ff(["-i", master, "-an", "-c:v", "libx264", "-profile:v", "high", "-level", "4.0", "-crf", "30", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${OUT}/${id}.mp4`]);
  ff(["-i", master, "-an", "-c:v", "libsvtav1", "-crf", "48", "-preset", "5", "-pix_fmt", "yuv420p", `${OUT}/${id}.webm`]);
  const p = cues.lines.find((l) => l.n === cut.poster);
  ff(["-ss", String((p.from + p.to) / 2), "-i", `${OUT}/${id}.mp4`, "-frames:v", "1", "-q:v", "3", `${OUT}/${id}.jpg`]);
  console.log(id, JSON.stringify(cues));
}
