/* The Solution's phone going round (Liam, 27 Dec 2026: "make the transition between each solution smoother. maybe a phone
   360 turn on its y axis"). It leans a little as the page nears the next solution, then goes once round; the screen changes
   while its back is to us, so the change itself is never seen. Heavy: it eases in, eases out and never passes its rest.
   Pure: no DOM, no three.js. journey.tsx runs it, turn-stage.ts draws it. */
import { springStep } from "./spring";

/** The four solutions share the scroll; `p` is how far through them the page is, in solutions (0 to n). A little past the
 *  line on either side before it changes, so a hand resting on the line can't send the phone back and forth. */
export const HOLD = 0.03;
export function stepAt(p: number, was: number, n: number): number {
  let i = was;
  if (p >= was + 1 + HOLD || p < was - HOLD) i = Math.floor(p);
  return Math.min(n - 1, Math.max(0, i));
}

/** The lean, in degrees: toward the next solution over the last part of this one, and still easing out over its first. */
export const LEAN = 11, LEAN_OVER = 0.3;
const smooth = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export function leanAt(p: number, i: number, n: number): number {
  const f = p - i;
  if (i < n - 1 && f > 1 - LEAN_OVER) return LEAN * smooth((f - 1 + LEAN_OVER) / LEAN_OVER);
  if (i > 0 && f < LEAN_OVER) return -LEAN * smooth((LEAN_OVER - f) / LEAN_OVER);
  return 0;
}

export type Turn = {
  yaw: number; v: number;                 // where the phone is (degrees, running on past 360) and how fast it goes round
  lead: number; leadV: number;            // what it follows: the goal, itself eased, so that the turn starts softly too
  goal: number;                           // the rest it is going to: always a whole number of turns
  on: number; shown: number;              // the solution the page is at; the one on the phone's screen
};
export const turnAt = (i: number): Turn => ({ yaw: 0, v: 0, lead: 0, leadV: 0, goal: 0, on: i, shown: i });

const cos = (deg: number) => Math.cos((deg * Math.PI) / 180);
/** Is its back to us (a little past edge-on, so that nothing of the glass shows any more)? */
export const isAway = (t: Turn) => cos(t.yaw) < -0.03;
/** Is it round far enough to read: its film starts here. */
export const isFacing = (t: Turn) => t.shown === t.on && cos(t.yaw) > 0.86;

/** The page is at solution `on` now. One turn takes it there, however many solutions were scrolled past. */
export function aim(t: Turn, on: number): Turn {
  if (on === t.on) return t;
  const way = on > t.on ? 1 : -1, next = { ...t, on };
  if (isAway(t)) return { ...next, shown: on, goal: 360 * (way > 0 ? Math.ceil(t.yaw / 360) : Math.floor(t.yaw / 360)) };
  const rest = 360 * Math.round(t.yaw / 360);
  return { ...next, goal: on === t.shown ? rest : rest + way * 360 };
}

/** Stiffness of both springs: a turn takes about 1.1 s, most of it between 0.2 and 0.8. */
export const TURN_W = 8.5;
export function move(t: Turn, lean: number, dt: number): Turn {
  let { yaw, v, lead, leadV } = t;
  for (let left = Math.min(Math.max(dt, 0), 0.1); left > 1e-6; left -= 1 / 120) {      // small steps: the same turn at 60 and at 120 pictures a second
    const h = Math.min(left, 1 / 120);
    [lead, leadV] = springStep(lead, leadV, t.goal + lean, h, TURN_W);
    [yaw, v] = springStep(yaw, v, lead, h, TURN_W);
  }
  const next = { ...t, yaw, v, lead, leadV };
  return isAway(next) ? { ...next, shown: t.on } : next;
}
/** Has it come to rest? Then nothing is drawn until the page moves. */
export const isStill = (t: Turn, lean: number) => Math.abs(t.goal + lean - t.yaw) < 0.02 && Math.abs(t.v) < 0.05 && Math.abs(t.goal + lean - t.lead) < 0.02;

/** What to draw: the angle, and midway through the turn a touch further off and tipped, as a hand turns a phone. */
export function pose(t: Turn): { yaw: number; pitch: number; scale: number } {
  const k = (1 - cos(t.yaw)) / 2;
  return { yaw: t.yaw, pitch: 3.5 * k, scale: 1 - 0.05 * k };
}
