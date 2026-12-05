// The Ring (Orbit's world, step 2, 27 Nov 2026; spec docs/superpowers/specs/2026-11-27-orbit-world-design.md):
// the five tabs are panels on the inside of a ring, and she stands in its middle (Liam, 27 Nov: "as if
// we're in the middle of the ring and the pages are the panels of the ring as they are turning around
// us"). Changing tab turns the ring round her: the panel she's going to swings in from her side, nearer
// and bigger, and goes back into its place in front of her, flat; the one she leaves swings away to the
// other side. The camera stays in the middle (no pull-back). Orbit hops to the panel coming in. Pure
// maths, tested in node; js/ring-player.js drives the page.
//
// Panels sit 40° apart, and at rest only the one in front is drawn (the others wait beside her, out of
// sight): nothing ever rests at an angle, so Safari's edge-on limit never bites.
export const RING = {
  step: 40,          // degrees between panels
  inset: 14,         // px between a panel and the screen's side
  behind: 1.1,       // the camera's distance (CSS perspective) × the ring's radius: she's at its middle
  pull: 0, tilt: 0,  // the camera stays put (an earlier pull-back read as a flat move to the side)
  omega: 13, zeta: 0.72,   // the turn's spring: quick, with a little overshoot
};
export const HOP_MS = 760;
const CLEAR = 4;                    // px between neighbours' edges, so they never touch

const clamp01 = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const rad = d => d * Math.PI / 180;
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// The ring for n panels in this view: each panel's angle, its width, the ring's radius R and the
// camera's distance P (the page sets CSS perspective to P). The panels' edges all but meet (one
// continuous ring, no gaps: mid-turn she sees the corner between two pass in front of her), never
// cutting into each other; the camera sits at the ring's middle.
export function ringLayout(n, view, o = RING) {
  const w = view.w - 2 * o.inset, half = w / 2, a = rad(o.step);
  const R = (half + CLEAR) / Math.tan(a / 2);
  return { n, w, step: o.step, R, P: R * o.behind, angles: Array.from({ length: n }, (_, i) => i * o.step) };
}

// Where a panel turned angle° round her sits: x (px to the right of her), z (px nearer than its place
// in front) and how much bigger it looks for it.
export function depthAt(angle, lay) {
  const b = rad(angle), z = lay.R * (1 - Math.cos(b));
  return { x: lay.R * Math.sin(b) + 0, z: z + 0, scale: lay.P / (lay.P - z) };
}

// Panel i when the ring has turned to phi (degrees). visible: in front or on its way (the rest sleep);
// flat: exactly in front (the player then takes its transform off, so its text is sharp).
export function panelPose(i, phi, lay) {
  const angle = lay.angles[i] - phi;
  const flat = Math.abs(angle) < 1e-6;
  const r = v => Math.round(v * 1000) / 1000;
  return {
    angle, flat, visible: Math.abs(angle) < lay.step - 1e-6,
    transform: flat ? 'none' : `translateZ(${r(lay.R)}px) rotateY(${r(-angle)}deg) translateZ(${r(-lay.R)}px)`,
  };
}

// The turn: a spring on the arc's angle, stepped by dt seconds toward target. It can be re-aimed at any
// moment (it carries on from where it is, at the speed it has). It comes to rest exactly on target.
export const settleRing = phi => ({ phi, v: 0, rest: true, pull: 0, tilt: 0 });
export function stepRing(st, target, dt, lay, o = RING) {
  let { phi, v } = st;
  const n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n;
  for (let i = 0; i < n; i++) { v += (-o.omega * o.omega * (phi - target) - 2 * o.zeta * o.omega * v) * h; phi += v * h; }
  if (Math.abs(phi - target) < 0.05 && Math.abs(v) < 2) return settleRing(target);
  // the camera backs off with the speed: nothing at the start, most mid-turn, nothing as it lands
  const f = clamp01(Math.abs(v) / (4 * lay.step)), s = f * f * (3 - 2 * f);
  return { phi, v, rest: false, pull: o.pull * s, tilt: o.tilt * s };
}

// Orbit's jump while the ring turns (Liam, 27 Nov: not up into a corner and back; "jump towards us, get
// a bit bigger, maybe even tilt his face downwards ... and then put him back every time in a different
// way"). He's in the middle of the ring with her, so he doesn't travel: he comes toward us (bigger),
// only a little up, his eyes tipping down to her and glancing to the side the new page swings in from;
// then he goes back to his spot and lands one of five ways (a bank, never the same twice running):
export const LANDINGS = ['settle', 'twirl', 'wobble', 'glance', 'bounce'];
const NEAR_AT = 0.42;               // he's nearest to us this far through
const UP = 0.045;                   // how far up, × the screen's short side
const DRIFT = 0.03;                 // how far toward the page coming in
//
// u: 0..1 through the jump; from: where he is (his spot, or mid-air when a turn is re-aimed); to: his
// spot; dir: +1 the new page comes from the right, -1 from the left; unit: the screen's short side.
// style: one of LANDINGS; size: 0..1, how big this jump is (1.28× to 1.40× nearer).
// Returns his place {x, y, scale} and his pose {lean, turn, squash, look} (look: a point he looks at, or
// null). It never goes further than one jump would, however often it's re-aimed mid-air.
export function hopAt(u, from, to, dir, unit, { style = 'settle', size = 0.5 } = {}) {
  const k = clamp01(u), rest = { lean: 0, turn: 0, squash: 0, look: null };
  if (k === 1) return { place: { ...to }, pose: rest };
  const near = { x: to.x + dir * DRIFT * unit, y: to.y - UP * unit, scale: to.scale * (1.28 + 0.12 * clamp01(size)) };
  const out = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), scale: lerp(a.scale, b.scale, t) });
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const place = k < NEAR_AT ? out(from, near, easeOut(k / NEAR_AT)) : out(near, to, easeInOut((k - NEAR_AT) / (1 - NEAR_AT)));
  const pose = { ...rest };
  // coming toward us: eyes down to her, toward the new page; it fades as he goes back
  const gaze = smooth01(k / 0.18) * (1 - smooth01((k - 0.5) / 0.25));
  if (gaze > 0.01) pose.look = { x: to.x + dir * 0.3 * unit, y: to.y + 0.5 * unit };
  // the landing: from halfway back to the end (v 0..1)
  const v = clamp01((k - 0.55) / 0.45), fade = 1 - v;
  if (k > 0.55) {
    if (style === 'settle') pose.squash = 0.16 * Math.sin(Math.PI * clamp01(v / 0.7)) * fade;
    else if (style === 'twirl') pose.turn = 2 * Math.PI * easeInOut(clamp01(v / 0.85));
    else if (style === 'wobble') pose.lean = 0.24 * Math.sin(2 * Math.PI * 2.5 * v) * fade;
    else if (style === 'glance') { pose.lean = 0.1 * dir * Math.sin(Math.PI * v); pose.look = { x: to.x + dir * 0.45 * unit, y: to.y + 0.05 * unit }; if (v > 0.75) pose.look = null; }
    else if (style === 'bounce') { place.y -= 0.022 * unit * Math.abs(Math.sin(2 * Math.PI * v)) * fade; pose.squash = 0.06 * Math.max(0, Math.sin(4 * Math.PI * v)) * fade; }
  }
  return { place, pose };
}
// A jump re-aimed mid-landing carries his pose on from where it was (w 0..1 across the hand-over). His
// turn goes on round to the nearest full turn (2π looks the same as 0), so a twirl keeps turning
// forward instead of spinning back.
export function blendPose(from, to, w) {
  const k = clamp01(w), lerpK = (a, b) => a + (b - a) * k;
  const turnTo = to.turn + 2 * Math.PI * Math.round((from.turn - to.turn) / (2 * Math.PI));
  return { lean: lerpK(from.lean, to.lean), turn: lerpK(from.turn, turnTo), squash: lerpK(from.squash, to.squash), look: k < 1 ? (from.look || to.look) : to.look };
}
function smooth01(x) { const t = clamp01(x); return t * t * (3 - 2 * t); }
