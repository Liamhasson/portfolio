import { nextImplosion, type Implosion } from "./hero-implosion";
import { KIND, RECORD, type Thing } from "./hero-things";

/**
 * The hero shows what I build with its own sand (Liam, 2026-12-30: "let's have the sand becoming the things"): the page
 * opens on the vortex, which at once pulls itself together into the first thing. Then one after the other: it falls
 * in on its middle and opens as the next, round one middle that never moves (hero-implosion.ts). As the page
 * scrolls it wears away, and the wind carries its sand round into the ball in the middle (three/sand/ways.ts wayCarry). The things are
 * hero-things.ts, the sand's side three/sand/ways.ts, the page's app/lab/sand/hero-ways.tsx.
 */
export const TIMES = {
  /** How long the sand takes, from the first burst, to be the first thing (s); how long that stays: the start is given
   *  time before the changing begins. */
  form: 2.3, welcome: 5.6,
  /** From one thing to the next, by itself and when asked for (s); how long each stays: long enough for its pop-up to open and be read,
   *  which leaves (`leaves`: s before) ahead of the sand. */
  turn: 1.2, asked: 0.95, stay: 5.2, leaves: 0.45,
  /** Once round itself (s). */ round: 3.4,
  /** Where in the scroll it lets go (screens): it is no longer the visitor's to click or change. */
  apart: [0.02, 0.42],
} as const;

/** How far the scroll has taken it (0 whole .. 1 on its way into the ball). */
export function apart(screens: number): number {
  return Math.min(Math.max((screens - TIMES.apart[0]) / (TIMES.apart[1] - TIMES.apart[0]), 0), 1);
}

const ease = (x: number) => { const t = Math.min(Math.max(x, 0), 1); return t * t * t * (t * (t * 6 - 15) + 10); };
/** Orbit's own turn: he looks at you, goes once round himself, looks at you again (s in his round). */
const LOOKS = 0.75, SPINS = 1.5, ORBITS = 4.6;
/** How far round itself a thing is (radians), `t` seconds after it landed (before: on its way in, already turning). */
export function turned(kind: number, t: number): number {
  if (kind === KIND.orbit) return t <= 0 ? 0 : TAU * (Math.floor(t / ORBITS) + ease(((t % ORBITS) - LOOKS) / SPINS));
  if (kind === KIND.phone) return Math.max(t, 0);   // (its story's clock: ways.ts wayScan)
  if (kind === KIND.record) return (t / RECORD.round) * TAU;
  return kind === KIND.solid ? (t / TIMES.round) * TAU : 0;
}
const TAU = Math.PI * 2;
/** His eyes: 1 open .. 0 shut (a blink now and then). */
export function lids(t: number): number { const b = ((t % 3.1) + 3.1) % 3.1; return b > 2.6 && b < 2.76 ? 1 - Math.sin(((b - 2.6) / 0.16) * Math.PI) : 1; }

/** One thing as it is now. `size`: px a unit. `age`: seconds since it landed. */
export interface Shown { thing: Thing; size: number; age: number }

/** What the page and the sand share, each frame. */
export const ways: {
  /** The hero is this one. */ on: boolean;
  /** The sand may start becoming it (the loader: LOADER.form). */ go: boolean;
  /** 0 the vortex .. 1 the thing. */ k: number;
  /** 0 the thing before .. 1 this one. */ m: number;
  /** 0 whole .. 1 on its way into the ball. */ q: number;
  from: Shown | null; to: Shown | null;
  /** How far round him Orbit's spheres are (s, by his app's clock; they whirl along while he spins). */ clock: number;
  /** Toward the cursor (-1..1). */ look: [number, number];
  /** Where the words begin (px): the loader's lines stay clear of them, on the left and below. */ words: { left: number; below: number };
  /** This change: another one each time (hero-implosion.ts). */ change: Implosion;
} = { on: false, go: false, k: 0, m: 1, q: 0, from: null, to: null, clock: 0, look: [0, 0], words: { left: 0, below: Infinity }, change: nextImplosion([]) };

type Two = readonly [number, number];
/** A place on the page (px from the top left, and its reach) as the sand's canvas has it (-1..1). The canvas is 100vh: on a
 *  phone that is taller than the page between the browser's bars, and both begin at the top (Liam, 2027-01-01: the
 *  things stood behind the name). */
export const frameOn = (at: Two, reach: Two, canvas: Two): [number, number, number, number] =>
  [(at[0] / canvas[0]) * 2 - 1, 1 - (at[1] / canvas[1]) * 2, (reach[0] * 2) / canvas[0], (reach[1] * 2) / canvas[1]];
/** Back to the page (px). */
export const placeOn = (frame: readonly number[], canvas: Two): [number, number] => [((frame[0] + 1) / 2) * canvas[0], ((1 - frame[1]) / 2) * canvas[1]];

/** How much of the sand is the thing's now (0 all vortex). */
export const formed = () => (ways.on ? ways.k * (1 - ways.q) : 0);
