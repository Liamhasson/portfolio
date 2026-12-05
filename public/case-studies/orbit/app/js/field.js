// Orbit's spheres, one action per mood (Liam, 27 Nov 2026: "make Orbit feel like an AI tutor that looks
// really innovative"). Learned from the Thinking Orbs (libraries.dev/orbs, MIT, Jakub Antalik): one action
// you can read in a second, real depth, a rhythm of work, click and rest, and nothing moving in step.
// Our own code, in Orbit's orange (docs/superpowers/specs/2026-11-27-orbit-spheres-design.md).
//
// Pure numbers. A point per sphere per mood, in head radii, in view space: x right, y up, z toward us
// (z < 0 is behind his head). js/orbit.js blends the moods by weight, springs each sphere on screen and
// draws them back to front. A sphere a mood doesn't use sits on its parent (sphere i % count) at size 0,
// so changing mood splits new spheres out of the ones there, and merges them back in.

export const FIELD_MAX = 128;
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const easeOut = x => 1 - (1 - clamp(x, 0, 1)) ** 3;
const frac = x => x - Math.floor(x);
const hash = (a, b) => frac(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453);
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
// even directions over a ball
function fib(i, n) {
  const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
  return [r * Math.cos(a), y, r * Math.sin(a)];
}
// turn around the vertical (yaw), then tip the front down (tilt): seen a little from above
function view([x, y, z], yaw, tilt) {
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw), z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return [x1, y * Math.cos(tilt) - z1 * Math.sin(tilt), y * Math.sin(tilt) + z1 * Math.cos(tilt)];
}
// a point on a ring round him: flat circle, front tipped down (tx; below 0 tips it up), then rolled (rz),
// raised by cy. Liam (28 Nov): he stands inside them, so every ring crosses his head twice, its front
// across his face and its back behind his head (r·sin(tx) about 0.5 to 0.7 head radii, centred on him)
function ringAt(a, r, tx, rz, cy = 0) {
  const x = Math.cos(a) * r, z0 = Math.sin(a) * r;
  const y = -z0 * Math.sin(tx), z = z0 * Math.cos(tx);
  return [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz) + cy, z];
}
const pt = ([x, y, z], size, a = 1, hot = 0) => ({ x, y, z, size, a, hot });

// ---------- how many each mood shows ----------
const COUNT = { calm: 10, search: 110, stuck: 96, explain: 22, think: 3, focus: 5, sleep: 4, shelter: 14, wrong: 10, combo: 14, recovered: 48 };
const PROUD = { halo: 12, burst: 24, wave: 16 };
export function fieldCount(mood, style = 'halo') {
  if (mood === 'proud') return PROUD[style] || PROUD.halo;
  return COUNT[mood] || COUNT.calm;
}

// ---------- waiting: three tilted rings, each its own speed, one the other way ----------
const CALM = [
  { n: 4, r: 2.15, tx: 0.32, rz: -0.38, sp: 0.55 },
  { n: 3, r: 2.6, tx: -0.26, rz: 0.34, sp: -0.38 },
  { n: 3, r: 1.75, tx: 0.4, rz: 0.06, sp: 0.85 },
];
function onRings(rings, i, time, cy, rMul = 1) {
  let k = 0, j = i;
  while (k < rings.length - 1 && j >= rings[k].n) { j -= rings[k].n; k++; }
  const R = rings[k];
  return ringAt((j / R.n) * TAU + k * 1.3 + time * R.sp, R.r * rMul, R.tx, R.rz, cy);
}
const calmAt = (i, t) => pt(onRings(CALM, i % 10, t, -0.1), 0.17 + 0.04 * (i % 3));

// a wrong answer: they stop short for a beat (held still for 0.35 s, easing back to speed by 0.65 s)
// and pull in a little, then carry on where they were
function heldFor(tau) {
  if (tau <= 0.35) return Math.max(0, tau);
  const u = clamp((tau - 0.35) / 0.3, 0, 1);
  return tau - 0.3 * (u ** 3 - u ** 4 / 2) - Math.max(0, tau - 0.65);
}

// ---------- another way: slices twist one by one, then back until solved, then rest ----------
export function solveCycle(time, count, slot, rest) {
  const work = 2 * count * slot, tc = ((time % (work + rest)) + work + rest) % (work + rest);
  const amount = new Array(count).fill(0);
  let active = -1;
  if (tc < work) {
    const s = Math.floor(tc / slot), p = (tc - s * slot) / slot, ep = easeOut(p / 0.7);
    if (s < count) { for (let i = 0; i < s; i++) amount[i] = 1; amount[s] = ep; active = s; }
    else { const u = 2 * count - 1 - s; for (let i = 0; i < u; i++) amount[i] = 1; amount[u] = 1 - ep; active = u; }
  }
  return { amount, active };
}
const MOVES = Array.from({ length: 6 }, (_, i) => {
  const lo = [-1.01, -1 / 3, 1 / 3][Math.floor(hash(i, 5.9) * 3)];
  return { axis: Math.floor(hash(i, 2.3) * 3), lo, hi: lo + 2 / 3 + (lo > 0 ? 0.02 : 0), ang: (hash(i, 7.7) < 0.5 ? 1 : -1) * Math.PI / 2 };
});
function twist(p, sc) {
  let [x, y, z] = p, inActive = false;
  MOVES.forEach((m, i) => {
    if (sc.amount[i] <= 0) return;
    const c = m.axis === 0 ? x : m.axis === 1 ? y : z;
    if (c < m.lo || c >= m.hi) return;
    if (i === sc.active) inActive = true;
    const a = m.ang * sc.amount[i], ca = Math.cos(a), sa = Math.sin(a);
    if (m.axis === 0) [y, z] = [y * ca - z * sa, y * sa + z * ca];
    else if (m.axis === 1) [x, z] = [x * ca + z * sa, -x * sa + z * ca];
    else [x, y] = [x * ca - y * sa, x * sa + y * ca];
  });
  return [[x, y, z], inActive];
}

// ---------- explaining: a constellation that wires itself; sparks run along the wires ----------
const NODES = 18, SPARKS = 4, THR = 0.78;
let web = { t: NaN };
// the nodes on a ball, drifting a little (unit length)
function unitNodes(t) {
  const unit = [];
  for (let i = 0; i < NODES; i++) {
    const d = fib(i, NODES);
    const x = d[0] + 0.6 * (noise(i * 0.31 + 9, t * 0.24) - 0.5), y = d[1] + 0.6 * (noise(i * 0.53 + 27, t * 0.21) - 0.5), z = d[2] + 0.6 * (noise(i * 0.77 + 55, t * 0.27) - 0.5);
    const l = Math.hypot(x, y, z);
    unit.push([x / l, y / l, z / l]);
  }
  return unit;
}
const gapOf = (u, i, j) => Math.hypot(u[i][0] - u[j][0], u[i][1] - u[j][1], u[i][2] - u[j][2]);
function webAt(t) {
  if (web.t === t) return web;
  const unit = unitNodes(t), at = [];
  for (let i = 0; i < NODES; i++) {
    const v = view(unit[i], t * 0.15, 0.32);
    const r = i % 2 ? 2.3 : 1.55;   // two shells, so the web wraps close round him as well as wide
    at.push([v[0] * r, v[1] * r - 0.1, v[2] * r]);
  }
  const pairs = [];
  for (let i = 0; i < NODES; i++) for (let j = i + 1; j < NODES; j++) {
    const d = gapOf(unit, i, j);
    if (d < THR) pairs.push({ i, j, d });
  }
  web = { t, unit, at, pairs };
  return web;
}
// the wires, drawn in one by one over about two seconds (in an order tied to the pair, so a wire never
// un-draws as the nodes drift); i, j: the two nodes (spheres i and j); grow 0..1, alpha by how close
// the two are
const growAt = (tau, i, j) => smooth((tau - 0.2 - ((i * NODES + j) / (NODES * NODES)) * 1.6) / 0.3);
export function webLines(tau, t) {
  const { at, pairs } = webAt(t);
  return pairs.map(p => {
    const a = at[p.i], b = at[p.j], depth = clamp(((a[2] + b[2]) / 2 / 2.3 + 1) / 2, 0, 1);
    return { i: p.i, j: p.j, a: { x: a[0], y: a[1], z: a[2] }, b: { x: b[0], y: b[1], z: b[2] }, grow: growAt(tau, p.i, p.j), alpha: (1 - p.d / THR) * (0.35 + 0.55 * depth) };
  });
}
function explainAt(i, tau, t) {
  const w = webAt(t);
  if (i < NODES) return pt(w.at[i], 0.1 * (1 + 0.25 * Math.sin(t * 1.4 + i * 2.7)), 0.95);
  // a spark: each run picks a node and its nearest neighbour (as they were when the run began), runs
  // from one to the other as they drift, and fades in and out at the ends; it fades away if the two
  // drift apart enough to lose their wire, and only shows once the wires are drawn
  const s = i - NODES, u = t * 0.55 + s * 7.31, seg = Math.floor(u), f = frac(u);
  const a = Math.floor(hash(seg, s * 3.1 + 1.7) * NODES), then = unitNodes((seg - s * 7.31) / 0.55);
  let b = -1, best = Infinity;
  for (let j = 0; j < NODES; j++) if (j !== a && gapOf(then, a, j) < best) { best = gapOf(then, a, j); b = j; }
  const A = w.at[a], B = w.at[b];
  const fade = smooth(Math.min(f, 1 - f) / 0.15) * smooth((THR - gapOf(w.unit, a, b)) / 0.1) * smooth((tau - 2.1) / 0.3);
  return pt([lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f)], 0.12 * fade, fade, fade);
}

// ---------- back on track: pull in, burst into many, swirl, merge back into the waiting rings ----------
const SWIRL = [0, 1, 2, 3].map(k => ({ n: 12, r: 2.3 + 0.25 * (k % 2), tx: (k % 2 ? -1 : 1) * (0.22 + 0.04 * k), rz: (k - 1.5) * 0.3, sp: k % 2 ? -1 : 1 }));
function recoveredAt(i, tau, t) {
  const d = fib(i, 48), spin = tau * 3;
  const burstR = tau < 0.22 ? 1.25 : lerp(1.25, 3.0, easeOut((tau - 0.22) / 0.53));
  const b = view(d, spin, 0.3).map(v => v * burstR);
  // swirl: fast, slowing down (phase = the integral of the speed 1 + 5·e^(−2u))
  const u = Math.max(0, tau - 0.75), phase = u + 2.5 * (1 - Math.exp(-2 * u));
  const s = onRings(SWIRL, i, phase, -0.1, lerp(1.25, 0.95, smooth(u / 1)));
  const k1 = smooth((tau - 0.75) / 0.3), mid = [0, 1, 2].map(q => lerp(b[q], s[q], k1));
  const size = lerp(0.09, 0.13, smooth((tau - 0.12) / 0.2));
  const k2 = smooth((tau - 1.8) / 0.7);
  if (k2 <= 0) return pt(mid, size);
  const home = calmAt(i % 10, t);
  return pt([lerp(mid[0], home.x, k2), lerp(mid[1], home.y, k2), lerp(mid[2], home.z, k2)], i < 10 ? lerp(size, home.size, k2) : size * (1 - k2));
}

// ---------- proud: his three styles ----------
function proudAt(i, tau, t, style) {
  if (style === 'burst') {
    const u = tau % 2.6, out = u < 0.25 ? easeOut(u / 0.25) : 1 - smooth((u - 0.25) / 0.75);
    const p = onRings([{ n: 12, r: 2.0, tx: 0.32, rz: -0.3, sp: 0.8 }, { n: 12, r: 1.7, tx: -0.38, rz: 0.3, sp: -0.6 }], i, t, 0, 1 + 0.45 * out);
    return pt(p, 0.15 + 0.05 * out);
  }
  if (style === 'wave') {
    const j = i % 16, p = ringAt((j / 16) * TAU + t * 0.5, 2.2, 0.3, 0, -0.1);
    const hop = Math.max(0, Math.sin(t * 4.2 - (j / 16) * TAU)) ** 4;
    p[1] += 0.55 * hop;
    return pt(p, 0.15 * (1 + 0.35 * hop));
  }
  // halo: a fast ring round the top of his head, across his forehead and behind, that slows to a turn
  // (phase = the integral of 1.1 + 2.1·e^(−1.6τ))
  const phase = 1.1 * tau + (2.1 / 1.6) * (1 - Math.exp(-1.6 * tau));
  return pt(ringAt(((i % 12) / 12) * TAU + phase, 1.3, 0.22, 0, 0.65), 0.13);
}

// ---------- one point ----------
export function fieldPoint(mood, i, tau, t, style = 'halo') {
  const n = fieldCount(mood, style);
  if (i >= n) { const p = fieldPoint(mood, i % n, tau, t, style); return { ...p, size: 0, a: 0, hot: 0 }; }
  switch (mood) {
    case 'search': {
      const v = view(fib(i, n), t * 0.5, 0.4), lon = Math.atan2(v[0], v[2]);
      const d = Math.atan2(Math.sin(lon - t * 2.4), Math.cos(lon - t * 2.4));
      const hot = Math.exp(-(d * d) / 0.2) * smooth(v[2] / 0.35);
      return pt([v[0] * 2.2, v[1] * 2.2 - 0.1, v[2] * 2.2], 0.065 + 0.06 * hot, 0.3 + 0.7 * Math.min(1, hot / 0.8), hot);
    }
    case 'stuck': {
      const [p, on] = twist(fib(i, n), solveCycle(tau, MOVES.length, 0.38, 0.9));
      const v = view(p, t * 0.5, 0.35 + 0.1 * Math.sin(t * 0.9));
      return pt([v[0] * 2, v[1] * 2 - 0.1, v[2] * 2], on ? 0.1 : 0.075, on ? 1 : 0.85, on ? 1 : 0);
    }
    case 'explain': return explainAt(i, tau, t);
    case 'think': { const p = ringAt((i / 3) * TAU + t * 0.25, 1.55, 0.45, 0.1, 0.06 * Math.sin(t * 1.1 + i)); return pt(p, 0.2); }
    case 'focus': return pt(ringAt((i / 5) * TAU + t * 0.32, 1.35, 0.5, 0, -0.05), 0.16);
    case 'sleep': return pt(ringAt((i / 4) * TAU + t * 0.12, 1.7, 0.33, 0, -0.1), 0.14, 0.6);
    case 'shelter': return pt(ringAt((i / 14) * TAU + t * 0.35, 1.85, 0.3, 0.12, -0.15), 0.15);
    case 'wrong': {
      const pull = tau < 0.3 ? 0.08 * Math.sin((Math.PI * tau) / 0.3) : 0;
      return pt(onRings(CALM, i, t - heldFor(tau), -0.1, 1 - pull), 0.17 + 0.04 * (i % 3));
    }
    case 'combo': return pt(onRings([{ n: 7, r: 2.2, tx: 0.3, rz: -0.3, sp: 4.6 }, { n: 7, r: 1.8, tx: -0.38, rz: 0.35, sp: -3.8 }], i, t, -0.1), 0.15);
    case 'recovered': return recoveredAt(i, tau, t);
    case 'proud': return proudAt(i, tau, t, style);
    default: return calmAt(i, t);
  }
}

// ---------- depth: nearer is bigger and brighter ----------
export function depthLook(z, reach) {
  const u = clamp((z / reach + 1) / 2, 0, 1);
  return { r: 0.7 + 0.6 * u, a: 0.45 + 0.55 * u, near: z >= 0 };
}

// ---------- acts: a short sphere performance for a cutout moment (cutouts spec, 28 Nov 2026) ----------
// js/orbit.js blends an act over the mood's spheres (orbit.act(name)) and back out at its end. The
// spheres show what happened; his body and eyes show how he feels about it.
const A = (n, ms = 3000) => Object.freeze({ n, ms });
export const ACTS = Object.freeze({
  fixed: A(24), three: A(3), five: A(5), ten: A(10), done: A(12), track: A(48), pass: A(14), another: A(16),
});
// every act peaks with a single click at 1.35 s (the cutout's 44%, when his face turns proud and the line comes)
const CLICK = 1.35;
const clickAt = tau => Math.exp(-(((tau - CLICK) / 0.09) ** 2));
const comeOut = (tau, at) => smooth((tau - at) / 0.3);   // a sphere coming out: never a pop

// Put right (a question that tripped her up, now right; the line "You got it!"): they start scattered and
// twisting (the knot of Another way), twist back to solved, glide together into one tidy ring with a
// single click at 1.35 s, and turn slowly. Unhurried (Liam, 28 Nov: about 4 s, smooth and natural).
function fixedAt(i, tau, t) {
  const n = ACTS.fixed.n, d = fib(i, n);
  const [tw] = twist(d, solveCycle(tau, MOVES.length, 0.08, 1));
  const v = view(tw, t * 0.45, 0.35), r = 1.6 + 1.1 * hash(i, 4.1);
  const wob = k => 0.3 * (noise(i * 0.7 + k, t * 0.6) - 0.5);
  const loose = [v[0] * r + wob(3), v[1] * r - 0.1 + wob(11), v[2] * r + wob(23)];
  const u = Math.max(0, tau - 1), phase = 0.3 * tau + 1.6 * (1 - Math.exp(-2 * u));
  const ring = ringAt((i / n) * TAU + phase, 1.9, 0.3, 0, -0.1);
  const k = easeOut(u / 0.45), click = clickAt(tau);
  return pt([0, 1, 2].map(q => lerp(loose[q], ring[q], k)), 0.16 * (1 + 0.4 * click), 0.95, click);
}
// Three in a row: they come out one, two, three, a beat each, and whirl round him faster after the click.
function threeAt(i, tau, t) {
  const spin = 0.3 * tau + 2.2 * (1 - Math.exp(-2 * Math.max(0, tau - 1.2)));
  const p = ringAt((i / 3) * TAU + spin, 2.0, 0.3, 0, -0.1);
  return pt(p, 0.3 * comeOut(tau, 0.3 + 0.3 * i) * (1 + 0.3 * clickAt(tau)), 1, clickAt(tau));
}
// Five in a row: five come out on a wide, slow spiral, which tightens round him on the click.
function fiveAt(i, tau, t) {
  const k = easeOut((tau - 0.95) / 0.5), r = lerp(3.1, 1.8, k);
  const spin = 0.5 * tau + 1.8 * (1 - Math.exp(-2 * Math.max(0, tau - 1)));
  const p = ringAt((i / 5) * TAU + spin + (1 - k) * 0.5 * i, r, 0.3, 0, -0.1 + (1 - k) * 0.25 * (i - 2));
  return pt(p, 0.26 * comeOut(tau, 0.1 + 0.18 * i) * (1 + 0.3 * clickAt(tau)), 1, clickAt(tau));
}
// Ten in a row: ten, quickly, on a ring that spins up to a blur and then widens past the screen's edges.
function tenAt(i, tau, t) {
  const spin = 0.6 * tau + 8 * Math.max(0, tau - 0.9) ** 2 / (1 + Math.max(0, tau - 0.9));
  const r = 1.9 + 2.4 * smooth((tau - 1.7) / 0.9);
  // gone off past the edges, they shrink away there, so none flies back in when the act ends
  const gone = 1 - smooth((tau - 2.3) / 0.3);
  return pt(ringAt((i / 10) * TAU + spin, r, 0.3, 0, -0.1), 0.2 * comeOut(tau, 0.15 + 0.08 * i) * gone * (1 + 0.3 * clickAt(tau)), 1, clickAt(tau));
}
// Class done: a loose cloud settles into a halo at his crown, locking in on the click, then turns slowly.
function doneAt(i, tau, t) {
  const d = view(fib(i, 12), t * 0.3, 0.3), loose = [d[0] * 2.4, d[1] * 2.4 - 0.1, d[2] * 2.4];
  const halo = ringAt((i / 12) * TAU + 0.35 * tau, 1.3, 0.22, 0, 0.65), k = easeOut((tau - 0.85) / 0.55);
  return pt([0, 1, 2].map(q => lerp(loose[q], halo[q], k)), 0.14 * (1 + 0.35 * clickAt(tau)), 1, clickAt(tau));
}
// Back on track: pulled in close, then a burst into many on the click, a swirl, and back to a few.
function trackAt(i, tau, t) { return recoveredAt(i, Math.max(0, tau - 0.9), t); }
// Past the pass mark: a row across the screen above him (the mark); on the click he jumps up through it
// (the row sweeps down past him), then its spheres rise into a ring round him.
function passAt(i, tau, t) {
  const n = 14, x = -3.25 + (6.5 * i) / (n - 1), drop = glideF((tau - 1.1) / 0.45);
  const row = [x, lerp(1.6, -1.7, drop), 0.4];
  const ring = ringAt((i / n) * TAU + 0.4 * tau, 1.9, 0.3, 0, -0.1), k = easeOut((tau - 1.7) / 0.5);
  return pt([0, 1, 2].map(q => lerp(row[q], ring[q], k)), 0.15 * comeOut(tau, 0.15 + 0.035 * i) * (1 + 0.3 * clickAt(tau)), 1, clickAt(tau));
}
// Try another way: they unwind from round him one by one into a single line out to his side, as if a
// pencil were drawing it; then the drawing ("Show me") takes over. Gentle: no click.
function anotherAt(i, tau, t) {
  const home = ringAt((i / 16) * TAU + 0.3 * t, 1.9, 0.3, 0, -0.1);
  const s = i / 15, path = [1.1 + 2.6 * s, -0.5 - 0.9 * s + 0.35 * Math.sin(s * TAU), 0.3];
  const k = easeOut((tau - 0.25 - 0.045 * i) / 0.4);
  // then the drawing takes over: the line's spheres shrink away into it (none flies back)
  return pt([0, 1, 2].map(q => lerp(home[q], path[q], k)), 0.12 * (1 - smooth((tau - 2.2) / 0.4)), 1);
}
const glideF = x => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };

const ACT_AT = { fixed: fixedAt, three: threeAt, five: fiveAt, ten: tenAt, done: doneAt, track: trackAt, pass: passAt, another: anotherAt };
// opts.flourish (the rare surprise): after the click a wave of hops runs through his spheres, one after
// another, like proud's wave (1.8 s to about 2.55 s)
export function actPoint(name, i, tau, t, opts = null) {
  const A = ACTS[name];
  if (!A) return fieldPoint('calm', i, tau, t);
  if (i >= A.n) { const p = actPoint(name, i % A.n, tau, t, opts); return { ...p, size: 0, a: 0, hot: 0 }; }
  const p = ACT_AT[name](i, tau, t);
  if (opts && opts.flourish) { const k = (tau - 1.8 - (0.4 * i) / A.n) / 0.35; if (k > 0 && k < 1) p.y += 0.5 * Math.sin(Math.PI * k); }
  return p;
}
