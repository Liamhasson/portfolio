/**
 * One change of the hero's sand, from one thing to the next: an implosion (Liam, 2026-12-30: no rays, "just the implosion",
 * about as big as the things are, "locked in the center", "different every time"). The thing falls in on its middle, packs
 * tight there and opens as the next one. three/sand/ways.ts wayImplode moves the grains.
 */
export interface Implosion {
  /** Another way for each grain, and another pattern to the wearing away. */ seed: [number, number, number];
  /** Which side goes first (radians), and how much it leads the rest. */ side: number; leads: number;
  /** How small it packs (of the vortex's radius: a thing's own half is about 0.3). */ core: number;
  /** How far it turns on its way in (radians), and how long it all takes (of TIMES.turn). */ twist: number; pace: number;
}
export const IMPLOSION = { leads: [0.5, 1], core: [0.1, 0.15], twist: [0.05, 0.6], pace: [0.9, 1.15] } as const;
const TAU = Math.PI * 2;
/** How far apart two directions are (0..pi). */
export const between = (a: number, b: number) => { const d = Math.abs(a - b) % TAU; return Math.min(d, TAU - d); };
/** The next change, unlike the last ones (`last`: the latest first). */
export function nextImplosion(last: readonly Implosion[], rnd: () => number = Math.random): Implosion {
  const some = ([a, b]: readonly [number, number]) => a + (b - a) * rnd(), near = last.slice(0, 3);
  // (a side by chance, but well away from the last ones: chance alone does repeat itself. The best of many)
  let side = 0, room = -1;
  for (let i = 0; i < 30; i++) { const a = rnd() * TAU, r = Math.min(Math.PI, ...near.map((n) => between(a, n.side))); if (r > room) { side = a; room = r; } }
  return { seed: [some([0, 90]), some([0, 90]), some([0, 90])], side, leads: some(IMPLOSION.leads), core: some(IMPLOSION.core), twist: some(IMPLOSION.twist) * (rnd() < 0.5 ? -1 : 1), pace: some(IMPLOSION.pace) };
}
