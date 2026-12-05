// Where Orbit looks while the pencil draws. The pencil's point darts from stroke to stroke; he
// follows it the way a person watches someone sketch: easing after it, never faster than maxSpeed,
// so his eyes drift over the drawing instead of copying every jump.
export const GAZE = Object.freeze({
  rate: 6,          // how quickly he closes the gap, per second (about 0.17 s behind)
  maxSpeed: 420,    // px a second, at most
});

export function createGaze({ rate = GAZE.rate, maxSpeed = GAZE.maxSpeed } = {}) {
  const at = { x: 0, y: 0 };
  let has = false;
  return {
    /** Ease toward `target` over `dt` seconds. Returns the same object every time. */
    step(target, dt) {
      if (!has) { at.x = target.x; at.y = target.y; has = true; return at; }
      if (!(dt > 0)) return at;
      const k = 1 - Math.exp(-rate * dt);
      let dx = (target.x - at.x) * k, dy = (target.y - at.y) * k;
      const d = Math.hypot(dx, dy), max = maxSpeed * dt;
      if (d > max) { dx *= max / d; dy *= max / d; }
      at.x += dx; at.y += dy;
      return at;
    },
    /** Forget where he was looking: the next point is taken as it is. */
    reset() { has = false; },
  };
}
