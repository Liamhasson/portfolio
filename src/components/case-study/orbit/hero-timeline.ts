/**
 * The hero's first seconds, as a pure function of time (spec §4, the board's five beats; the motion and the pieces as
 * Liam asked, 5 Dec):
 *   0–1.1 s   Load: the phone shows its back, three-quarters round, drifting; from 0.45 s it turns to face us (hero-turn.ts,
 *             settled by 2.05 s with one soft overshoot), its screen easing in once the glass faces the camera. Pieces of
 *             the app's own Today screen float around it in the room, each breathing in its own place (a slow rise and
 *             fall, a slight turn), never quite still.
 *   1.1–2.9 s Snap: as the glass comes round, one after another they get pushed in, landing on the turning glass. A small wind-up (it eases back a little), an ease-in-out
 *             flight from wherever it floats, one soft overshoot into the glass, settled exactly on the rect where that
 *             piece sits on the screen. The screen's loop comes on as the first lands, each piece still hidden on it
 *             (a cover) until its card arrives; then the card fades into the video at the identical spot. The phone
 *             takes each landing: a small eased nudge along the push, then back.
 *   from 2.1 s Orbit waits behind the phone (its body covers him). 2.7 s: he peeks around its side (its top on phones)
 *             with his own glide; 3.5 s: he swings out and around the phone (hero-orbit.ts), growing toward the viewer,
 *             and by 5.3 s rests in front of it, over its edge.
 * A card's transform is in app px (the 390 x 844 screen), after a glass plane's matrix3d (phone3d.ts screenMatrix) and a
 * translate to the app's box. While it floats, that plane is the room's (the phone's rest pose: it never turns with the
 * phone's back); over its flight the plane eases onto the turning glass (`attach`, 0 to 1), so a card at rest IS its rect
 * on the screen, and the flight never jumps as it attaches.
 */

/** A piece of the recorded screen, in app px (390 x 844), from `<loop>.rects.json`: swell's are Today's pieces, measured
    and pictured by scripts/capture/orbit-hero-pieces.mjs; `img` is its picture's box (offset from the rect, and size:
    the picture covers whole px, so it is a little larger than the rect), drawn there at 1:1. */
export type ScreenRect = {
  id: string; x: number; y: number; w: number; h: number; onScreen?: boolean; text?: string;
  img?: { dx: number; dy: number; w: number; h: number };
};

/** Today's pieces (scripts/capture/orbit-hero-pieces.mjs): its title line, the class card, the test chip, the path card. */
export type HeroCardId = "title" | "class-card" | "test-chip" | "path-card";
/**
 * A card's start: its top-left in app px (outside the screen's 0..390 x 0..844 is beside the phone), `z` toward the
 * viewer in app px, `rotY` its turn and `rotZ` its tilt in degrees (the board's `rotate()`). `delay`: when it leaves, s.
 */
export type HeroCard = { id: HeroCardId; from: { x: number; y: number; z: number; rotY: number; rotZ?: number }; delay: number };

export type HeroFrame = {
  /** landed: on its rect, so its piece on the screen shows (its cover is gone) */
  cards: { id: HeroCardId; transform: string; opacity: number; landed: boolean; attach: number }[];
  /** the screen's loop is playing (it comes on as the first card lands) */
  screenOn: boolean;
  /** behind the phone (its body covers him), peeking out, swinging around it, resting in front of it */
  orbit: "behind" | "peeking" | "orbiting" | "front";
  /** where his moves have him: hidden behind it, peeking around its edge (his glide), on his trip around it, at rest */
  orbitMove: "hidden" | "peek" | "trip" | "rest";
  /** how much of Orbit shows (0..1): he appears behind the phone once its body is fully in (still covered) */
  orbitShown: number;
  /** the phone taking the landings, added to its pose */
  nudge: PhoneNudge;
};

export const HERO_TIMES = Object.freeze({
  /** the phone turns from its back to face us (hero-turn.ts): from turnAt, for `turn` s, settling with one overshoot */
  turnAt: 0.45,
  turn: 1.6,
  snapStart: 1.1,
  /** a card's wind-up (it eases back a little before it goes), s */
  windUp: 0.16,
  /** a card's flight, from the end of its wind-up to resting on its rect (its overshoot included), s */
  fly: 0.7,
  snapEnd: 2.9,
  /** a landed card fades into the glass over this, s */
  fade: 0.4,
  /** the cards fade in as the scene appears */
  appear: 0.35,
  /** their float fades in over this from 0 s, so nothing pops */
  floatIn: 1,
  /** Orbit is there behind the phone from here (fading in over orbitIn): once it has turned to face us, its body covering
      his hidden spot (while it turns, near edge-on, it is too thin to) */
  orbitAt: 2.1,
  orbitIn: 0.2,
  /** he peeks around the phone's edge (his glide), then swings around it (hero-orbit.ts ORBIT_TRIP) to rest in front */
  peekAt: 2.7,
  tripAt: 3.5,
  tripEnd: 5.3,
  /** everything has settled: the idle starts (and he melts into Calm) */
  end: 5.5,
});

/**
 * Desktop: Today's four pieces float where the board's beat 1 floated its cards (left of the phone, one to its right),
 * at their own depths, tilted. Snap order top to bottom, as the screen reads; the first leaves as the turning glass comes round to face us, the last lands by 2.9 s.
 */
export const HERO_CARDS_DESKTOP: readonly HeroCard[] = Object.freeze([
  { id: "title", from: { x: -440, y: 20, z: 260, rotY: 14, rotZ: -6 }, delay: 1.1 },
  { id: "class-card", from: { x: -470, y: 290, z: 220, rotY: 12, rotZ: -4 }, delay: 1.38 },
  { id: "test-chip", from: { x: 400, y: 240, z: 140, rotY: -14, rotZ: 8 }, delay: 1.66 },
  { id: "path-card", from: { x: -380, y: 560, z: 250, rotY: 10, rotZ: 5 }, delay: 1.94 },
]);

/** Phones (< 1100 px): three pieces (the board's Mobile 390 frame: fewer cards), floating in the space above the phone
    where Orbit later comes out, so they are seen on the first screen. */
export const HERO_CARDS_PHONE: readonly HeroCard[] = Object.freeze([
  { id: "class-card", from: { x: -40, y: -560, z: 160, rotY: 12, rotZ: -5 }, delay: 1.1 },
  { id: "test-chip", from: { x: 110, y: -390, z: 180, rotY: -10, rotZ: 5 }, delay: 1.57 },
  { id: "path-card", from: { x: -50, y: -270, z: 200, rotY: 10, rotZ: -4 }, delay: 2.04 },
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
/** The landing's progress (0 at rest, one soft overshoot past 1, back to exactly 1 at rest): the phone's turn uses it too. */
export const landProgress = progress;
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

/** How far a card's plane has moved from the room onto the glass (0..1): none while it floats and winds up, all of it
    by its landing, eased in and out over its flight (no jump as it starts, none as it lands). */
export const attachAt = (t: number, c: HeroCard) => {
  const x = (t - c.delay - HERO_TIMES.windUp) / HERO_TIMES.fly;
  return x >= 1 - 1e-9 ? 1 : Math.min(1, smoother(x));
};

export function heroFrame(t: number, cards: readonly HeroCard[], rects: readonly ScreenRect[]): HeroFrame {
  const T = HERO_TIMES;
  const firstLanding = Math.min(...cards.map(landsAt));
  const out = cards.map((c, i) => {
    const r = rects.find((x) => x.id === c.id);
    if (!r) throw new Error(`hero: no rect for ${c.id}`);
    const appear = smooth(t / T.appear), gone = 1 - smooth((t - landsAt(c)) / T.fade);
    const opacity = Math.round(Math.min(appear, gone) * 1000) / 1000;
    const m = cardMotion(t, c, i, r);
    return { id: c.id, transform: `translate3d(${n(m.x)}px, ${n(m.y)}px, ${n(m.z)}px) rotateY(${n(m.rotY)}deg) rotateZ(${n(m.rotZ)}deg) scale(${Math.round(m.scale * 1e4) / 1e4})`, opacity, landed: t >= landsAt(c), attach: attachAt(t, c) };
  });
  return {
    cards: out,
    screenOn: t >= firstLanding,
    orbit: t < T.peekAt ? "behind" : t < T.tripAt ? "peeking" : t < T.tripEnd ? "orbiting" : "front",
    orbitMove: t < T.peekAt ? "hidden" : t < T.tripAt ? "peek" : t < T.tripEnd ? "trip" : "rest",
    orbitShown: smooth((t - T.orbitAt) / T.orbitIn),
    nudge: phoneNudge(t, cards, rects),
  };
}

/**
 * The glass around the app (hero-visual.tsx): the loop's frame averaged into cells of about 16 app px (halved step by
 * step: a smooth half-size draw is a 2x2 box average, so every pixel counts), laid on the app in a small grid whose
 * edge cells are carried out past the glass's edge. The hero keeps those only within a few px of the app, fading into
 * the screen's ground (the darkest cell), so what crosses the app's edge eases off and never smears across the margin.
 * Pure geometry: sizes in px of the loop, positions in the glass layer's (app) px.
 */
export function glassFillGrid(
  glass: { width: number; height: number; app: { x: number; y: number; width: number; height: number } },
  loop: { width: number; height: number }, halvings = 5,
) {
  // the first step to the largest size near half that halves exactly every step after (so each later step is a true
  // 2x2 average, and no sample ever falls outside its source)
  const f = 2 ** (halvings - 1);
  const steps: { w: number; h: number }[] = [];
  let w = Math.floor(loop.width / 2 / f) * f, h = Math.floor(loop.height / 2 / f) * f;
  for (let i = 0; i < halvings; i++) { steps.push({ w, h }); w /= 2; h /= 2; }
  const cells = steps[steps.length - 1];
  const A = glass.app, cw = A.width / cells.w, ch = A.height / cells.h;
  // enough carried-out cells to pass the glass's edge by a cell and a half (a smooth draw reads a cell past its last)
  const pad = {
    left: Math.ceil(A.x / cw + 1.5), top: Math.ceil(A.y / ch + 1.5),
    right: Math.ceil((glass.width - A.x - A.width) / cw + 1.5), bottom: Math.ceil((glass.height - A.y - A.height) / ch + 1.5),
  };
  return {
    steps, cells, cw, ch, pad,
    grid: { w: cells.w + pad.left + pad.right, h: cells.h + pad.top + pad.bottom },
    at: { x: A.x - pad.left * cw, y: A.y - pad.top * ch },
  };
}
