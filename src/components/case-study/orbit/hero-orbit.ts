/**
 * Orbit's rise in the hero (Liam, 8 Dec 2026: "i want orbit in the hero to rise from the screen bottom's edge and rise
 * to the same ending position it has and show the bounce its spheres have as it lands there"). He waits just below the
 * first view's bottom edge and rises straight up to his resting spot, on the hero's own landing curve (the cards' and
 * the phone's turn: one soft overshoot, settling with no speed left). His spheres trail him on their own springs (the
 * engine's follow, js/orbit.js) and bounce on past him as he lands. He is in front of the phone all the way. His resting
 * spot overlaps the phone's edge (lower left on desktop, held near the middle of the first view; upper left on phones),
 * fully in the first view (a phone too short for that: on the corner all the same, below the fold, never over the hero's
 * words) and clear of the app's words and buttons.
 *
 * Pure geometry, in px of the scene's box (the hero's own coordinates), from the phone's pose (phone3d.ts).
 */
import { GLASS, GLASS_LAYER, PHONE, DIST, projectGlass, type PhonePose, type PhoneView } from "./phone3d";
import { HERO_TIMES, landProgress } from "./hero-timeline";

export type Pt = { x: number; y: number };
/** a box in scene px: x, y its top-left */
export type Box = { x: number; y: number; w: number; h: number };
/** where he is: his centre (orbit-box px) and his head's radius (px) */
export type OrbitSpot = { x: number; y: number; r: number };

/**
 * The phone and Orbit, in the board's units (--u: 1/1440 of the frame at desktop, 1/390 on phones), in the scene's box.
 * Desktop: board frame 01 (the lean phone), round 6: the whole scene 0.84 x and lifted, so the hero is one screen
 * (orbit.css, --hu). Phones: the board's Mobile 390 frame (a straighter phone). `head`: his head's radius at rest (round
 * 3's 50 and 30 behind the phone, × 1.25 as he came to the front: the same size he has always rested at).
 */
export const ORBIT_STAGE = {
  desktop: { phone: { x: 988, y: 526, scale: 2.06, yaw: -16, pitch: 4 }, head: { r: 62.5 } },
  phone: { phone: { x: 195, y: 420, scale: 1.4, yaw: -8, pitch: 8 }, head: { r: 37.5 } },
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
/** His rise's clock, s (the hero's): from `start` for `dur` (= HERO_TIMES.riseAt .. riseEnd). */
export const ORBIT_RISE = { start: HERO_TIMES.riseAt, dur: HERO_TIMES.riseEnd - HERO_TIMES.riseAt } as const;
/** How far below his resting spot he starts at the least (× his head's radius), where his spot is already below the
    first view's edge (a short phone): a rise all the same. And the gap left under his figure at the start. */
export const RISE_MIN = 3, RISE_PAD = 0.25;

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

// ---------------------------------------------------------------- the rise

/** His rise: from just below the first view's bottom edge, straight up to his resting spot. */
export type Rise = { from: OrbitSpot; to: OrbitSpot; start: number; dur: number };

/** Where he starts: under his resting spot, his whole figure below the first view's bottom edge (and at least RISE_MIN
    heads below his spot). */
export function riseFrom(to: OrbitSpot, view: Box): OrbitSpot {
  const y = Math.max(view.y + view.h, to.y + RISE_MIN * to.r) + (FIGURE.ry + RISE_PAD) * to.r;
  return { x: to.x, y, r: to.r };
}
/** Where he is on his rise at t (s, the hero's clock): before it, at its start; after it, at rest. The landing curve
    overshoots his spot a hair and settles on it with no speed left: the stop his spheres bounce on from. */
export function riseAt(rise: Rise, t: number): OrbitSpot {
  const p = landProgress(Math.max(0, Math.min(1, (t - rise.start) / rise.dur))), { from: a, to: b } = rise;
  return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, r: b.r };
}
/** His spin on the way up (Liam, 8 Dec 2026: "make him spin as he rises"): the lab's own whirl (motion.js, the shake's
    spin: two whole turns, fast at first and slowing down, so he ends facing you), run over his rise, which takes the
    lab's 1.2 s. Radians he has turned around himself at t (the engine's pose.spin): 0 before and after it, since whole
    turns look the same as none, so his spheres whirl along only while he spins. */
export const ORBIT_SPIN = { turns: 2 } as const;
export function spinAt(rise: Rise, t: number): number {
  const u = (t - rise.start) / rise.dur;
  return u > 0 && u < 1 ? ORBIT_SPIN.turns * 2 * Math.PI * (1 - Math.pow(1 - u, 3)) : 0;
}

// ---------------------------------------------------------------- everything, from the measured boxes

/** His places (box px), the phone's rest pose and view, and his rise, for the measured boxes. */
export function orbitGeometry(b: HeroBoxes) {
  const rest = restPose(b), view: PhoneView = { width: b.stage.w, height: b.stage.h, distance: DIST };
  const off = { x: b.stage.x - b.box.x, y: b.stage.y - b.box.y };
  const project: Project = (pose, x, y) => { const p = projectGlass(pose, view, x, y); return { x: p.x + off.x, y: p.y + off.y }; };
  const r = ORBIT_STAGE[b.layout].head.r * b.u;
  const box: Box = { x: 0, y: 0, w: b.box.w, h: b.box.h };
  const firstView: Box = { x: b.view.x - b.box.x, y: b.view.y - b.box.y, w: b.view.w, h: b.view.h };
  const closer = idlePose(rest, b.u, { s: 0, k: 0, lean: { x: 0, y: 0 }, ck: 1 });
  const text: Box | null = b.text ? { x: b.text.x - b.box.x, y: b.text.y - b.box.y, w: b.text.w, h: b.text.h } : null;
  const end = endSpot(b.layout, project, rest, [rest, ...idleExtremes(rest, b.u, 0)], r, firstView, box, b.u, text);
  const endCloser = endSpot(b.layout, project, closer, [closer, ...idleExtremes(rest, b.u, 1)], r, firstView, box, b.u, text);
  const body = bodyOutline(project, rest);
  const rise: Rise = { from: riseFrom(end, firstView), to: end, ...ORBIT_RISE };
  const A = GLASS_LAYER.app, a = project(rest, A.x, A.y + A.height / 2), c = project(rest, A.x + A.width, A.y + A.height / 2);
  return {
    rest, view, end, endCloser, rise, body, text,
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
