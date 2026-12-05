// The hand. A sketch is described as clean primitives (lines, paths, ellipses, areas to hatch); this turns them
// into the strokes a hand would make, the way Liam's portfolio desk notes do it:
// - construction guides: long, straight, faint, running past what they construct;
// - every line a loose stroke that bows a little, trembles a little and runs on past its end;
// - lines gone over more than once, the passes not quite on top of each other;
// - circles in one loop that wanders off the radius and overlaps past its start;
// - hatching: quick parallel strokes, trimmed unevenly at their ends;
// - tone: a faint wash inside an uneven edge, with a few broad streaks rubbed across it.
// Pure geometry, no canvas. Deterministic: a seed draws the same strokes every time.

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const pick = (R, [a, b]) => lerp(a, b, R());

export const HAND = {
  step: 2.5,                 // px between a stroke's points (also the grain's size along the line)
  overshoot: [1, 4.5],       // px a stroke runs past its end (its start, half that)
  bow: 0.012,                // a straight line's bow, as a share of its length...
  bowMax: 2.2,               // ...at most this many px
  wobble: 0.5,               // the hand's slow tremor (px)
  secondPass: [0.4, 0.66],   // how strong the second pass is
  ringOverlap: [0.05, 0.16], // turns a loop runs past its start
  ringWarp: 0.035,           // how far a loop wanders off its radius (share)
  hatchGap: 3.2,
  hatchAngle: -0.95,         // radians: lower left to upper right, a right hand's hatching
  hatchTrim: 0.22,           // share of a hatch stroke its ends may fall short
};

/** A seeded generator: the same seed gives the same numbers in [0, 1). */
export function rng(seed) {
  let a = (Math.imul(seed | 0, 2654435761) >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Text to a whole number (FNV-1a), for seeds. */
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** "M x y L x y Q cx cy x y C c1x c1y c2x c2y x y Z" (absolute) to polylines, one per M. */
export function parsePath(d) {
  const tok = String(d).replace(/,/g, ' ').trim().split(/\s+/);
  const out = [];
  let cur = null, i = 0;
  const num = () => Number(tok[i++]);
  while (i < tok.length) {
    const c = tok[i++];
    if (c === 'M') { cur = [[num(), num()]]; out.push(cur); }
    else if (c === 'L') cur.push([num(), num()]);
    else if (c === 'Q') {
      const [x0, y0] = cur.at(-1), cx = num(), cy = num(), x = num(), y = num();
      for (let k = 1; k <= 12; k++) {
        const t = k / 12, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, e = t * t;
        cur.push(k === 12 ? [x, y] : [a * x0 + b * cx + e * x, a * y0 + b * cy + e * y]);
      }
    } else if (c === 'C') {
      const [x0, y0] = cur.at(-1), ax = num(), ay = num(), bx = num(), by = num(), x = num(), y = num();
      for (let k = 1; k <= 18; k++) {
        const t = k / 18, u = 1 - t, a = u * u * u, b = 3 * u * u * t, e = 3 * u * t * t, f = t * t * t;
        cur.push(k === 18 ? [x, y] : [a * x0 + b * ax + e * bx + f * x, a * y0 + b * ay + e * by + f * y]);
      }
    } else if (c === 'Z') cur.push([cur[0][0], cur[0][1]]);
    else if (c !== '') throw new Error(`pencil: unknown path command "${c}" in "${d}"`);
  }
  return out;
}

const length = poly => { let L = 0; for (let i = 1; i < poly.length; i++) L += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]); return L; };

/** A polyline resampled every `step` px. */
function resample(poly, step) {
  const out = [poly[0]];
  let carry = 0;
  for (let i = 1; i < poly.length; i++) {
    const [x0, y0] = poly[i - 1], [x1, y1] = poly[i], L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 1e-9) continue;
    let d = step - carry;
    while (d <= L) { const t = d / L; out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); d += step; }
    carry = L - (d - step);
  }
  const last = poly[poly.length - 1], tail = out[out.length - 1];
  if (Math.hypot(last[0] - tail[0], last[1] - tail[1]) > 0.4) out.push(last);
  return out;
}

/** The part of a polyline between the shares f0 and f1 of its length. */
function slice(poly, f0, f1) {
  const L = length(poly), a = L * f0, b = L * f1, out = [];
  let acc = 0;
  for (let i = 1; i < poly.length; i++) {
    const [x0, y0] = poly[i - 1], [x1, y1] = poly[i], l = Math.hypot(x1 - x0, y1 - y0);
    if (l < 1e-9) continue;
    const s0 = acc, s1 = acc + l;
    if (s1 >= a && s0 <= b) {
      const t0 = Math.max(0, (a - s0) / l), t1 = Math.min(1, (b - s0) / l);
      if (!out.length) out.push([x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0]);
      out.push([x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1]);
    }
    acc = s1;
  }
  return out.length > 1 ? out : poly;
}

/** A loose straight stroke from a to b: overshooting its ends, bowed, trembling a little. */
function roughLine(a, b, R, over = HAND.overshoot, bowK = 1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const o0 = pick(R, over) * 0.5, o1 = pick(R, over);
  const j0 = (R() - 0.5) * 0.9, j1 = (R() - 0.5) * 0.9;
  const bow = (R() * 2 - 1) * Math.min(L * HAND.bow, HAND.bowMax) * bowK;
  const ph = R() * TAU, fr = 0.03 + R() * 0.035;   // the tremor's wave is 100 to 200 px long: short strokes stay clean
  const n = Math.max(2, Math.ceil((L + o0 + o1) / HAND.step));
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, along = -o0 + t * (L + o0 + o1);
    const off = lerp(j0, j1, t) + bow * 4 * t * (1 - t) + HAND.wobble * 0.8 * (Math.sin(ph + along * fr) - Math.sin(ph));
    pts.push([a[0] + ux * along + nx * off, a[1] + uy * along + ny * off]);
  }
  return pts;
}

/** A clean polyline made loose: shifted a touch, trembling along its normal, its end running on a little. */
function loosen(poly, R, { amp = HAND.wobble, shift = 0.5, over = 1 } = {}) {
  const pts = resample(poly, HAND.step);
  const sx = (R() - 0.5) * 2 * shift, sy = (R() - 0.5) * 2 * shift, ph = R() * TAU, ph2 = R() * TAU;
  const on = pick(R, HAND.overshoot) * over;
  const out = [];
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
    if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]);
    let nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    const w = amp * (Math.sin(ph + s * 0.055) * 0.7 + Math.sin(ph2 + s * 0.019) * 0.6);
    out.push([p[0] + sx + nx * w, p[1] + sy + ny * w]);
  }
  if (on > 0.2 && out.length > 1) {   // the end runs on past where it should stop
    const [x1, y1] = out[out.length - 1], [x0, y0] = out[out.length - 2], L = Math.hypot(x1 - x0, y1 - y0) || 1;
    out.push([x1 + ((x1 - x0) / L) * on, y1 + ((y1 - y0) / L) * on]);
  }
  return out;
}

/** One loop of an ellipse the way a hand draws it: wandering off the radius, overlapping past its start. */
function loop(cx, cy, rx, ry, rot, R, pass, { start, turns, warp = HAND.ringWarp } = {}) {
  const r = Math.max(rx, ry), k = pass ? 1.7 : 1;
  const ox = (R() - 0.5) * r * 0.05 * k, oy = (R() - 0.5) * r * 0.05 * k;
  const a0 = (start ?? R() * TAU) + (pass ? (R() - 0.5) * 1.2 : 0), ph = R() * TAU;
  const sweep = TAU * (turns ?? (pass ? pick(R, [0.5, 0.9]) : 1 + pick(R, HAND.ringOverlap)));
  const drift = (R() - 0.5) * 0.06;   // a slight spiral: the loop doesn't land on itself
  const circ = TAU * Math.sqrt((rx * rx + ry * ry) / 2) * Math.abs(sweep) / TAU;
  const n = Math.max(10, Math.ceil(circ / HAND.step));
  const c = Math.cos(rot), s = Math.sin(rot), pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = a0 + t * sweep;
    const f = 1 + warp * Math.sin(2 * a + ph) + drift * t;
    const ex = Math.cos(a) * rx * f, ey = Math.sin(a) * ry * f;
    pts.push([cx + ox + ex * c - ey * s, cy + oy + ex * s + ey * c]);
  }
  return pts;
}

/** Where the line (px, py) + t·(ux, uy) is inside a closed polygon: a list of [t0, t1]. */
export function clipLine(px, py, ux, uy, poly) {
  const ts = [];
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
    const ex = bx - ax, ey = by - ay, den = ux * ey - uy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const s = ((ax - px) * uy - (ay - py) * ux) / den;
    if (s < 0 || s >= 1) continue;
    ts.push(((ax - px) * ey - (ay - py) * ex) / den);
  }
  ts.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i + 1 < ts.length; i += 2) if (ts[i + 1] - ts[i] > 1e-9) out.push([ts[i], ts[i + 1]]);
  return out;
}

/** A primitive's outline as a closed polygon: its path, its points, or its ellipse. */
function outline(p) {
  if (p.d) return parsePath(p.d).flat();
  if (p.pts) return p.pts;
  const n = 36, c = Math.cos(p.rot ?? 0), s = Math.sin(p.rot ?? 0), out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, ex = Math.cos(a) * p.rx, ey = Math.sin(a) * (p.ry ?? p.rx);
    out.push([p.cx + ex * c - ey * s, p.cy + ex * s + ey * c]);
  }
  return out;
}

const DEFAULT_LAYER = { guide: 'guide', line: 'line', path: 'line', ellipse: 'line', hatch: 'hatch', tone: 'tone', dots: 'dot' };

/**
 * A sketch's primitives drawn by hand: its strokes, in the order they were written.
 * Each stroke: { pts: [[x, y], ...], layer, alpha, accent, tag, bold, phase, pace, prim }.
 * `layer` is how it is drawn (guide, line, detail, hatch, tone, wash, dot); `phase`, if a primitive sets one, is when.
 */
export function marksOf(prims, seed) {
  const marks = [];
  prims.forEach((p, index) => {
    const R = rng(Math.imul(seed | 0, 7919) + index * 104729 + 13);
    const layer = p.layer ?? DEFAULT_LAYER[p.k];
    const base = { layer, accent: !!p.accent, tag: p.tag ?? null, bold: !!p.bold, phase: p.phase ?? null, pace: p.pace ?? 1, prim: index };
    const add = (pts, alpha = 1, more) => marks.push({ pts, alpha: alpha * (p.alpha ?? 1), ...base, ...more });
    const passAlpha = pass => (pass ? pick(R, HAND.secondPass) : 1);
    const guide = (a, b) => marks.push({ pts: roughLine(a, b, R, [0, 0], 0.15), alpha: pick(R, [0.7, 1]), ...base, layer: 'guide', accent: false, tag: null, bold: false, phase: null, pace: 1 });

    if (p.k === 'guide') {
      add(roughLine(p.a, p.b, R, [0, 0], 0.15), pick(R, [0.7, 1]));
    } else if (p.k === 'line') {
      const passes = p.passes ?? (layer === 'line' ? 2 : 1);
      for (let pass = 0; pass < passes; pass++) add(roughLine(p.a, p.b, R, p.over ?? HAND.overshoot), passAlpha(pass));
    } else if (p.k === 'path') {
      const passes = p.passes ?? (layer === 'line' ? 2 : 1);
      const subs = p.pts ? [p.pts] : parsePath(p.d);
      for (const sub of subs) for (let pass = 0; pass < passes; pass++) {
        // going over a line again: most of it, a little off, a little looser
        const part = pass ? slice(sub, R() * 0.22, 1 - R() * 0.22) : sub;
        add(loosen(part, R, { amp: (p.amp ?? HAND.wobble) * (pass ? 1.3 : 1), shift: pass ? 1.0 : 0.4, over: p.over ?? 1 }), passAlpha(pass));
      }
    } else if (p.k === 'ellipse') {
      const { cx, cy, rx } = p, ry = p.ry ?? rx, rot = p.rot ?? 0;
      if (p.guides) {   // its axes first, running past it
        const c = Math.cos(rot), s = Math.sin(rot), reach = typeof p.guides === 'number' ? [p.guides * 0.94, p.guides * 1.06] : [1.25, 1.6];
        const kx = rx * pick(R, reach), ky = ry * pick(R, reach);
        guide([cx - c * kx, cy - s * kx], [cx + c * kx, cy + s * kx]);
        guide([cx + s * ky, cy - c * ky], [cx - s * ky, cy + c * ky]);
      }
      const passes = p.passes ?? (layer === 'line' ? 2 : 1);
      for (let pass = 0; pass < passes; pass++) add(loop(cx, cy, rx, ry, rot, R, pass, p), layer === 'guide' ? pick(R, [0.7, 1]) : passAlpha(pass));
    } else if (p.k === 'hatch') {
      const poly = outline(p), ang = p.angle ?? HAND.hatchAngle, gap = p.gap ?? HAND.hatchGap;
      const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
      let d0 = Infinity, d1 = -Infinity;
      for (const [x, y] of poly) { const d = x * nx + y * ny; d0 = Math.min(d0, d); d1 = Math.max(d1, d); }
      for (let d = d0 + gap * (0.3 + 0.5 * R()); d < d1; d += gap * pick(R, [0.8, 1.2])) {
        for (const [a, b] of clipLine(nx * d, ny * d, ux, uy, poly)) {
          const L = b - a;
          if (L < 2) continue;
          const t0 = a + L * HAND.hatchTrim * R() * 0.5, t1 = b - L * HAND.hatchTrim * R();
          add(roughLine([nx * d + ux * t0, ny * d + uy * t0], [nx * d + ux * t1, ny * d + uy * t1], R, [0, 0.8], 0.5), pick(R, [0.6, 1]));
        }
      }
    } else if (p.k === 'tone') {
      // graphite rubbed in with a finger: a faint even wash inside an uneven edge, then a few broad streaks at
      // about the hatching's angle, each a little stronger or weaker
      const poly = outline(p), gap = p.gap ?? 4.2;
      const edge = resample([...poly, poly[0]], 6).slice(0, -1).map(([x, y], i, all) => {
        const a = all[(i + all.length - 1) % all.length], b = all[(i + 1) % all.length];
        let nx = -(b[1] - a[1]), ny = b[0] - a[0];
        const nl = Math.hypot(nx, ny) || 1, j = (R() - 0.5) * 2.2;
        return [x + (nx / nl) * j, y + (ny / nl) * j];
      });
      add(edge, 1, { layer: 'wash' });
      let cx = 0, cy = 0;
      for (const [x, y] of poly) { cx += x / poly.length; cy += y / poly.length; }
      let D = 0;
      for (const [x, y] of poly) D = Math.max(D, Math.hypot(x - cx, y - cy));
      for (let d = -D + gap * R(); d < D; d += gap * pick(R, [0.6, 1.4])) {
        const a = (p.angle ?? HAND.hatchAngle) + (R() - 0.5) * 0.24, ux = Math.cos(a), uy = Math.sin(a);
        const ox = cx - uy * d, oy = cy + ux * d, alpha = pick(R, [0.35, 1.25]);
        for (const [t0, t1] of clipLine(ox, oy, ux, uy, poly)) {
          const L = t1 - t0;
          if (L < 5) continue;
          const e0 = t0 + 1.5 + L * R() * 0.2, e1 = t1 - 1.5 - L * R() * 0.2;   // short of the edge, unevenly
          add([[ox + ux * e0, oy + uy * e0], [ox + ux * e1, oy + uy * e1]], alpha);
        }
      }
    } else if (p.k === 'dots') {
      // a dot: the pencil pressed and turned on the spot. Its stroke is as wide as the dot, so it is solid.
      for (const [x, y, r = p.r ?? 1.5] of p.at) {
        const a0 = R() * TAU, pts = [];
        for (let i = 0; i <= 6; i++) { const a = a0 + (i / 5) * TAU, f = r * (0.3 + R() * 0.16); pts.push([x + Math.cos(a) * f, y + Math.sin(a) * f]); }
        add(pts, 1, { size: r });
      }
    } else throw new Error(`pencil: unknown primitive "${p.k}"`);
  });
  return marks;
}

export { length as polyLength, roughLine, resample };
