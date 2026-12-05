/**
 * The hero's first seconds, as a pure function of time (spec §4, the board's five beats; the motion as Liam asked, 5 Dec):
 *   0–0.6 s   Load: the phone sits tilted, its screen dark; the app's pieces float around it as glassy cards, each
 *             breathing in its own place (a slow rise and fall, a slight turn), never quite still.
 *   0.6–2.4 s Snap: one after another they get pushed in. A small wind-up (it eases back a little), an ease-in-out
 *             flight from wherever it floats, one soft overshoot into the glass, settled. The first to land is the test
 *             chip, exactly on its rect in the recording, and the screen's loop comes on with it. Every card fades into
 *             the glass once it has landed (the other pieces aren't on the Today screen, ruling R7). The phone takes
 *             each landing: a small eased nudge along the push, then back.
 *   2.4–4.2 s Break-out: the glass lets Orbit go over an eased moment; he leaves with his own moves (js/move-runner.js).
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
  /** how far the glass has let him go (0: clipped to it, 1: free), eased over HERO_TIMES.release from snapEnd */
  orbitClip: number;
  /** the phone taking the landings, added to its pose */
  nudge: PhoneNudge;
};

export const HERO_TIMES = Object.freeze({
  snapStart: 0.6,
  /** a card's wind-up (it eases back a little before it goes), s */
  windUp: 0.16,
  /** a card's flight, from the end of its wind-up to resting on its rect (its overshoot included), s */
  fly: 0.7,
  snapEnd: 2.4,
  /** a landed card fades into the glass over this, s */
  fade: 0.4,
  /** the cards fade in as the scene appears */
  appear: 0.35,
  /** their float fades in over this from 0 s, so nothing pops */
  floatIn: 1,
  /** Orbit shows inside the glass from here (fading in over orbitIn), and breaks out at snapEnd */
  orbitAt: 2.15,
  orbitIn: 0.2,
  /** the glass lets him go over this from snapEnd (its clip opens, eased) */
  release: 0.45,
  out: 4.2,
  /** everything has settled: the idle starts */
  end: 4.4,
});

/**
 * The board's beat 1 (docs/prototypes/orbit-mockups.html .b1 .c1–.c5), carried into the phone's own space: each card sits
 * where the board floats it, at its own depth, tilted as drawn. Snap order: the test chip first (the screen comes on with
 * it), the last card lands at 2.4 s.
 */
export const HERO_CARDS_DESKTOP: readonly HeroCard[] = Object.freeze([
  { id: "test-chip", from: { x: -470, y: 40, z: 300, rotY: 16, rotZ: -8 }, delay: 0.6 },
  { id: "tripped-card", from: { x: -430, y: 360, z: 210, rotY: 12, rotZ: -4 }, delay: 0.84 },
  { id: "answer-b", from: { x: 420, y: 230, z: 120, rotY: -14, rotZ: 9 }, delay: 1.08 },
  { id: "answer-a", from: { x: -330, y: 560, z: 250, rotY: 10, rotZ: 6 }, delay: 1.32 },
  { id: "cut-line", from: { x: 360, y: 600, z: 280, rotY: -12, rotZ: -6 }, delay: 1.54 },
]);

/** Phones (< 1100 px): three cards (the board's Mobile 390 frame: "three cards instead of five"), floating in the space
    above the phone where Orbit later steps out, so they are seen on the first screen. */
export const HERO_CARDS_PHONE: readonly HeroCard[] = Object.freeze([
  { id: "test-chip", from: { x: -80, y: -500, z: 160, rotY: 12, rotZ: -6 }, delay: 0.6 },
  { id: "answer-a", from: { x: 70, y: -390, z: 180, rotY: 10, rotZ: 4 }, delay: 1.07 },
  { id: "cut-line", from: { x: -70, y: -240, z: 200, rotY: -12, rotZ: -4 }, delay: 1.54 },
]);

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { x = clamp01(x); return x * x * (3 - 2 * x); };
/** smootherstep: eases in and out with no jolt (zero speed and zero acceleration at both ends) */
const smoother = (x: number) => { x = clamp01(x); return x * x * x * (x * (6 * x - 15) + 10); };
const n = (v: number) => Math.round(v * 100) / 100 + 0;   // + 0: never "-0"
const TAU = Math.PI * 2;

/** A card exactly on its rect: the transform it holds once it has landed. */
export function restTransform(r: ScreenRect): string {
  return `translate3d(${n(r.x)}px, ${n(r.y)}px, 0px) rotateY(0deg) rotateZ(0deg) scale(1)`;
}

/** When a card lands (its flight ends, settled on its rect), s. */
export const landsAt = (c: HeroCard) => c.delay + HERO_TIMES.windUp + HERO_TIMES.fly;

/**
 * The flight's progress, 0 to 1 over the flight: eases in and out (smootherstep), plus one soft overshoot that the
 * extra term lays over its end. The term is OVERSHOOT·τ³(1−τ)², so the progress crosses 1 once (into the glass, about
 * 3 % of the way) and comes back to exactly 1 with no speed left, without dipping back below.
 */
const OVERSHOOT = 4;
const progress = (tau: number) => { tau = clamp01(tau); return smoother(tau) + OVERSHOOT * tau ** 3 * (1 - tau) ** 2; };
/** where in the flight the card first reaches the glass (progress 1): the phone feels it from here */
const CONTACT = (() => { let a = 0.3, b = 1; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (progress(m) >= 1) b = m; else a = m; } return b; })();

/** The wind-up: how far back the card has eased (0..1): up over windUp, back to 0 over the flight's first WIND_BACK s. */
const WIND_BACK = 0.22, WIND_PX = 7, WIND_SCALE = 0.025;
const windAt = (s: number) => (s <= HERO_TIMES.windUp ? smooth(s / HERO_TIMES.windUp) : 1 - smooth((s - HERO_TIMES.windUp) / WIND_BACK));

/** Each card's breathing: its own periods and phases (by its place in the list), none in step with another. */
const FLOAT = [
  { period: 3.4, phase: 0.3 }, { period: 4.3, phase: 2.4 }, { period: 3.8, phase: 4.1 }, { period: 4.7, phase: 1.2 }, { period: 3.1, phase: 5.3 },
] as const;

/** A card's place: app px (x, y its top-left; z toward the viewer), degrees, and its scale. */
export type CardPose = { x: number; y: number; z: number; rotY: number; rotZ: number; scale: number };

/** Where a card floats at t (its turn not counted): its start, breathing, the breath fading in from 0 s. Deeper cards
    (larger z) drift a bit more. */
function floatAt(t: number, c: HeroCard, i: number): CardPose {
  const { period: P, phase: f } = FLOAT[i % FLOAT.length];
  const k = smooth(t / HERO_TIMES.floatIn) * (1 + c.from.z / 300);
  return {
    x: c.from.x + 1.1 * k * Math.sin((TAU * t) / (1.37 * P) + 1.7 * f),
    y: c.from.y + 2.4 * k * Math.sin((TAU * t) / P + f),
    z: c.from.z,
    rotY: c.from.rotY + 0.9 * k * Math.sin((TAU * t) / (1.53 * P) + f + 2),
    rotZ: (c.from.rotZ ?? 0) + 0.55 * k * Math.sin((TAU * t) / (1.21 * P) + f + 1),
    scale: 1,
  };
}

/**
 * A card at t (`i`: its place in its list, which picks its breathing). Before its turn it floats. On its turn the
 * flight is laid over the float, never swapped in: place = float + (rect − float)·progress + wind-up, with the
 * progress and the wind-up both starting at rest. So the flight starts exactly where the card floats and at the
 * speed it floats: no jump. Landed, it is exactly its rect.
 */
export function cardMotion(t: number, c: HeroCard, i: number, r: ScreenRect): CardPose {
  const s = t - c.delay;
  if (s >= HERO_TIMES.windUp + HERO_TIMES.fly - 1e-9) return { x: r.x, y: r.y, z: 0, rotY: 0, rotZ: 0, scale: 1 };
  const f = floatAt(t, c, i);
  if (s <= 0) return f;
  const p = s <= HERO_TIMES.windUp ? 0 : progress((s - HERO_TIMES.windUp) / HERO_TIMES.fly);
  // the wind-up: back along the way it came (away from its rect), a few px, a hair smaller
  const w = windAt(s), dx = f.x - r.x, dy = f.y - r.y, d = Math.hypot(dx, dy) || 1;
  return {
    x: f.x + (r.x - f.x) * p + (dx / d) * WIND_PX * w,
    y: f.y + (r.y - f.y) * p + (dy / d) * WIND_PX * w,
    z: f.z * (1 - p),
    rotY: f.rotY * (1 - p),
    rotZ: f.rotZ * (1 - p),
    scale: 1 - WIND_SCALE * w,
  };
}

/** The phone's nudge as a card reaches the glass: rises and falls back, eased at both ends; 1 at its peak. */
const NUDGE_PEAK = 0.18;
const kick = (s: number) => { if (s <= 0) return 0; const q = s / NUDGE_PEAK; return q * q * Math.exp(2 * (1 - q)); };
/** a landing's nudge at its peak: px (in the board's units) along the push, and degrees of tilt */
const NUDGE_PX = 3, NUDGE_DEG = 0.6;

export type PhoneNudge = { x: number; y: number; yaw: number; pitch: number };

/** The phone taking the landings: a few px back along each push and a degree or less of tilt, then back to rest.
    Added to the phone's pose (x, y: board units, down positive; degrees). */
export function phoneNudge(t: number, cards: readonly HeroCard[], rects: readonly ScreenRect[]): PhoneNudge {
  const out = { x: 0, y: 0, yaw: 0, pitch: 0 };
  for (const c of cards) {
    const k = kick(t - (c.delay + HERO_TIMES.windUp + CONTACT * HERO_TIMES.fly));
    if (k === 0) continue;
    const r = rects.find((x) => x.id === c.id)!, dx = r.x - c.from.x, dy = r.y - c.from.y, d = Math.hypot(dx, dy) || 1;
    out.x += (dx / d) * NUDGE_PX * k;
    out.y += (dy / d) * NUDGE_PX * k;
    out.yaw += (dx / d) * NUDGE_DEG * k;      // pushed from the left, it turns a touch away
    out.pitch -= (dy / d) * NUDGE_DEG * k;    // pushed from above, its top tips back
  }
  return out;
}

export function heroFrame(t: number, cards: readonly HeroCard[], rects: readonly ScreenRect[]): HeroFrame {
  const T = HERO_TIMES;
  const firstLanding = Math.min(...cards.map(landsAt));
  const out = cards.map((c, i) => {
    const r = rects.find((x) => x.id === c.id);
    if (!r) throw new Error(`hero: no rect for ${c.id}`);
    const appear = smooth(t / T.appear), gone = 1 - smooth((t - landsAt(c)) / T.fade);
    const opacity = Math.round(Math.min(appear, gone) * 1000) / 1000;
    const m = cardMotion(t, c, i, r);
    return { id: c.id, transform: `translate3d(${n(m.x)}px, ${n(m.y)}px, ${n(m.z)}px) rotateY(${n(m.rotY)}deg) rotateZ(${n(m.rotZ)}deg) scale(${Math.round(m.scale * 1e4) / 1e4})`, opacity };
  });
  return {
    cards: out,
    screenOn: t >= firstLanding,
    orbit: t < T.snapEnd ? "inside" : t < T.out ? "leaving" : "outside",
    orbitShown: smooth((t - T.orbitAt) / T.orbitIn),
    orbitClip: smoother((t - T.snapEnd) / T.release),
    nudge: phoneNudge(t, cards, rects),
  };
}
