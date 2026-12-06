// The seamless-loop finder (moved out of orbit-clip.mjs, round 3): for a take of Orbit idling, where any fade would show
// two of him, the start and end pair whose pictures are closest, closed with a hard cut. Used by orbit-clip.mjs (today)
// and orbit-mood-loops.mjs (the moods and the comic).
import { spawnSync } from "node:child_process";

/** The loop with the smallest seam inside the stretch [a, b] (s into the master): every start and end pair `min` to `max`
    seconds apart, `skip` s in at the earliest, in `master` (a constant-rate video). The loop plays frames [start, end) and then start again, so its seam is the
    difference between frame `end` (what would have come next) and frame `start` (what comes instead). Measured in grey at
    half size as the mean squared difference (a displaced sphere counts for more than a little noise everywhere) on two
    areas (app px at 2x): `region`, Orbit and his spheres, and `face`, his head and eyes, the part people read. Each is
    counted in ordinary frame steps (its mean difference between two neighbouring frames), and the pair with the smallest
    sum wins. Logs the pair and its seam in frame steps. */
export function bestLoop(master, a, b, { skip = 0, min, max, region, face }, FPS = 30) {
  const t0 = Math.ceil((a + skip) * FPS) / FPS;   // on the master's frame grid, so frame i is at t0 + i / FPS
  const grab = (R) => {
    const W = R.w / 2, H = R.h / 2;
    const r = spawnSync("ffmpeg", ["-v", "error", "-ss", String(t0), "-i", master, "-t", String(b - t0),
      "-vf", `crop=${R.w}:${R.h}:${R.x}:${R.y},scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 2 ** 30 });
    if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
    return { px: r.stdout, size: W * H };
  };
  const areas = [grab(region), grab(face)];
  const n = Math.floor(areas[0].px.length / areas[0].size);
  const sq = ({ px, size }, i, j) => {
    let s = 0;
    for (let k = 0, x = i * size, y = j * size; k < size; k++) { const d = px[x + k] - px[y + k]; s += d * d; }
    return s / size;
  };
  const step = areas.map((A) => { let s = 0; for (let i = 1; i < n; i++) s += sq(A, i, i - 1); return s / (n - 1); });
  const lo = Math.round(min * FPS), hi = Math.round(max * FPS);
  let best = { score: Infinity };
  for (let s = 0; s + lo < n; s++) {
    for (let e = s + lo; e <= Math.min(s + hi, n - 1); e++) {
      const [all, head] = areas.map((A, k) => sq(A, e, s) / step[k]);
      if (all + head < best.score) best = { score: all + head, all, head, s, e };
    }
  }
  if (!Number.isFinite(best.score)) throw new Error(`bestLoop: the take (${n} frames) is shorter than ${min} s`);
  const at = (f) => t0 + f / FPS;
  console.log(`best loop: ${(at(best.s) - a).toFixed(3)} to ${(at(best.e) - a).toFixed(3)} s into the take (${((best.e - best.s) / FPS).toFixed(2)} s); ` +
    `seam, in ordinary frame steps: ${best.all.toFixed(2)} on Orbit and his spheres, ${best.head.toFixed(2)} on his face`);
  const out = [at(best.s), at(best.e)];
  out.seam = Math.max(best.all, best.head);
  return out;
}

/** For a take that never comes back to itself (his spheres wander and don't return): a there-and-back loop, which has no
    seam at all. Of every stretch `min` to `max` seconds long, the one whose two ends are where he moves least (each end's
    difference to its neighbouring frames, in ordinary frame steps, on both areas), so the turn falls on a pause. Returns
    [start, end] in s into the master; the caller plays it forward, then backward. */
export function bestBounce(master, a, b, { skip = 0, min, max, region, face }, FPS = 30) {
  const t0 = Math.ceil((a + skip) * FPS) / FPS;
  const grab = (R) => {
    const W = R.w / 2, H = R.h / 2;
    const r = spawnSync("ffmpeg", ["-v", "error", "-ss", String(t0), "-i", master, "-t", String(b - t0),
      "-vf", `crop=${R.w}:${R.h}:${R.x}:${R.y},scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 2 ** 30 });
    if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
    return { px: r.stdout, size: W * H };
  };
  const areas = [grab(region), grab(face)];
  const n = Math.floor(areas[0].px.length / areas[0].size);
  const sq = ({ px, size }, i, j) => {
    let s = 0;
    for (let k = 0, x = i * size, y = j * size; k < size; k++) { const d = px[x + k] - px[y + k]; s += d * d; }
    return s / size;
  };
  const step = areas.map((A) => { let s = 0; for (let i = 1; i < n; i++) s += sq(A, i, i - 1); return s / (n - 1); });
  const motion = new Float64Array(n).fill(Infinity);
  for (let i = 1; i < n - 1; i++) motion[i] = areas.reduce((m, A, k) => m + (sq(A, i, i - 1) + sq(A, i + 1, i)) / step[k], 0) / 4;
  const lo = Math.round(min * FPS), hi = Math.round(max * FPS);
  let best = { score: Infinity };
  for (let s = 1; s + lo < n - 1; s++) {
    for (let e = s + lo; e <= Math.min(s + hi, n - 2); e++) {
      const score = motion[s] + motion[e];
      if (score < best.score) best = { score, s, e };
    }
  }
  if (!Number.isFinite(best.score)) throw new Error(`bestBounce: the take (${n} frames) is shorter than ${min} s`);
  const at = (f) => t0 + f / FPS;
  console.log(`best bounce: ${(at(best.s) - a).toFixed(3)} to ${(at(best.e) - a).toFixed(3)} s into the take (${((best.e - best.s) / FPS).toFixed(2)} s each way); ` +
    `motion at the turns, in ordinary frame steps: ${motion[best.s].toFixed(2)} and ${motion[best.e].toFixed(2)}`);
  return [at(best.s), at(best.e)];
}
