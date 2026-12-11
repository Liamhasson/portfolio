// A small kit for writing drawings as data: one function per primitive, plus a few helpers to place and repeat
// shapes. Everything here returns plain objects (the sketch spec's `prims`); nothing is random.

const r2 = v => Math.round(v * 100) / 100 + 0;   // (+ 0: never -0)

/** A faint straight construction line. */
export const guide = (x0, y0, x1, y1) => ({ k: 'guide', a: [x0, y0], b: [x1, y1] });
/** A faint construction ellipse. */
export const gring = (cx, cy, rx, ry = rx, rot = 0) => ({ k: 'ellipse', cx, cy, rx, ry, rot, layer: 'guide', passes: 1 });
/** A straight stroke. */
export const line = (x0, y0, x1, y1, o = {}) => ({ k: 'line', a: [x0, y0], b: [x1, y1], ...o });
/** A path: "M x y L x y Q cx cy x y C ax ay bx by x y Z". Each M starts a new stroke. */
export const path = (d, o = {}) => ({ k: 'path', d, ...o });
/** A stroke through a list of points. */
export const poly = (pts, o = {}) => ({ k: 'path', pts, ...o });
/** An ellipse, drawn in one loop. */
export const ellipse = (cx, cy, rx, ry = rx, o = {}) => ({ k: 'ellipse', cx, cy, rx, ry, ...o });
const area = (k, shape, o) => ({ k, ...(typeof shape === 'string' ? { d: shape } : Array.isArray(shape) ? { pts: shape } : shape), ...o });
/** Hatching inside an outline (a path string, a list of points, or { cx, cy, rx, ry, rot }). */
export const hatch = (shape, o = {}) => area('hatch', shape, o);
/** Rubbed tone inside an outline. */
export const tone = (shape, o = {}) => area('tone', shape, o);
/** Dots: [[x, y, r?], ...]. */
export const dots = (at, o = {}) => ({ k: 'dots', at, ...o });

/** Options for finer, lighter marks. */
export const fine = (o = {}) => ({ layer: 'detail', ...o });

/** A box as four separate strokes, the way a hand draws one. */
export const box = (x, y, w, h, o = {}) => path(`M ${x} ${y} L ${x + w} ${y} M ${x + w} ${y} L ${x + w} ${y + h} M ${x + w} ${y + h} L ${x} ${y + h} M ${x} ${y + h} L ${x} ${y}`, o);

/** A point mapper: scale by s, turn by rot (radians), then move to (x, y). */
export function tf({ x = 0, y = 0, s = 1, rot = 0 } = {}) {
  const c = Math.cos(rot) * s, n = Math.sin(rot) * s;
  return (px, py) => [r2(x + px * c - py * n), r2(y + px * n + py * c)];
}

/** Primitives written around (0, 0), placed on the sheet. Hatching keeps the hand's own angle. */
export function place(prims, t) {
  const f = tf(t), s = t.s ?? 1, rot = t.rot ?? 0;
  const d = str => {
    const tok = str.replace(/,/g, ' ').trim().split(/\s+/), out = [];
    for (let i = 0; i < tok.length;) {
      if (/^[A-Za-z]$/.test(tok[i])) out.push(tok[i++]);
      else { out.push(...f(+tok[i], +tok[i + 1])); i += 2; }
    }
    return out.join(' ');
  };
  return prims.map(p => {
    const q = { ...p };
    if (p.a) q.a = f(...p.a);
    if (p.b) q.b = f(...p.b);
    if (p.d) q.d = d(p.d);
    if (p.pts) q.pts = p.pts.map(([x, y]) => f(x, y));
    if (p.cx !== undefined) { [q.cx, q.cy] = f(p.cx, p.cy); q.rx = p.rx * s; q.ry = (p.ry ?? p.rx) * s; q.rot = (p.rot ?? 0) + rot; }
    if (p.at) q.at = p.at.map(([x, y, r]) => (r === undefined ? f(x, y) : [...f(x, y), r * s]));
    return q;
  });
}

/** Points on an arc, angles in degrees, measured the usual way (0 = right, 90 = up on the sheet). */
export function arc(cx, cy, r, from, to, n = 16) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = ((from + (to - from) * (i / n)) * Math.PI) / 180; pts.push([r2(cx + Math.cos(a) * r), r2(cy - Math.sin(a) * r)]); }
  return pts;
}

/** A point and its direction on a cubic curve. */
export function cubicAt(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const pt = [0, 1].map(i => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]);
  const tan = [0, 1].map(i => 3 * u * u * (p1[i] - p0[i]) + 6 * u * t * (p2[i] - p1[i]) + 3 * t * t * (p3[i] - p2[i]));
  const l = Math.hypot(tan[0], tan[1]) || 1;
  return { x: pt[0], y: pt[1], dx: tan[0] / l, dy: tan[1] / l };
}

/** A point on a quadratic curve. */
export function quadAt(p0, c, p1, t) {
  const u = 1 - t;
  return [r2(u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0]), r2(u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1])];
}

/** A water drop at (x, y), its point turned to `rot` (0 = point up): its outline, and a little shade so it reads as full. */
export function drop(x, y, s = 1, o = {}, rot = 0) {
  return place([
    path('M 0 -6.5 C 4.8 -0.5 4.5 5 0 5 C -4.5 5 -4.8 -0.5 0 -6.5', { passes: 2, ...o }),
    hatch('M 0.5 -2 C 3.6 0.5 3.4 4.2 0 4.2 C -3 4.2 -3.4 1.5 -2.2 -0.5 Z', { gap: 1.7, ...o }),
  ], { x, y, s, rot });
}

/**
 * Marks drifting along a curve from p0 to p1 (bent by c), for air and the like: n dots, loose and far apart at
 * first, closer and smaller as they arrive, each with a short tail behind it that shows which way it is going.
 * Returned in drawing order (far to near), so the draw-on moves the way the marks do.
 */
export function flow(p0, c, p1, n, o = {}, { r0 = 2.1, r1 = 1.2, tail = 6 } = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const k = n > 1 ? i / (n - 1) : 1, t = 1 - (1 - k) * (1 - k) * 0.55 - (1 - k) * 0.45;
    const [x, y] = quadAt(p0, c, p1, t), [bx, by] = quadAt(p0, c, p1, Math.max(0, t - 0.04));
    const len = tail * (1 - k * 0.8), d = Math.hypot(x - bx, y - by) || 1, r = r2(r0 + (r1 - r0) * k);
    if (i < n - 1 && t > 0.03) out.push(line(r2(x - ((x - bx) / d) * (len + r)), r2(y - ((y - by) / d) * (len + r)), r2(x - ((x - bx) / d) * r * 0.6), r2(y - ((y - by) / d) * r * 0.6), { layer: 'detail', passes: 1, over: [0, 0.3], alpha: 0.8, ...o }));
    out.push(dots([[x, y, r]], o));
  }
  return out;
}
