// Orbit's pencil (SPEC-CLASS §5, §6.3): draws the class's sketches and handwritten lines, stroke by stroke.
// The style is the pencil notes on Liam's portfolio desk, brought to plain canvas 2D: graphite tooth, faint
// construction lines left under the drawing, lines gone over more than once, hatching and rubbed tone.
//
// Deterministic: the same (spec, progress) always gives the same pixels, so a finished sketch can be cached as a
// bitmap and the one being drawn doesn't shimmer between frames. Each spec's strokes are built once, on first use.
//
// A sketch spec: { w, h, seed, seconds?, prims: [...] } in CSS px, (0, 0) top-left. The primitives are in
// js/pencil/hand.js (guide, line, path, ellipse, hatch, tone, dots), each with optional
// { layer, accent, tag, bold, phase, alpha, passes }.
import { compile, compileMarks, RUBBED } from './pencil/compile.js';
import { paint } from './pencil/paint.js';
import { rng, resample, HAND } from './pencil/hand.js';
import { ARROW_DRAW } from './pencil/note.js';
export { FONT, layoutNote, noteDuration, drawNote } from './pencil/note.js';

const INK = '#dfe2ee', ACCENT = '#ff8a4c';

const PACE = 750;   // px of drawing a second, at normal pace
const MIN_S = 3.5, MAX_S = 8;   // a sketch takes this long at normal pace (was 2.6 to 5: too quick to follow once the pencil showed)

/** Seconds to draw a sketch at normal pace. `spec.seconds`, if set, wins. */
export function sketchDuration(spec) {
  if (spec.seconds > 0) return spec.seconds;
  return +Math.max(MIN_S, Math.min(MAX_S, compile(spec).cost / PACE)).toFixed(2);
}

/**
 * Draw a sketch up to `progress` (0..1). (0, 0) is its top-left; units are CSS px.
 * opts: { ink = '#dfe2ee', accent = '#ff8a4c', emphasis }. `emphasis` is a tag (log_fire has 'smoke'):
 * strokes with that tag are drawn in the accent colour, and a little stronger.
 */
export function drawSketch(ctx, spec, progress, opts = {}) {
  const ink = opts.ink ?? INK, accent = opts.accent ?? ACCENT, em = opts.emphasis ?? null;
  const plain = { color: ink }, hot = { color: accent }, lifted = { color: accent, alpha: 1.6, width: 1.3 };
  paint(ctx, compile(spec), progress, b => (b.accent ? hot : em !== null && b.tag === em ? lifted : plain));
}

const rings = new Map();

/** The ring's stroke: once round a flattened ellipse, wandering a little, ending outside where it began. */
function ringMarks(w, h, seed) {
  const R = rng(seed), cx = w / 2, cy = h / 2, rx = w / 2 + 10, ry = h / 2 + 6.5, TAU = Math.PI * 2;
  const around = (a0, turns, grow, drift) => {
    const ph = R() * TAU, n = 96, pts = [];
    for (let i = 0; i <= n * Math.abs(turns); i++) {
      const t = i / (n * Math.abs(turns)), a = a0 + t * turns * TAU;
      const c = Math.cos(a), s = Math.sin(a);
      // a loop round a line of text is squarer than an ellipse
      const k = 1 / Math.pow(Math.pow(Math.abs(c), 2.7) + Math.pow(Math.abs(s), 2.7), 1 / 2.7);
      const off = grow + 1.5 * Math.sin(2 * a + ph) + drift * t;
      pts.push([cx + c * k * (rx + off), cy + s * k * (ry + off * 0.7)]);
    }
    return resample(pts, HAND.step);
  };
  // starts upper right and goes round against the clock, the way a right hand circles a word
  const start = -0.95 + (R() - 0.5) * 0.3;
  return [
    { pts: around(start, -1.07, 0, 3.5), layer: 'line', alpha: 1, accent: true, tag: null, bold: true },
    { pts: around(start - 2.4, -0.4, 1.5, 1), layer: 'detail', alpha: 0.6, accent: true, tag: null, bold: false },
  ];
}

/**
 * A hand-drawn loop around a w × h box whose top-left is (0, 0): once round, overshooting where it closes.
 * It stays within 17 px of the box left and right and 12 px above and below.
 */
function ringOf(w, h) {
  const key = `${Math.round(w)}x${Math.round(h)}`;
  let c = rings.get(key);
  if (!c) {
    const seed = Math.round(w) * 1009 + Math.round(h) * 31 + 7;
    c = compileMarks(ringMarks(Math.round(w), Math.round(h), seed), seed);
    if (rings.size > 64) rings.clear();
    rings.set(key, c);
  }
  return c;
}
export function drawRing(ctx, w, h, progress, opts = {}) {
  const accent = opts.accent ?? ACCENT;
  paint(ctx, ringOf(w, h), progress, () => ({ color: accent }));
}

// ---------- where the pencil is (the visible pen tip, SPEC-CLASS §11) ----------
// The tip is the end of what has been drawn at `progress`: on the stroke being drawn, or where the
// last one ended while the pencil travels to the next. Read from the same compiled strokes the
// painter walks, so it is exactly where the line stops. Writes into `out`; null before the first
// stroke. Deterministic like everything here.
function tipOf(c, progress, out) {
  const p = Math.max(0, Math.min(1, progress));
  if (!(p > 0)) return null;
  if (c.marks && glide(c.marks, p, out)) return out;
  let bestT = -1;
  for (const b of c.buckets) {
    if (b.t0 >= p) continue;
    const { xyt, start, runs } = b;
    for (let r = 0; r < runs; r++) {
      let o = start[r];
      const end = start[r + 1], t0 = xyt[o + 2];
      if (t0 >= p) break;                              // runs start in order: the rest haven't begun
      if (t0 <= bestT) continue;
      bestT = t0;
      // walk to where the pencil is on this run
      let x = xyt[o], y = xyt[o + 1], t = t0;
      for (o += 3; o < end; o += 3) {
        const x1 = xyt[o], y1 = xyt[o + 1], t1 = xyt[o + 2];
        if (t1 <= p) { x = x1; y = y1; t = t1; continue; }
        const f = (p - t) / (t1 - t);
        x += (x1 - x) * f; y += (y1 - y) * f;
        break;
      }
      out.x = x; out.y = y;
    }
  }
  return bestT >= 0 ? out : null;
}
// Between two strokes the pencil is in the air, on its way from where one ended to where the next
// starts (washes and tone are rubbed in, not drawn: it passes over them). Writes into `out` and returns true
// only then; while a stroke is being drawn the strokes themselves say where it is.
function glide(marks, p, out) {
  let prev = null;
  for (const m of marks) {
    if (RUBBED.has(m.layer) || !m.pts.length) continue;
    if (p >= m.t0) { if (p <= m.t1) return false; prev = m; continue; }
    if (!prev) return false;                              // before the first stroke
    const a = prev.pts[prev.pts.length - 1], b = m.pts[0], f = (p - prev.t1) / (m.t0 - prev.t1);
    out.x = a[0] + (b[0] - a[0]) * f; out.y = a[1] + (b[1] - a[1]) * f;
    return true;
  }
  return false;                                           // after the last stroke: where it ended
}
/** Where the pencil is on a sketch at `progress` (sketch px, (0,0) top-left), into `out`; or null. */
export function sketchTip(spec, progress, out = {}) { return tipOf(compile(spec), progress, out); }
/** Where the pencil is on the circled line's ring (same box as drawRing), into `out`; or null. */
export function ringTip(w, h, progress, out = {}) { return tipOf(ringOf(w, h), progress, out); }
/** Where the pencil is on a handwritten note from layoutNote, into `out`; or null. */
export function noteTip(note, progress, out = {}) {
  const p = Math.max(0, Math.min(1, progress));
  if (!(p > 0)) return null;
  const shown = p * note.units;
  let found = false;
  for (let li = 0; li < note.lines.length; li++) {
    for (const run of note.lines[li]) {
      if (run.u0 >= shown) break;
      if (run.arrow) {                                   // along the shaft, then up to write the label
        const t = (Math.min(shown, run.u1) - run.u0) / (run.u1 - run.u0), a = Math.min(1, t / ARROW_DRAW);
        if (t <= ARROW_DRAW || !run.label) { out.x = run.x + run.w * a; out.y = run.tipY; }
        else { out.x = run.x + (run.w - run.labelW) / 2 + run.labelW * ((t - ARROW_DRAW) / (1 - ARROW_DRAW)); out.y = run.labelY; }
        found = true; continue;
      }
      const f = Math.min(shown, run.u1) - run.u0, n = Math.floor(f);
      const edge = n >= run.text.length ? run.w : run.adv[n] + (f - n) * (run.adv[n + 1] - run.adv[n]);
      out.x = run.x + edge; out.y = li * note.lineHeight + note.baseline; found = true;
    }
  }
  for (const u of note.underlines) {
    if (shown <= u.u0) continue;
    const f = Math.min(1, (shown - u.u0) / (u.u1 - u.u0));
    out.x = u.x0 + (u.x1 - u.x0) * f; out.y = u.y; found = true;
  }
  return found ? out : null;
}
