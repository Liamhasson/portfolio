/* The Challenges' diagrams in the hand of his look's sketchbook (Liam, 7 Dec 2026: "the same pencil-like paint" as the
   character sketches). As there: every line is two or three loose overlapping passes that overshoot their ends, the
   second lighter and wobblier, a third partial where the hand went over it again; circles go round more than once; a
   wall or a filled dot is hatched by hand. The grain is the page's (orbit.css masks the drawing with paper noise).
   Pure: points in, SVG path data out, seeded so the server and the browser draw the same lines. */

export type XY = readonly [number, number];

/** A small seeded random (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Path data (M, L and C only, absolute) as a polyline, each curve cut into `per` pieces. */
export function sample(d: string, per = 18): XY[] {
  const n = d.match(/[MLC]|-?\d*\.?\d+/g) ?? [];
  const out: XY[] = [];
  let cmd = "", i = 0;
  const num = () => Number(n[i++]);
  while (i < n.length) {
    if (/[MLC]/.test(n[i])) cmd = n[i++];
    if (cmd === "M" || cmd === "L") out.push([num(), num()]);
    else if (cmd === "C") {
      const p0 = out[out.length - 1], p1: XY = [num(), num()], p2: XY = [num(), num()], p3: XY = [num(), num()];
      for (let k = 1; k <= per; k++) {
        const t = k / per, u = 1 - t;
        out.push([
          u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
          u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
        ]);
      }
    } else i++;
  }
  return out;
}

/** Even points along a polyline, about `step` apart, with the total length. */
function resample(pts: readonly XY[], step: number): { pts: XY[]; len: number } {
  const seg: number[] = [];
  let len = 0;
  for (let k = 1; k < pts.length; k++) { const s = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(s); len += s; }
  const m = Math.max(2, Math.ceil(len / step));
  const out: XY[] = [];
  let k = 0, acc = 0;
  for (let j = 0; j <= m; j++) {
    const at = (len * j) / m;
    while (k < seg.length - 1 && acc + seg[k] < at) { acc += seg[k]; k++; }
    const t = seg[k] ? Math.min(1, (at - acc) / seg[k]) : 0;
    out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t]);
  }
  return { pts: out, len };
}

const fmt = (pts: readonly XY[]) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");

/** One pass of the hand along `pts`: a slow sideways wobble of about `wob` units, overshooting each end by `over`,
 *  and kept to the stretch `from`..`to` (0 to 1) of the line. */
function pass(pts: readonly XY[], r: () => number, wob: number, over: number, from = 0, to = 1): string {
  const { pts: p, len } = resample(pts, 5);
  const ph = [r() * 6.283, r() * 6.283], f = Math.max(1, len / 220);
  const n = p.length - 1;
  const at = (j: number): XY => {
    const a = p[Math.max(0, j - 1)], b = p[Math.min(n, j + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1;
    const t = j / n;
    const o = wob * (0.65 * Math.sin(6.283 * f * t + ph[0]) + 0.35 * Math.sin(6.283 * f * 2.3 * t + ph[1]));
    return [p[j][0] - (ty / tl) * o, p[j][1] + (tx / tl) * o];
  };
  const j0 = Math.round(from * n), j1 = Math.round(to * n);
  const out: XY[] = [];
  for (let j = j0; j <= j1; j++) out.push(at(j));
  if (over > 0 && out.length > 1) {   // run a little past each end, as a quick hand does
    const [a, b] = [out[0], out[1]], [y, z] = [out[out.length - 2], out[out.length - 1]];
    const s = (u: XY, v: XY, k: number): XY => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [u[0] - ((v[0] - u[0]) / l) * k, u[1] - ((v[1] - u[1]) / l) * k]; };
    if (from === 0) out.unshift(s(a, b, over * (0.4 + r())));
    if (to === 1) out.push(s(z, y, over * (0.4 + r())));
  }
  return fmt(out);
}

export type Pass = { d: string; w: number; o: number; lag: number };

/** A pencil line: the firm pass, a lighter wobblier one, and for longer lines a third partial one.
 *  `w`: stroke width; `o`: opacity; `lag`: how much later it draws (as a share of its draw window). */
export function pencilLine(pts: readonly XY[], seed: number, weight = 1): Pass[] {
  const r = rng(seed);
  const { len } = resample(pts, 5);
  const out: Pass[] = [
    { d: pass(pts, r, 0.9, 3, 0, 1), w: 2.3 * weight, o: 0.92, lag: 0 },
    { d: pass(pts, r, 2.1, 7, 0, 1), w: 1.3 * weight, o: 0.55, lag: 0.06 },
  ];
  if (len > 140) { const a = 0.1 + r() * 0.3; out.push({ d: pass(pts, r, 2.8, 5, a, Math.min(1, a + 0.35 + r() * 0.3)), w: 1 * weight, o: 0.4, lag: 0.12 }); }
  return out;
}

/** A circle drawn freehand: round once and a bit more, then again a touch wider. */
export function pencilCircle(c: XY, rad: number, seed: number, weight = 1): Pass[] {
  const r = rng(seed);
  const loop = (dr: number, turns: number, wob: number) => {
    const st = r() * 6.283, ph = r() * 6.283, steps = Math.max(24, Math.round(rad * 3 * turns));
    const pts: XY[] = [];
    for (let k = 0; k <= steps; k++) {
      const th = st + 6.283 * turns * (k / steps);
      const rr = rad * (1 + dr) + wob * Math.sin(2 * th + ph) + (k / steps) * wob * 0.8;
      pts.push([c[0] + rr * Math.cos(th), c[1] + rr * Math.sin(th)]);
    }
    return fmt(pts);
  };
  return [
    { d: loop(0, 1.12 + r() * 0.2, rad * 0.04 + 0.3), w: 2.2 * weight, o: 0.92, lag: 0 },
    { d: loop(0.07 + r() * 0.06, 1.05 + r() * 0.3, rad * 0.07 + 0.5), w: 1.2 * weight, o: 0.55, lag: 0 },
  ];
}

/** Hand hatching inside a box, diagonal strokes a little bowed with ragged ends, `gap` apart. */
export function hatch(box: { x: number; y: number; w: number; h: number }, seed: number, gap = 8, round = false): string[] {
  const r = rng(seed);
  const out: string[] = [];
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  for (let s = -box.w - box.h; s < box.w + box.h; s += gap * (0.8 + r() * 0.4)) {
    // a 55° stroke: x = s + t * 0.7, y = t, clipped to the box (or to its circle)
    const pts: XY[] = [];
    for (let t = -box.h; t <= box.h * 2; t += 1.5) {
      const x = box.x + s + t * 0.7, y = box.y + t;
      const inside = round ? Math.hypot(x - cx, y - cy) < box.w / 2 * 0.92 : x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
      if (inside) pts.push([x, y]);
    }
    if (pts.length < 3) continue;
    const a = pts[0], b = pts[pts.length - 1];
    const j = () => (r() - 0.5) * 2.4;
    out.push(`M${(a[0] + j()).toFixed(1)} ${(a[1] + j()).toFixed(1)}L${(b[0] + j()).toFixed(1)} ${(b[1] + j()).toFixed(1)}`);
  }
  return out;
}
