/**
 * The hero's first four seconds, as a pure function of time (spec §4, the board's five beats):
 *   0–0.6 s   Load: the phone sits tilted, its screen dark; the app's pieces float around it as glassy cards.
 *   0.6–2.2 s Snap: they fly in one after another and land where each sits on the screen. The first to land is the test
 *             chip, exactly on its rect in the recording, and the screen's loop comes on with it. Every card fades into
 *             the glass once it has landed (the other pieces aren't on the Today screen, ruling R7).
 *   2.2–4 s   Break-out: Orbit leaves the glass (his own moves, js/move-runner.js; the visual drives them).
 * The cards live in the glass's own plane: a card's transform is in app px (the 390 x 844 screen), after the glass's
 * matrix3d (phone3d.ts screenMatrix) and a translate to the app's box, so a card at rest IS its rect on the screen.
 */

/** A piece of the recorded screen (scripts/capture/orbit-clip.mjs, `<loop>.rects.json`), in app px (390 x 844). */
export type ScreenRect = { id: string; x: number; y: number; w: number; h: number; onScreen?: boolean; text?: string };

export type HeroCardId = "test-chip" | "answer-a" | "answer-b" | "tripped-card" | "cut-line";
/**
 * A card's start: its top-left in app px (outside the screen's 0..390 x 0..844 is beside the phone), `z` toward the
 * viewer in app px, `rotY` its turn and `rotZ` its tilt in degrees (the board's `rotate()`). `delay`: when it leaves, s.
 */
export type HeroCard = { id: HeroCardId; from: { x: number; y: number; z: number; rotY: number; rotZ?: number }; delay: number };

export type HeroFrame = {
  cards: { id: string; transform: string; opacity: number }[];
  /** the screen's loop is playing (it comes on as the first card lands) */
  screenOn: boolean;
  /** inside the glass (clipped to it), leaving it (his Jump in and Come closer), outside beside the phone */
  orbit: "inside" | "leaving" | "outside";
  /** how much of Orbit shows (0..1): he appears inside the glass just before he breaks out */
  orbitShown: number;
};

export const HERO_TIMES = Object.freeze({
  snapStart: 0.6,
  /** each card's flight, s */
  fly: 0.6,
  snapEnd: 2.2,
  /** a landed card fades into the glass over this, s */
  fade: 0.4,
  /** the cards fade in as the scene appears */
  appear: 0.35,
  /** Orbit shows inside the glass from here (fading in over orbitIn), and breaks out at snapEnd */
  orbitAt: 1.95,
  orbitIn: 0.2,
  out: 4,
  /** everything has settled: the idle starts */
  end: 4.2,
});

/** Orbit's "arrive" spring (js/springs.js: something landing in place, settles with barely a bounce). */
export const ARRIVE = Object.freeze({ omega: 16, zeta: 0.82 });

/** js/springs.js springAt: where a spring from `from` to `to` is after t seconds (closed form, starting at rest). */
export function springAt(t: number, s: { omega: number; zeta: number }, from: number, to: number): number {
  const { omega: w, zeta: z } = s, x0 = from - to;
  if (t <= 0) return from;
  if (z >= 1) return to + x0 * (1 + w * t) * Math.exp(-w * t);
  const wd = w * Math.sqrt(1 - z * z);
  return to + x0 * Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
}

/**
 * The board's beat 1 (docs/prototypes/orbit-mockups.html .b1 .c1–.c5), carried into the phone's own space: each card sits
 * where the board floats it, at its own depth, tilted as drawn. Snap order: the test chip first (the screen comes on with
 * it), the last card lands at 2.2 s.
 */
export const HERO_CARDS_DESKTOP: readonly HeroCard[] = Object.freeze([
  { id: "test-chip", from: { x: -470, y: 40, z: 300, rotY: 16, rotZ: -8 }, delay: 0.6 },
  { id: "tripped-card", from: { x: -430, y: 360, z: 210, rotY: 12, rotZ: -4 }, delay: 0.85 },
  { id: "answer-b", from: { x: 420, y: 230, z: 120, rotY: -14, rotZ: 9 }, delay: 1.1 },
  { id: "answer-a", from: { x: -330, y: 560, z: 250, rotY: 10, rotZ: 6 }, delay: 1.35 },
  { id: "cut-line", from: { x: 360, y: 600, z: 280, rotY: -12, rotZ: -6 }, delay: 1.6 },
]);

/** Phones (< 1100 px): three cards (the board's Mobile 390 frame: "three cards instead of five"), floating in the space
    above the phone where Orbit later steps out, so they are seen on the first screen. */
export const HERO_CARDS_PHONE: readonly HeroCard[] = Object.freeze([
  { id: "test-chip", from: { x: -80, y: -500, z: 160, rotY: 12, rotZ: -6 }, delay: 0.6 },
  { id: "answer-a", from: { x: 70, y: -390, z: 180, rotY: 10, rotZ: 4 }, delay: 1.1 },
  { id: "cut-line", from: { x: -70, y: -240, z: 200, rotY: -12, rotZ: -4 }, delay: 1.6 },
]);

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const n = (v: number) => Math.round(v * 100) / 100 + 0;   // + 0: never "-0"

/** A card exactly on its rect: the transform it holds once it has landed. */
export function restTransform(r: ScreenRect): string {
  return `translate3d(${n(r.x)}px, ${n(r.y)}px, 0px) rotateY(0deg) rotateZ(0deg)`;
}

/** When a card lands (its flight ends), s. */
export const landsAt = (c: HeroCard) => c.delay + HERO_TIMES.fly;

export function heroFrame(t: number, cards: readonly HeroCard[], rects: readonly ScreenRect[]): HeroFrame {
  const T = HERO_TIMES;
  const firstLanding = Math.min(...cards.map(landsAt));
  const out = cards.map((c, i) => {
    const r = rects.find((x) => x.id === c.id);
    if (!r) throw new Error(`hero: no rect for ${c.id}`);
    const u = (t - c.delay) / T.fly;
    const appear = smooth(t / T.appear), gone = 1 - smooth((t - landsAt(c)) / T.fade);
    const opacity = Math.round(Math.min(appear, gone) * 1000) / 1000;
    if (u >= 1 - 1e-9) return { id: c.id, transform: restTransform(r), opacity };
    // waiting to leave, it drifts a little where it floats; in flight it springs onto its rect
    const p = u <= 0 ? 0 : springAt(u * T.fly, ARRIVE, 0, 1);
    const drift = (1 - p) * 5 * Math.sin(t * 1.7 + i * 1.3);
    const f = c.from;
    const x = f.x + (r.x - f.x) * p, y = f.y + (r.y - f.y) * p + drift, z = f.z * (1 - p);
    return { id: c.id, transform: `translate3d(${n(x)}px, ${n(y)}px, ${n(z)}px) rotateY(${n(f.rotY * (1 - p))}deg) rotateZ(${n((f.rotZ ?? 0) * (1 - p))}deg)`, opacity };
  });
  return {
    cards: out,
    screenOn: t >= firstLanding,
    orbit: t < T.snapEnd ? "inside" : t < T.out ? "leaving" : "outside",
    orbitShown: smooth((t - T.orbitAt) / T.orbitIn),
  };
}
