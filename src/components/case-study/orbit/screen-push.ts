import { springStep } from "./spring";

/* How the Solution's phone changes its screen: the way an iPhone app opens its next one (Liam, 27 Dec 2026: "more commonly
   known and viewed in phone behavior"). The next slides in from the right over the one before, which gives way to the left and
   darkens a little; back up the page it slides off to the right again. It runs by itself once the page is at another solution, so
   it never stops halfway. The clock and the bars stay. Pure: no DOM. journey.tsx runs it. */

/** Two screens, the later one `over` the earlier; `k`: how far in it is, 0 out of sight to 1 in place. At rest both are the one shown. */
export type Push = { under: number; over: number; k: number; v: number; goal: 0 | 1 };
export const pushAt = (i: number): Push => ({ under: i, over: i, k: 1, v: 0, goal: 1 });
export const isResting = (p: Push) => p.under === p.over;
/** The screen it is going to. */
export const target = (p: Push) => (p.goal ? p.over : p.under);

/** About half a second, most of it in the first third, as on the phone. */
const PUSH_W = 15;
/** One step toward solution `on`: one push takes it there, however many were scrolled past. */
export function push(p: Push, on: number, dt: number): Push {
  if (isResting(p)) {
    if (on === p.over) return p;
    p = on > p.over ? { under: p.over, over: on, k: 0, v: 0, goal: 1 } : { under: on, over: p.over, k: 1, v: 0, goal: 0 };
  } else if (on === p.under || on === p.over) p = { ...p, goal: on === p.over ? 1 : 0 };      // turned back midway: so does the screen
  const [k, v] = springStep(p.k, p.v, p.goal, dt, PUSH_W);
  return Math.abs(p.goal - k) < 0.002 && Math.abs(v) < 0.05 ? pushAt(target(p)) : { ...p, k: Math.min(1, Math.max(0, k)), v };
}

/** How far the one below gives way (a third of the screen, as on the phone) and how dark it gets. */
export const AWAY = 0.3, DIM = 0.35;
/** Screen `i`: how far to the right it is (in widths) and how much it is darkened; null when it can't be seen. */
export function place(p: Push, i: number): { x: number; dim: number } | null {
  if (i === p.over) return { x: isResting(p) ? 0 : 1 - p.k, dim: 0 };
  return i === p.under ? { x: -AWAY * p.k, dim: DIM * p.k } : null;
}
