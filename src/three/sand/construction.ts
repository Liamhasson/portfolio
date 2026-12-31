import { BRIEF } from "@/app/lab/sand/brief-geometry";
import { depthAt, type Box, type Tunnel } from "@/lib/hero-drawing";

/**
 * The drawing the sand is made from (Liam, 2026-12-29: "we have these frames that are in the loading of a website, in the
 * transitions ... this can be like a design idea that we use"): the loader's own construction (app/lab/sand/brief.tsx), the
 * square, the circle its corners round into, their hollow points and handles, standing in space round the vortex. It is
 * square to the vortex's axis, so it turns with it and shows where it faces; a second one stands behind, and as the vortex
 * opens a circle slides out along the axis to the mouth. And the tunnels to the skills' frames, their edges and their walls.
 * Here: every line of it, already in perspective on the screen (px), `z` px behind the vortex's middle.
 */
export type P3 = [number, number, number];
export interface Stroke { a: P3; b: P3; strength: number; /** px; 0: whole */ dash: number; /** its strength at `a`, where that is another */ from?: number }
type V = readonly [number, number, number];

export interface ConstructionView {
  /** The vortex's middle (px), the drawing's half side (px), how far the lens is (px). */
  centre: readonly [number, number]; r: number; lens: number;
  /** Where the vortex faces: right, up, toward the visitor (unit); and 0..1, how open it is for the visitor. */
  axis: V; held: number;
  /** 0..1: how far it has drawn itself in. */
  grow: number;
}

const ease = (x: number) => { const t = Math.min(Math.max(x, 0), 1); return t * t * (3 - 2 * t); };
/** The turn from the lens to the axis, the short way. */
function basis([x, y, z]: V): [V, V] {
  const k = 1 / (1 + Math.max(z, -0.99));
  return [[1 - x * x * k, -x * y * k, -x], [-x * y * k, 1 - y * y * k, -y]];
}

const square = (out: Stroke[], [x, y, z]: P3, strength: number, s: number = BRIEF.square) => {
  const h = s / 2, c: P3[] = [[x - h, y - h, z], [x + h, y - h, z], [x + h, y + h, z], [x - h, y + h, z]];
  c.forEach((a, i) => out.push({ a, b: c[(i + 1) % 4], strength, dash: 0 }));
};

export function construction(v: ConstructionView): Stroke[] {
  const out: Stroke[] = [], [e1, e2] = basis(v.axis), g = ease(v.grow);
  if (g <= 0) return out;
  /** A point of the drawing: right and up in its own plane, and forward along the axis (half sides). */
  const at = (u: number, w: number, t: number): P3 => {
    const p = [0, 1, 2].map((i) => (e1[i] * u + e2[i] * w + v.axis[i] * t) * v.r), k = v.lens / Math.max(v.lens - p[2], v.lens * 0.2);
    return [v.centre[0] + p[0] * k, v.centre[1] - p[1] * k, -p[2]];
  };
  const line = (a: P3, b: P3, strength: number, dash = 0) => out.push({ a, b, strength, dash });
  const box = (s: number, t: number, strength: number) => {
    const c = [at(-s, s, t), at(s, s, t), at(s, -s, t), at(-s, -s, t)];
    c.forEach((a, i) => line(a, c[(i + 1) % 4], strength)); return c;
  };
  const ring = (s: number, t: number, strength: number, n = 72) => {
    for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => (k / n) * Math.PI * 2); line(at(Math.cos(a) * s, Math.sin(a) * s, t), at(Math.cos(b) * s, Math.sin(b) * s, t), strength); }
  };
  // the one behind; it comes last, going back
  const back = ease(v.grow * 2 - 1);
  if (back > 0) box(0.94, -0.72 * back, 0.3 * back).forEach((c) => square(out, c, 0.5 * back, 4));
  // the loader's own: dragged out from the middle
  const corners = box(g, 0, 0.62);
  corners.forEach((c) => square(out, c, 1));
  ring(g, 0, 0.5);
  const h = BRIEF.handle * g;
  for (const [x, y] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
    square(out, at(x * g, y * g, 0), 1);
    for (const d of [-1, 1]) { const tip = at(x * g + y * d * h, y * g + x * d * h, 0); line(at(x * g, y * g, 0), tip, 0.8); square(out, tip, 0.9, 2); }
  }
  // its centre lines, a little past the frame
  const over = g * 1.12;
  line(at(-over, 0, 0), at(over, 0, 0), 0.4, 6); line(at(0, -over, 0), at(0, over, 0), 0.4, 6);
  // the mouth: the circle slides out along the axis as it opens
  const open = ease(v.held);
  if (open > 0.01) {
    ring(0.5 + 0.04 * open, 0.86 * open, 0.75 * open);
    for (const [x, y] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) square(out, at(x * (0.5 + 0.04 * open), y * (0.5 + 0.04 * open), 0.86 * open), open);
  }
  return out;
}

const corners = (b: Box): [number, number][] => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
/** The piece of a-b before it goes behind the frame `k` (what is seen of the far corners' edges ends at its side). */
function outside(a: P3, b: P3, k: readonly P3[]): P3 {
  let t = 1;
  k.forEach((p, i) => {
    const q = k[(i + 1) % 4], ex = q[0] - p[0], ey = q[1] - p[1], dx = b[0] - a[0], dy = b[1] - a[1], det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-9) return;
    const at = ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / det, on = ((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / det;
    if (at > 0 && at < t - 1e-6 && on > 1e-4 && on < 1 - 1e-4) t = at;
  });
  return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as P3;
}
/** A tunnel's corners, in the vortex and at its near end, which turns as its frame does (`turn`: each corner's move, px). */
export function tunnelEnds({ far, near, to, turn }: Tunnel, radius: number): [P3[], P3[]] {
  const z0 = depthAt(0) * radius, z1 = depthAt(to) * radius;
  return [corners(far).map(([x, y]): P3 => [x, y, z0]), corners(near).map(([x, y], i): P3 => [x + (turn?.[i][0] ?? 0) * to, y + (turn?.[i][1] ?? 0) * to, z1])];
}
/** How much is seen of the tunnel along it: nothing where it starts, deep in the vortex (Liam, 2026-12-29: "I don't want to
 *  see the origin of the tunnel"). */
const seen = (t: number) => ease(t / 0.55);

/** The tunnels: four long edges out of nothing, and the near end with the frames after it while they are on their way. */
export function tunnelLines(list: readonly Tunnel[], radius: number): Stroke[] {
  const out: Stroke[] = [];
  for (const t of list) {
    const [a, b] = tunnelEnds(t, radius), { to, strength, rings } = t, goal = corners(t.own).map(([x, y], i): P3 => [x + (t.turn?.[i][0] ?? 0), y + (t.turn?.[i][1] ?? 0), 0]);
    a.forEach((p, i) => {
      out.push({ a: p, b: outside(p, b[i], goal), from: 0, strength: 0.9 * seen(to) * strength, dash: 0 });
      if (to < 0.995) out.push({ a: b[i], b: b[(i + 1) % 4], strength: 0.9 * seen(to) * strength, dash: 0 });
    });
    if (to < 0.995) b.forEach((p) => square(out, p, seen(to) * strength));
    for (const o of rings) { const k = corners(o.box), z = depthAt(o.at) * radius; k.forEach((p, i) => out.push({ a: [...p, z], b: [...k[(i + 1) % 4], z], strength: o.strength * seen(o.at) * strength, dash: 0 })); }
  }
  return out;
}

/** A tunnel's wall: its corners in order (far, far, near, near), and how light it is. */
export interface Wall { at: [P3, P3, P3, P3]; strength: number }
/** Lit from above, as the sand is: the floor catches the most, the roof the least; a little less the deeper (the shader's). */
const LIGHT = [0.025, 0.045, 0.085, 0.045];
export const tunnelWalls = (list: readonly Tunnel[], radius: number): Wall[] => list.flatMap((t) => {
  const [a, b] = tunnelEnds(t, radius);
  return a.map((p, i): Wall => { const j = (i + 1) % 4; return { at: [p, a[j], b[i], b[j]], strength: LIGHT[i] * t.strength }; });
});
