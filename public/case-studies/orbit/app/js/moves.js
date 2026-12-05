// Orbit's moves: how he travels and comes toward us, in one place. The Orbit lab (character.html)
// plays each one, the dive (js/dive-player.js) uses the jump, and the app uses these and nothing of
// its own, so he moves the same everywhere. Pure maths: a place is { x, y, scale }, as orbit.setPlace.
//
// The rules behind every move:
//   - round, never a hard corner: he starts gently and slows as he arrives
//   - coming toward us is shown by size: bigger is nearer, and he always ends at his own size
//   - his spheres follow on their own springs (js/orbit.js, settings.follow), so a move is the
//     place only: never move the spheres from here
// Travelling between pages without a jump is js/place.js createTraveller (a spring, omega 9).
// Riding along the history line (a little across into turns, a hop or a dip) is worked out from the
// line's camera, so it lives with it: js/lineboard.js, ride.
import { fit, restDown } from './place.js';

export const JUMP_MS = 700;          // the jump into a class (the dive's length)
export const LIFT = 0.3;             // how high the jump's curve is pulled, × the screen's short side
export const NEAR = 1.6;             // how much bigger he is mid-jump, nearest to us
// come closer after a right answer: bigger with her streak (1, 2, 3 and more in a row; js/moments.js)
export const CLOSER_STEPS = Object.freeze([{ k: 1.15, ms: 1100 }, { k: 1.28, ms: 1200 }, { k: 1.42, ms: 1300 }].map(Object.freeze));
export const CLOSER = CLOSER_STEPS[1];   // the lab's Come closer: the middle step

const clamp01 = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);

// The jump: one round arc from one spot to another, up first and then down, coming toward us
// (bigger) in the middle and back to his own size as he lands. u: 0..1; unit: the screen's short side.
export function jumpAt(u, from, to, unit) {
  const t = easeInOut(clamp01(u));
  if (t === 0) return { ...from };
  if (t === 1) return { ...to };
  const top = Math.min(from.y, to.y) - LIFT * unit;
  return {
    x: lerp(from.x, to.x, t),
    y: (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * top + t * t * to.y,
    scale: lerp(from.scale, to.scale, t) * (1 + (NEAR - 1) * Math.sin(Math.PI * t)),
  };
}

// Come closer: in place, he grows toward us quickly (the first quarter), holds a moment, then eases
// back to his own size. u: 0..1 over CLOSER.ms; k: how much bigger (the app grows more with a streak).
// from: his size when it starts, if he is still big from the last one (no snap down first).
export function closerAt(u, base, k = CLOSER.k, from = base.scale) {
  u = clamp01(u);
  const up = easeOut(Math.min(1, u / 0.25)), down = easeInOut(clamp01((u - 0.4) / 0.6));
  return { ...base, scale: lerp(lerp(from, base.scale * k, up), base.scale, down) };
}

// ---------- the lean after an answer (M5, task 7): closer and farther ----------
// Where he leans, as a change to the spot place.js gave him: k = size multiple, fx = sideways shift
// as a share of the visible width. His bottom edge stays where it was, so his line (which sits
// under the spot place.js gave him) and the input never move (§2 rule 7). The result is fitted
// into what is visible with his footprint (place.js fit), so he never leaves the view (§2 rule 1).
//   close   he talks to her about her answer: a little bigger
//   sketch  he looks back at a sketch with her: smaller, to the side
//   far     she reads the question: smaller, out of the middle, so the question is the subject
export const LEANS = Object.freeze({
  close: { k: 1.2, fx: 0 },
  sketch: { k: 0.8, fx: -0.22 },
  far: { k: 0.8, fx: 0.22 },
});
// Reduced motion: he still moves, slowly, with no size change outside 0.9–1.1 (§5, motion proposal M5).
export function leanTarget(name, reduce = false) {
  const l = LEANS[name];
  if (!l) return { k: 1, fx: 0 };
  return reduce ? { k: Math.min(1.1, Math.max(0.9, l.k)), fx: l.fx * 0.6 } : { k: l.k, fx: l.fx };
}

// A critically damped spring on { k, fx }, solved exactly per step.
export function createLean({ omega = 7 } = {}) {
  const cur = { k: 1, fx: 0 }, vel = { k: 0, fx: 0 }, to = { k: 1, fx: 0 };
  return {
    cur, to,
    aim(t) { to.k = t.k; to.fx = t.fx; },
    step(dt, w = omega) {
      for (const q of ['k', 'fx']) {
        const x = cur[q] - to[q], v = vel[q], e = Math.exp(-w * dt);
        cur[q] = to[q] + (x + (v + w * x) * dt) * e;
        vel[q] = (v - w * (v + w * x) * dt) * e;
      }
      return cur;
    },
    get resting() { return Math.abs(cur.k - to.k) < 1e-3 && Math.abs(cur.fx - to.fx) < 1e-3 && Math.abs(vel.k) < 1e-3; },
  };
}

// The spot he is drawn at: place.js's spot changed by the lean, then fitted into the visible rect.
// spot: { x, y, s }, rect: visible, fp: his footprint, width: the screen's width.
export function leanSpot(spot, lean, mood, rect, fp, width, out = {}) {
  const s = spot.s * lean.k;
  const y = spot.y + restDown(mood) * spot.s * (1 - lean.k);     // the bottom edge stays put
  return fit({ x: spot.x + lean.fx * width, y, s }, rect, fp, out);
}
