// Orbit's motion language (Orbit's world, step 3, 27 Nov 2026): four named springs, used everywhere, so
// the whole app moves like one thing. A spring keeps going from where it is and settles by itself (no
// timers), and can be interrupted at any moment. Per Apple's spring guidance (WWDC23): little or no
// bounce on interface, the playful bounce saved for Orbit's own body.
//   tap     a press answering back: fast, a little bounce
//   turn    the Ring turning round her (js/ring.js uses the same numbers)
//   arrive  something landing in place: settles with barely a bounce
//   dive    going into a class: smooth, no bounce at all
export const SPRINGS = Object.freeze({
  tap: Object.freeze({ omega: 30, zeta: 0.55 }),
  turn: Object.freeze({ omega: 13, zeta: 0.72 }),
  arrive: Object.freeze({ omega: 16, zeta: 0.82 }),
  dive: Object.freeze({ omega: 10, zeta: 1 }),
});

// Where a spring from `from` to `to` is after t seconds (closed form, starting at rest).
export function springAt(t, s, from, to) {
  const { omega: w, zeta: z } = s, x0 = from - to;
  if (t <= 0) return from;
  if (z >= 1) return to + x0 * (1 + w * t) * Math.exp(-w * t);               // critically damped
  const wd = w * Math.sqrt(1 - z * z);
  return to + x0 * Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
}

// The spring sampled at 60 frames a second until it rests, for the Web Animations API; the last
// frame is exactly `to`.
export function springFrames(from, to, s, { maxMs = 1500 } = {}) {
  const out = [from], span = Math.abs(to - from) || 1;
  for (let i = 1; i * 1000 / 60 <= maxMs; i++) {
    const t = i / 60, v = springAt(t, s, from, to);
    out.push(v);
    // resting: within a thousandth of the move, and still on the next frame
    if (Math.abs(v - to) / span < 0.001 && Math.abs(springAt(t + 1 / 60, s, from, to) - to) / span < 0.001) break;
  }
  out[out.length - 1] = to;
  return out;
}
