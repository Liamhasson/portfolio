// From strokes to something a canvas can draw fast, every frame.
// - Each stroke gets its moment in the sketch's 0..1 reveal: in drawing order, by its length, guides and hatching
//   quicker than lines, a short lift of the pencil between strokes and a longer one between phases.
// - Each stroke is cut into short steps, and each step gets a strength: lighter where the pencil lands and lifts,
//   a slow change of pressure along the stroke, and the grain of the paper's tooth (weak in places, now and then
//   nearly skipped). A line is two fine strands side by side, each with its own grain. That is the graphite look.
// - Steps of the same colour, width and strength go into one bucket, joined into runs and thinned where they
//   are straight, so a whole sketch is a few dozen canvas strokes over a few hundred points.
// Built once per sketch and cached; drawing a frame only walks the buckets.
import { marksOf, rng, hash, polyLength } from './hand.js';

/** How each layer is drawn. width in CSS px; pace: how quickly it draws, per px of length (lower = quicker). */
export const STYLE = {
  guide:  { width: 0.8,  alpha: 0.4,   pace: 0.4,  grain: 0.34, skip: 0.1,  taper: 12 },
  line:   { width: 1.6,  alpha: 0.9,   pace: 1,    grain: 0.36, skip: 0.09, taper: 6, strands: 2 },
  detail: { width: 1.1,  alpha: 0.82,  pace: 0.9,  grain: 0.3,  skip: 0.08, taper: 5 },
  hatch:  { width: 0.9,  alpha: 0.6,   pace: 0.45, grain: 0.3,  skip: 0.08, taper: 4, hot: 1.5 },
  tone:   { width: 3.2,  alpha: 0.06,  pace: 0.1,  grain: 0,    skip: 0,    taper: 0 },
  wash:   { width: 0,    alpha: 0.06,  pace: 0.12, grain: 0,    skip: 0,    taper: 0, minLen: 260 },
  dot:    { width: 1.7,  alpha: 0.96,  pace: 1,    grain: 0,    skip: 0,    taper: 0, minLen: 16 },
};
const BOLD = 1.4, ACCENT_WIDTH = 1.15;
const ACCENT_PACE = 1.6;   // the orange key thing is drawn more slowly: it is what the beat is about
const STRAND_MAIN = 0.8, STRAND_GHOST = 0.6, STRAND_APART = 0.42;   // shares of the line's width
const GHOST_SHOWS = 0.6;   // how much of a line its second, lighter strand is there for
const GRAIN_HOP = [2, 5];  // steps the paper's tooth holds before it changes
const STRAIGHT = 0.1;      // px a run's points may sit off a straight line and still be dropped

/** Marks rubbed in rather than drawn as a line: the visible pencil passes over them instead of tracing each. */
export const RUBBED = new Set(['wash', 'tone']);

/** When each kind of stroke is drawn: construction first, the orange key thing last. */
export const PHASE = { guide: 0, line: 1, detail: 2, dot: 2, hatch: 3, tone: 3, wash: 3, accent: 4 };

const LIFT = 7;          // the pencil lifting between strokes, in px of drawing time
const PHASE_LIFT = 42;   // the hand moving on to the next kind of mark
const TRAVEL = 0.3;      // the pencil moving through the air to where the next stroke starts, per px of the way
                         // (twice as quick as drawing a line, so the visible pencil glides there instead of jumping)
const LEVELS = [0.04, 0.06, 0.09, 0.13, 0.18, 0.25, 0.34, 0.45, 0.58, 0.72, 0.86, 1];
const level = a => { let best = 0; for (let i = 1; i < LEVELS.length; i++) if (Math.abs(LEVELS[i] - a) < Math.abs(LEVELS[best] - a)) best = i; return LEVELS[best]; };

const phaseOf = m => m.phase ?? (m.accent ? PHASE.accent : PHASE[m.layer]);

/** A run of [x, y, t] points with the ones on a straight line between their neighbours dropped. */
function thin(run) {
  if (run.length <= 2) return run;
  const out = [run[0]];
  let a = 0;
  while (a < run.length - 1) {
    let b = a + 1;
    for (let j = a + 2; j < run.length; j++) {   // reach as far as every point in between stays on the line a → j
      const [ax, ay] = run[a], dx = run[j][0] - ax, dy = run[j][1] - ay, L = Math.hypot(dx, dy) || 1;
      let ok = true;
      for (let k = a + 1; k < j && ok; k++) ok = Math.abs((run[k][0] - ax) * dy - (run[k][1] - ay) * dx) / L <= STRAIGHT;
      if (!ok) break;
      b = j;
    }
    out.push(run[b]);
    a = b;
  }
  return out;
}

/**
 * Strokes (already in drawing order) to a timeline, buckets and washes.
 * Returns { marks, buckets, washes, cost }: marks with t0/t1 set; cost is the drawing's length in px of drawing time.
 * A bucket: { key, accent, tag, width, alpha, t0, runs, start, xyt }: `runs` polylines; run r is the points
 * start[r] .. start[r + 1] of xyt (three numbers a point: x, y and the moment it is drawn), in the order they start.
 * A wash: { accent, tag, alpha, t0, t1, xy }: an area filled faintly, fading in over t0..t1.
 */
export function compileMarks(marks, seed) {
  // the timeline
  let cost = 0, phase = null, end = null;
  const lens = marks.map(m => polyLength(m.pts));
  marks.forEach((m, i) => {
    const st = STYLE[m.layer], ph = phaseOf(m), drawn = !RUBBED.has(m.layer) && m.pts.length > 0;
    if (i) cost += ph !== phase ? PHASE_LIFT : LIFT * st.pace;
    if (drawn && end) cost += TRAVEL * Math.hypot(m.pts[0][0] - end[0], m.pts[0][1] - end[1]);
    if (drawn) end = m.pts[m.pts.length - 1];
    phase = ph;
    m.c0 = cost;
    cost += Math.max(lens[i], st.minLen ?? 0) * st.pace * (m.pace ?? 1) * (m.accent ? ACCENT_PACE : 1);
    m.c1 = cost;
  });
  const total = cost || 1;
  marks.forEach((m, i) => { m.t0 = m.c0 / total; m.t1 = i === marks.length - 1 ? 1 : m.c1 / total; });

  const map = new Map(), washes = [];
  marks.forEach((m, i) => {
    const st = STYLE[m.layer], R = rng(Math.imul(seed | 0, 31) + i * 7907 + 5), L = lens[i] || 1;
    if (m.layer === 'wash') {
      washes.push({ accent: m.accent, tag: m.tag, alpha: +(st.alpha * m.alpha).toFixed(4), t0: m.t0, t1: m.t1, xy: Float32Array.from(m.pts.flat()) });
      return;
    }
    // a dot's stroke is as wide as the dot; everything else takes its layer's width
    const full = m.size ? m.size * 1.5 : st.width * (m.bold ? BOLD : 1) * (m.accent ? ACCENT_WIDTH : 1);
    const strands = st.strands ?? 1;
    const base = st.alpha * m.alpha * (m.accent ? st.hot ?? 1 : 1);
    const taper = Math.min(st.taper, L / 2), span = m.t1 - m.t0, n = m.pts.length;
    // One strand, or for a line two: the stroke itself, and beside it a lighter one that comes and goes, so the
    // line is fuller where the pencil pressed and thinner where it didn't.
    const S = [];
    for (let s = 0; s < strands; s++) {
      const main = s === 0, two = strands > 1;
      S.push({
        side: two ? full * (main ? -STRAND_APART / 3 : (STRAND_APART * 2) / 3) : 0,
        width: +(two ? full * (main ? STRAND_MAIN : STRAND_GHOST) : full).toFixed(2),
        k: main ? 1 : 0.78, ghost: !main, ph: R() * 6.283, hop: 0, tooth: 0, on: true, run: null, key: '', last: null,
      });
    }
    const close = z => {
      if (!z.run) return;
      let b = map.get(z.key);
      if (!b) map.set(z.key, b = { key: z.key, accent: m.accent, tag: m.tag, width: z.width, alpha: z.lv, t0: m.t0, list: [] });
      b.list.push(thin(z.run));
      z.run = null; z.key = '';
    };
    let acc = 0, prev = null;
    for (let k = 0; k < n; k++) {
      const a = m.pts[Math.max(k - 1, 0)], b = m.pts[Math.min(k + 1, n - 1)], c = m.pts[k];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0];
      const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const l = prev ? Math.hypot(c[0] - prev[0], c[1] - prev[1]) : 0;
      if (prev && l < 1e-6) continue;
      const mid = acc + l / 2, edge = taper ? Math.min(1, Math.min(mid, L - mid) / taper) : 1;
      const t = m.t0 + span * ((acc + l) / L);
      for (const z of S) {
        const pt = [c[0] + nx * z.side, c[1] + ny * z.side, t];
        if (prev) {
          // the grain: the paper's tooth holds for a few steps, then changes; now and then the pencil nearly
          // skips. Steps of the same strength join into one run.
          if (z.hop <= 0) {
            z.hop = GRAIN_HOP[0] + Math.floor(R() * (GRAIN_HOP[1] - GRAIN_HOP[0] + 1));
            z.tooth = R() < st.skip ? 1.7 : R();
            z.on = !z.ghost || R() < GHOST_SHOWS;
          }
          z.hop--;
          if (!z.on) close(z);
          else {
            const al = base * z.k * (0.4 + 0.6 * edge) * (0.87 + 0.13 * Math.sin(z.ph + mid * 0.05)) * (1 - st.grain * z.tooth);
            const lv = level(Math.min(1, Math.max(0, al))), key = `${m.accent ? 1 : 0}|${m.tag ?? ''}|${z.width}|${lv}`;
            if (key !== z.key) {   // the strength changed: this run ends here, the next starts from the same point
              close(z);
              z.run = [z.last, pt]; z.key = key; z.lv = lv;
            } else z.run.push(pt);
          }
        }
        z.last = pt;
      }
      acc += l;
      prev = c;
    }
    for (const z of S) close(z);
  });
  // graphite first, the accent over it; inside each, in the order they first appear
  const buckets = [...map.values()].sort((a, b) => (a.accent - b.accent) || (a.t0 - b.t0));
  for (const b of buckets) {
    b.list.sort((p, q) => p[0][2] - q[0][2]);   // runs in the order they start, so drawing can stop at the first one not yet begun
    b.runs = b.list.length;
    b.start = new Uint32Array(b.runs + 1);
    let n = 0;
    b.list.forEach((r, i) => { b.start[i] = n; n += r.length * 3; });
    b.start[b.runs] = n;
    b.xyt = new Float32Array(n);
    b.list.forEach((r, i) => { let o = b.start[i]; for (const [x, y, t] of r) { b.xyt[o++] = x; b.xyt[o++] = y; b.xyt[o++] = t; } });
    delete b.list;
  }
  return { marks, buckets, washes, cost };
}

const cache = new WeakMap();

/** A sketch spec compiled (once per spec object): { w, h, marks, buckets, washes, cost }. */
export function compile(spec) {
  let c = cache.get(spec);
  if (c) return c;
  const seed = spec.seed ?? hash(`${spec.w}x${spec.h}:${spec.prims.length}`);
  const marks = marksOf(spec.prims, seed);
  marks.forEach((m, i) => { m.order = i; });
  marks.sort((a, b) => (phaseOf(a) - phaseOf(b)) || (a.order - b.order));
  for (const m of marks) m.phase = phaseOf(m);
  c = { w: spec.w, h: spec.h, ...compileMarks(marks, seed) };
  cache.set(spec, c);
  return c;
}
