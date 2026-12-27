/* The Solution's phone in the round. It comes up the page with its back to us and turns to face us once, as the section starts;
   from one solution to the next only its screen moves (Liam, 27 Dec 2026: three turns in a row were "a bit redundant"), and it
   tips a few degrees while that passes, as a phone does under a thumb. All of it is the page's own scroll, softened: nothing
   to wait for. Pure: no DOM, no three.js. journey.tsx runs it, turn-stage.ts draws it. */

/** The four solutions share the scroll; `p` is how far through them the page is, in solutions (0 to n). A little past the
 *  line on either side before it changes, so a hand resting on the line can't send it back and forth. */
export const HOLD = 0.03;
export function stepAt(p: number, was: number, n: number): number {
  let i = was;
  if (p >= was + 1 + HOLD || p < was - HOLD) i = Math.floor(p);
  return Math.min(n - 1, Math.max(0, i));
}

const smooth = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
/** The arrival, in screens scrolled since the section's first edge came in at the bottom (1: the phone has reached its place).
 *  Its back is to us until FROM, it faces us at TO, just after it stops. */
const FROM = 0.42, TO = 1.06;
/** How far round it is (degrees) when the section's top is `top` px down a window of `height`: -180 its back, 0 facing us. */
export const arriveAt = (top: number, height: number) => -180 * (1 - smooth((1 - top / height - FROM) / (TO - FROM)));

const cos = (deg: number) => Math.cos((deg * Math.PI) / 180);
/** Is its back to us (a little past edge-on, so that nothing of the glass shows any more)? */
export const isAway = (yaw: number) => cos(yaw) < -0.03;
/** Is it round far enough to read: its film starts here. */
export const isFacing = (yaw: number) => cos(yaw) > 0.86;

/** The tip while a screen passes, at its most halfway (degrees). */
export const TIP = 5;
/** What to draw when it is `yaw` round and its screen is at `screen` (words-wheel.ts screenAt): away from us it is a touch
 *  further off and tipped, as a hand turns a phone. */
export function pose(yaw: number, screen: number): { yaw: number; pitch: number; scale: number } {
  const k = (1 - cos(yaw)) / 2, f = screen - Math.floor(screen), t = smooth(1 - Math.abs(2 * f - 1));
  return { yaw, pitch: 3.5 * k + TIP * t, scale: 1 - 0.05 * k - 0.015 * t };
}
