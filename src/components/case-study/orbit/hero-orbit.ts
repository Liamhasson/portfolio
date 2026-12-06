/**
 * Orbit's trip in the hero (Liam, round 3): he peeks out from behind the phone's left edge (its top on phones), swings
 * out and around it in a wide eased arc, growing as he comes toward the viewer, and curves back in over its edge, now in
 * front of it. He swaps from under the phone to the top layer only while nothing of him overlaps the phone's projected
 * outline, so he never pops through its body. His resting spot overlaps the phone's edge (lower left on desktop, held
 * near the middle of the first view; upper left on phones), fully in the first view (a phone too short for that: on the
 * corner all the same, below the fold, never over the hero's words) and clear of the app's words and
 * buttons. His moods melt along the trip: Search, Combo, Proud, then Calm.
 *
 * Pure geometry, in px of the scene's box (the hero's own coordinates), from the phone's pose (phone3d.ts).
 */
import { GLASS, GLASS_LAYER, PHONE, DIST, projectGlass, type PhonePose, type PhoneView } from "./phone3d";

export type Pt = { x: number; y: number };
/** a box in scene px: x, y its top-left */
export type Box = { x: number; y: number; w: number; h: number };
/** where he is: his centre (orbit-box px) and his head's radius (px) */
export type OrbitSpot = { x: number; y: number; r: number };

/**
 * The phone and Orbit, in the board's units (--u: 1/1440 of the frame at desktop, 1/390 on phones), in the scene's box.
 * Desktop: board frame 01 (the lean phone; the line where he peeks out is the board's y 712, his head 60 across...),
 * round 6: the whole scene 0.84 x and lifted, so the hero is one screen (orbit.css, --hu).
 * Phones: the board's Mobile 390 frame (a straighter phone; he peeks over its top at x 195, head 30).
 */
export const ORBIT_STAGE = {
  desktop: { phone: { x: 988, y: 526, scale: 2.06, yaw: -16, pitch: 4 }, peek: { x: 750, y: 668, r: 50 } },
  phone: { phone: { x: 195, y: 420, scale: 1.4, yaw: -8, pitch: 8 }, peek: { x: 195, y: 75, r: 30 } },
} as const;
export type StageLayout = keyof typeof ORBIT_STAGE;

/** The engine draws his head at 0.11 x the canvas's short side x his place's scale (js/orbit.js, R0). */
export const HEAD = 0.11;
/** How far his drawing reaches from his centre, × his head's radius (measured in the hero, and from js/orbit.js): his
    spheres ring him 2.7 to each side, and Proud's halo rises 1.9 above; the ellipse adds a little for their lag. */
export const FIGURE = { rx: 2.9, ry: 2.1 } as const;
/** His head and ears (the part of him that must stay off the app's words and buttons), × his head's radius. */
export const HEAD_CLEAR = 1.4;
/** At rest he is Calm: his spheres ring him 2.7 heads to each side and about 1.5 above and below (measured in the hero).
    That ring is kept off the phone's status bar (9:41, the icons) where it can be, so no sphere settles over them. */
export const CALM_RING = { rx: 2.75, ry: 1.6 } as const;
/** His size in front: × his size behind (depth: he comes toward the viewer). */
export const GROW = 1.25;
/** Behind the phone: how far in from its edge his centre sits (× his head's radius: his calm spheres circle out to 2.6,
    so 3.6 keeps the farthest well inside), and how far out when he peeks (his head about 60 % past the edge). */
export const HIDDEN_IN = 3.6, PEEK_OUT = 0.25;

/** The trip's clock, s (the hero's): he swings around the phone from `start` for `dur`. */
export const ORBIT_TRIP = { start: 3.5, dur: 1.8 } as const;   // = HERO_TIMES.tripAt .. tripEnd (a test holds them together)

/** The engine blends mood weights at 4.5/s (js/orbit.js): 95 % of the way in this long, s. */
export const MOOD_BLEND = -Math.log(0.05) / 4.5;
/** His moods along the trip (Liam: Search → Combo → Proud → Calm), each set at `at` (s) and melting in from the last.
    Search as he peeks and looks around, Combo as he swings around, Proud as he arrives in front, Calm for the idle. */
export const ORBIT_MOODS: readonly { at: number; mood: "search" | "combo" | "proud" | "calm" }[] = Object.freeze([
  { at: 2.7, mood: "search" },
  { at: 3.5, mood: "combo" },
  { at: 4.5, mood: "proud" },
  { at: 5.5, mood: "calm" },
]);
/** His moods for a trip that swaps him to the front at `swapAt` (s): Proud never before he is in front, and Calm never
    before Proud has melted in (no two blends stacked). */
export function moodsFor(swapAt: number): { at: number; mood: (typeof ORBIT_MOODS)[number]["mood"] }[] {
  const out = ORBIT_MOODS.map((s) => ({ ...s }));
  for (let i = 1; i < out.length; i++) {
    if (out[i].mood === "proud") out[i].at = Math.max(out[i].at, swapAt);
    out[i].at = Math.max(out[i].at, out[i - 1].at + MOOD_GAP);
  }
  return out;
}
/** The least time between two moods: one blend, and a little to spare. */
export const MOOD_GAP = 0.8;
/** His mood at t (before the first: calm, as the engine starts him), for a trip that swaps at `swapAt`. */
export function moodAt(t: number, swapAt = -Infinity): string {
  let m = "calm";
  for (const s of moodsFor(swapAt)) if (t >= s.at) m = s.mood;
  return m;
}

/** smootherstep: eases in and out with no jolt (zero speed and acceleration at both ends) */
const ease = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------------------------------------------------------------- shapes

/** Distance from p to a convex polygon (0 inside), after squeezing y by `sy` (so an ellipse rx by rx/sy is a circle). */
function polyDist(p: Pt, poly: readonly Pt[], sy = 1): number {
  const px = p.x, py = p.y * sy, n = poly.length;
  let inside = true, best = Infinity, sign = 0;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], ax = a.x, ay = a.y * sy, dx = b.x - ax, dy = b.y * sy - ay;
    const cross = dx * (py - ay) - dy * (px - ax);
    if (cross !== 0) { const s = cross > 0 ? 1 : -1; if (sign === 0) sign = s; else if (s !== sign) inside = false; }
    const L = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L));
    const ex = px - (ax + k * dx), ey = py - (ay + k * dy), d = ex * ex + ey * ey;
    if (d < best) best = d;
  }
  return inside ? 0 : Math.sqrt(best);
}
/** How far his whole figure (the FIGURE ellipse around a head of radius r) is from a polygon: > 0 means clear of it. */
export function figureClearance(p: OrbitSpot, poly: readonly Pt[]): number {
  return polyDist(p, poly, FIGURE.rx / FIGURE.ry) - FIGURE.rx * p.r;
}
/** How far his head and ears are from a polygon: > 0 clear, < 0 overlapping by that much. */
export function headClearance(p: OrbitSpot, poly: readonly Pt[]): number {
  return polyDist(p, poly) - HEAD_CLEAR * p.r;
}
/** How far his calm ring is from a polygon: > 0 clear. */
export function ringClearance(p: OrbitSpot, poly: readonly Pt[]): number {
  return polyDist(p, poly, CALM_RING.rx / CALM_RING.ry) - CALM_RING.rx * p.r;
}
/** Is his whole figure (the FIGURE ellipse around him) inside a convex polygon, the phone's body covering all of him? */
export function figureCovered(p: OrbitSpot, poly: readonly Pt[]): boolean {
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    if (polyDist({ x: p.x + FIGURE.rx * p.r * Math.cos(a), y: p.y + FIGURE.ry * p.r * Math.sin(a) }, poly) > 0) return false;
  }
  return true;
}
/** Is his whole figure inside a box? (the margin left, px; < 0 outside) */
export function figureInside(p: OrbitSpot, b: Box): number {
  return Math.min(p.x - FIGURE.rx * p.r - b.x, b.x + b.w - p.x - FIGURE.rx * p.r, p.y - FIGURE.ry * p.r - b.y, b.y + b.h - p.y - FIGURE.ry * p.r);
}

/** The scene's boxes, as measured (scene px): the stage the phone is drawn in, his canvas's box, the first view (the
    viewport at the top of the page), and the hero's words (its title, line and button: he never rests on them).
    `u`: px per board unit. */
export type HeroBoxes = { layout: StageLayout; u: number; stage: Box; box: Box; view: Box; text?: Box };

/** The phone's pose at rest in its stage (px), from the board's numbers. */
export function restPose(b: HeroBoxes): PhonePose {
  const L = ORBIT_STAGE[b.layout].phone, u = b.u;
  return { yaw: L.yaw, pitch: L.pitch, roll: 0, scale: L.scale * u, x: L.x * u - (b.stage.x + b.stage.w / 2), y: L.y * u - (b.stage.y + b.stage.h / 2) };
}

/** The idle's phone (hero-visual.tsx): floating (s: idle seconds, k: how far the float has faded in), leaning to the
    pointer (lean: -1..1 each way) and brought closer (ck: 0..1). */
export function idlePose(rest: PhonePose, u: number, o: { s: number; k: number; lean: Pt; ck: number }): PhonePose {
  const { s, k, lean, ck } = o;
  return {
    yaw: rest.yaw + Math.sin(s * 0.7) * 1.4 * k + lean.x * 6 + (-6 - rest.yaw) * 0.45 * ck,
    pitch: rest.pitch + Math.sin(s * 0.9 + 1) * 0.8 * k - lean.y * 4,
    roll: Math.sin(s * 0.5 + 2) * 0.6 * k,
    x: rest.x,
    y: rest.y + Math.sin(s * 1.05) * 6 * u * k - 30 * u * ck,
    scale: rest.scale * (1 + 0.12 * ck),
  };
}
/** The idle's farthest leans and floats (the poses his resting spot must keep clear of the app in): the float's
    extremes at once, with the pointer in each corner. */
export function idleExtremes(rest: PhonePose, u: number, ck: number): PhonePose[] {
  const out: PhonePose[] = [];
  for (const lx of [-1, 1]) for (const ly of [-1, 1]) for (const f of [-1, 1]) {
    const p = idlePose(rest, u, { s: 0, k: 0, lean: { x: lx, y: ly }, ck });
    out.push({ ...p, yaw: p.yaw + 1.4 * f, pitch: p.pitch + 0.8 * f, roll: 0.6 * f, y: p.y + 6 * u * f });
  }
  return out;
}

// ---------------------------------------------------------------- the phone, projected

type Project = (pose: PhonePose, x: number, y: number) => Pt;
const K = GLASS_LAYER.scale;
/** the body's margin around the glass, in glass-layer px */
const BEZEL = { x: ((PHONE.width - GLASS.width) / 2) * K, y: ((PHONE.height - GLASS.height) / 2) * K };

/** The phone's outline (its body: a rounded rect around the glass), projected: a convex polygon. */
function bodyOutline(project: Project, pose: PhonePose): Pt[] {
  const x0 = -BEZEL.x, y0 = -BEZEL.y, x1 = GLASS_LAYER.width + BEZEL.x, y1 = GLASS_LAYER.height + BEZEL.y, r = PHONE.radius * K;
  const pts: Pt[] = [];
  const corners: [number, number, number][] = [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]];
  for (const [cx, cy, a0] of corners) for (let i = 0; i <= 6; i++) {
    const a = ((a0 + (i * 90) / 6) * Math.PI) / 180;
    pts.push(project(pose, cx + r * Math.cos(a), cy + r * Math.sin(a)));
  }
  return pts;
}
/** A rect of the glass layer, projected. */
const quad = (project: Project, pose: PhonePose, x: number, y: number, w: number, h: number): Pt[] =>
  [project(pose, x, y), project(pose, x + w, y), project(pose, x + w, y + h), project(pose, x, y + h)];
/**
 * The app's words and buttons, projected: the app's content (it comes within 12 px of the screen's sides: the class's
 * close button; Today's pieces start at 16.5) and the phone's status bar (9:41 and the icons, phone-stage.tsx).
 */
function uiShapes(project: Project, pose: PhonePose): Pt[][] {
  const A = GLASS_LAYER.app;
  return [quad(project, pose, A.x + 12, A.y, 366, A.height), ...statusShapes(project, pose)];
}
/** The status bar's 9:41 and its icons (phone-stage.tsx, glass units), projected. */
function statusShapes(project: Project, pose: PhonePose): Pt[][] {
  return [
    quad(project, pose, 12.85 * K, 13.2 * K, 19.75 * K, 8.5 * K),     // 9:41
    quad(project, pose, 102 * K, 12.3 * K, 44.5 * K, 10 * K),         // signal, wifi, battery
  ];
}

// ---------------------------------------------------------------- his resting spot

/** How much his head must overlap the phone at rest (× his head's radius), and the least gap to the app's words (px per u).
    Desktop counts his head with its ears (HEAD_CLEAR); phones count the head you see (radius 1): its centre within
    HEAD_IN of the phone's outline, so the drawn head itself is over the phone (Liam: overlapping its corner). */
const OVERLAP = 0.2, UI_GAP = 4;
export const HEAD_IN = 0.6;
/** How far his centre is from a polygon's outline, px (0 inside it). */
export const centreDistance = (p: Pt, poly: readonly Pt[]) => polyDist(p, poly);
const rectPoly = (b: Box): Pt[] => [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h }];

/**
 * Where he rests in front, for a phone pose (box px; r: his head there). The spot nearest the layout's target that
 * keeps his whole figure in the first view and his box, his head clear of the app's words and buttons through the
 * idle's leans and floats, and his head overlapping the phone's outline. Desktop target: on the phone's left edge,
 * toward its lower left, but no lower than the middle of the first view. Phones: the phone's upper-left corner.
 */
function endSpot(
  layout: StageLayout, project: Project, pose: PhonePose, poses: PhonePose[], r: number, view: Box, box: Box, u: number, text: Box | null,
): OrbitSpot {
  const body = bodyOutline(project, pose);
  const ui = poses.flatMap((p) => uiShapes(project, p)), status = poses.flatMap((p) => statusShapes(project, p));
  const words = text ? rectPoly(text) : null;
  let T: Pt;
  if (layout === "desktop") {
    const top = project(pose, -BEZEL.x, 0), bot = project(pose, -BEZEL.x, GLASS_LAYER.height);
    const ll = top.y + (bot.y - top.y) * 0.82, y = Math.min(ll, view.y + view.h / 2);
    const f = (y - top.y) / (bot.y - top.y || 1);
    T = { x: top.x + (bot.x - top.x) * f, y };
  } else T = project(pose, -BEZEL.x, -BEZEL.y);
  // over the phone: desktop, his head and ears by OVERLAP; phones, the head you see (its centre within HEAD_IN of the outline)
  const over = (p: OrbitSpot, strict: boolean) => layout === "phone"
    ? polyDist(p, body) <= (strict ? HEAD_IN : 1) * r
    : headClearance(p, body) <= -(strict ? OVERLAP : 0) * r;
  type Rule = { strict: boolean; ring: boolean; inView: boolean };
  const ok = (p: OrbitSpot, k: Rule) =>
    figureInside(p, box) >= 0 && (!k.inView || figureInside(p, view) >= 0) && over(p, k.strict) &&
    (!words || figureClearance(p, words) >= 0) &&
    ui.every((q) => headClearance(p, q) >= UI_GAP * u) && (!k.ring || status.every((q) => ringClearance(p, q) >= 0));
  // the nearest spot that fits: candidates in order of their distance from the target, coarse, then fine around it
  const nearest = (c: Pt, span: number, step: number, k: Rule): OrbitSpot | null => {
    const cand: { x: number; y: number; d: number }[] = [];
    for (let dy = -span; dy <= span + 1e-9; dy += step) for (let dx = -span; dx <= span + 1e-9; dx += step) {
      const x = c.x + dx, y = c.y + dy;
      cand.push({ x, y, d: Math.hypot(x - T.x, y - T.y) });
    }
    cand.sort((a, b) => a.d - b.d);
    for (const q of cand) { const p = { x: q.x, y: q.y, r }; if (ok(p, k)) return p; }
    return null;
  };
  // in the first view if he can be, his calm ring off the status bar if he can still overlap the phone (a phone's corner
  // is right by its 9:41), then his head alone; on a screen too short for him in its first view (a short phone), on the
  // phone all the same, below the fold; last, just touching it
  // (none fits in the first view if it ends above where his figure would reach, over the phone at the least: skip those)
  const bodyTop = Math.min(...body.map((q) => q.y)), viewFits = view.y + view.h >= bodyTop + (FIGURE.ry - HEAD_CLEAR) * r;
  const rules: Rule[] = [];
  for (const inView of viewFits ? [true, false] : [false]) for (const [strict, ring] of [[true, true], [true, false], [false, false]] as const) rules.push({ strict, ring, inView });
  for (const k of rules) {
    const step = Math.max(2, r / 10), coarse = nearest(T, 6 * r, step, k);
    if (coarse) return nearest(coarse, step, 0.5, k) ?? coarse;
  }
  // nothing fits (a tiny box): on the target, kept inside his box (never out over the words)
  const cx = FIGURE.rx * r, cy = FIGURE.ry * r;
  return { x: Math.min(Math.max(T.x, box.x + cx), box.x + box.w - cx), y: Math.min(Math.max(T.y, box.y + cy), box.y + box.h - cy), r };
}

// ---------------------------------------------------------------- the trip

/** His trip around the phone: from his peek to his resting spot along an arc that bulges `bulge` px away from the
    phone (`away`: a unit vector), eased in and out, his size growing all the way; `swapAt` (s): when he goes in front. */
export type Trip = { from: OrbitSpot; to: OrbitSpot; away: Pt; bulge: number; start: number; dur: number; swapAt: number };

/** Where he is on his trip at t (s, the hero's clock): before it, at its start; after it, at its end. */
export function tripAt(trip: Trip, t: number): OrbitSpot {
  const e = ease((t - trip.start) / trip.dur), { from: a, to: b, away: n, bulge: B } = trip, w = B * Math.sin(Math.PI * e);
  return { x: a.x + (b.x - a.x) * e + n.x * w, y: a.y + (b.y - a.y) * e + n.y * w, r: a.r + (b.r - a.r) * e };
}
/** Is he in front of the phone at t? */
export const inFront = (trip: Trip, t: number) => t >= trip.swapAt;

const SAMPLES = 240;
/** The least clearance he needs from the phone's outline at the swap (× his head's radius): the body's depth shows a
    little past its face's outline on the turned side. */
const SWAP_PAD = 0.5;

/**
 * The trip from `from` to `to`: the smallest bulge (from 2 head radii, a quarter at a time) at which his whole figure
 * clears the phone's outline by SWAP_PAD somewhere along the way, and stays in his box all the way. He swaps where he
 * is farthest from the phone, so nothing of him overlaps it then.
 */
function planTrip(from: OrbitSpot, to: OrbitSpot, body: Pt[], box: Box): Trip {
  const c = body.reduce((s, p) => ({ x: s.x + p.x / body.length, y: s.y + p.y / body.length }), { x: 0, y: 0 });
  const dx = to.x - from.x, dy = to.y - from.y, L = Math.hypot(dx, dy) || 1;
  let n = { x: -dy / L, y: dx / L };
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  if (n.x * (mid.x - c.x) + n.y * (mid.y - c.y) < 0) n = { x: -n.x, y: -n.y };
  const { start, dur } = ORBIT_TRIP;
  let fallback: Trip | null = null, fallbackClear = -Infinity;
  for (let B = 2 * from.r; B <= 12 * from.r; B += from.r / 4) {
    const trip: Trip = { from, to, away: n, bulge: B, start, dur, swapAt: start };
    const { at, clear } = widest(trip, body);
    let inside = Infinity;
    for (let i = 0; i <= SAMPLES; i++) inside = Math.min(inside, figureInside(tripAt(trip, start + (i / SAMPLES) * dur), box));
    trip.swapAt = at;
    if (clear >= SWAP_PAD && inside >= 0) return trip;
    if (clear > fallbackClear) { fallbackClear = clear; fallback = trip; }
  }
  return fallback!;
}
/** Where on a trip he is farthest from the phone's outline (s), and how far (× his head's radius). */
function widest(trip: Trip, body: readonly Pt[]): { at: number; clear: number } {
  let clear = -Infinity, at = trip.start;
  for (let i = 0; i <= SAMPLES; i++) {
    const t = trip.start + (i / SAMPLES) * trip.dur, p = tripAt(trip, t), cl = figureClearance(p, body) / p.r;
    if (cl > clear) { clear = cl; at = t; }
  }
  return { at, clear };
}
/** His trip from where he really is (his glide's last place): the same arc to the same spot, its swap moved to where
    this path is farthest from the phone. If that path never clears the phone (he never got to peek: a late frame, a
    start from hidden), the planned trip from his peek instead, whose swap is clear: never a pop through the phone. */
export function tripFrom(trip: Trip, from: OrbitSpot, body: readonly Pt[]): Trip {
  const t: Trip = { ...trip, from }, w = widest(t, body);
  if (w.clear < SWAP_PAD) return trip;
  t.swapAt = w.at;
  return t;
}

// ---------------------------------------------------------------- everything, from the measured boxes

/** His places (box px), the phone's rest pose and view, and his trip, for the measured boxes. */
export function orbitGeometry(b: HeroBoxes) {
  const rest = restPose(b), view: PhoneView = { width: b.stage.w, height: b.stage.h, distance: DIST };
  const off = { x: b.stage.x - b.box.x, y: b.stage.y - b.box.y };
  const project: Project = (pose, x, y) => { const p = projectGlass(pose, view, x, y); return { x: p.x + off.x, y: p.y + off.y }; };
  const S = ORBIT_STAGE[b.layout], r = S.peek.r * b.u;
  const R0 = { x: S.peek.x * b.u - b.box.x, y: S.peek.y * b.u - b.box.y };
  const W = GLASS_LAYER.width, H = GLASS_LAYER.height;
  let peek: OrbitSpot, hidden: OrbitSpot;
  if (b.layout === "phone") {
    const p0 = project(rest, 0, -BEZEL.y), p1 = project(rest, W, -BEZEL.y);
    const edge = p0.y + (p1.y - p0.y) * ((R0.x - p0.x) / (p1.x - p0.x || 1));
    peek = { x: R0.x, y: edge - PEEK_OUT * r, r };
    hidden = { x: R0.x, y: edge + HIDDEN_IN * r, r };
  } else {
    const p0 = project(rest, -BEZEL.x, 0), p1 = project(rest, -BEZEL.x, H);
    const edge = p0.x + (p1.x - p0.x) * ((R0.y - p0.y) / (p1.y - p0.y || 1));
    peek = { x: edge - PEEK_OUT * r, y: R0.y, r };
    hidden = { x: edge + HIDDEN_IN * r, y: R0.y, r };
  }
  const box: Box = { x: 0, y: 0, w: b.box.w, h: b.box.h };
  const firstView: Box = { x: b.view.x - b.box.x, y: b.view.y - b.box.y, w: b.view.w, h: b.view.h };
  const rEnd = r * GROW;
  const closer = idlePose(rest, b.u, { s: 0, k: 0, lean: { x: 0, y: 0 }, ck: 1 });
  const text: Box | null = b.text ? { x: b.text.x - b.box.x, y: b.text.y - b.box.y, w: b.text.w, h: b.text.h } : null;
  const end = endSpot(b.layout, project, rest, [rest, ...idleExtremes(rest, b.u, 0)], rEnd, firstView, box, b.u, text);
  const endCloser = endSpot(b.layout, project, closer, [closer, ...idleExtremes(rest, b.u, 1)], rEnd, firstView, box, b.u, text);
  const body = bodyOutline(project, rest);
  const trip = planTrip(peek, end, body, box);
  const A = GLASS_LAYER.app, a = project(rest, A.x, A.y + A.height / 2), c = project(rest, A.x + A.width, A.y + A.height / 2);
  return {
    rest, view, peek, hidden, end, endCloser, trip, body, text,
    /** the app's words and buttons, projected (for checks) */
    ui: (pose: PhonePose) => uiShapes(project, pose),
    status: (pose: PhonePose) => statusShapes(project, pose),
    outline: (pose: PhonePose) => bodyOutline(project, pose),
    /** a move's size: the app's width here (in the app, its screen's short side) */
    unit: Math.hypot(c.x - a.x, c.y - a.y) || 300,
    /** his place for the engine: centre in box px, scale as a share of the box's short side */
    place: (p: OrbitSpot) => ({ x: p.x, y: p.y, scale: p.r / (HEAD * Math.min(b.box.w, b.box.h)) }),
    firstView,
  };
}
export type OrbitGeometry = ReturnType<typeof orbitGeometry>;
