/**
 * The phone's reveal (Liam, round 4): it starts with its back to us, three-quarters round (the camera plate, the lenses,
 * the body's edge all reading in 3D), already alive (a slow drift, the cards' float language), and turns to face us in
 * one eased turn that settles into its rest pose with one soft overshoot (the cards' landing curve). Its screen shows
 * only once the glass faces the camera, easing in as it comes round (phone3d.ts glassOpacity); the cards start their
 * flights as it does, and land on the moving glass.
 *
 * Pure: poses in the stage's px and degrees (phone3d.ts PhonePose), from the hero's clock (s).
 */
import { glassFacesCamera, type PhonePose, type PhoneView } from "./phone3d";
import { HERO_TIMES, landProgress, phoneNudge, type HeroCard, type PhoneNudge, type ScreenRect } from "./hero-timeline";

export type TurnLayout = "desktop" | "phone";

/** Where the turn starts: its back to us, three-quarters round, tipped and tilted a little (degrees). */
export const TURN_FROM: Record<TurnLayout, { yaw: number; pitch: number; roll: number }> = {
  desktop: { yaw: 152, pitch: 10, roll: -6 },
  phone: { yaw: 150, pitch: 13, roll: -5 },
};

const TAU = Math.PI * 2;
const smooth = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/** Its drift while it waits and turns (a slow rise and fall, a slight sway), fading in from 0 s like the cards' float;
    `u`: px per board unit. The turn carries it off: at rest none is left. */
function drift(t: number, u: number) {
  const k = smooth(t / HERO_TIMES.floatIn);
  return {
    yaw: 2.4 * k * Math.sin((TAU * t) / 4.2 + 0.6),
    pitch: 1.2 * k * Math.sin((TAU * t) / 3.7 + 1.9),
    roll: 0.9 * k * Math.sin((TAU * t) / 4.9 + 2.6),
    y: 7 * u * k * Math.sin((TAU * t) / 3.9 + 0.3),
  };
}

/** How far round the turn is at t: 0 before it, one soft overshoot past 1 near its end, exactly 1 from its end on. */
export const turnProgress = (t: number) => landProgress((t - HERO_TIMES.turnAt) / HERO_TIMES.turn);
/** When the turn has settled, s. */
export const turnEnd = () => HERO_TIMES.turnAt + HERO_TIMES.turn;

/**
 * The phone at t, before the landings' nudges: its back pose (drifting) laid toward its rest pose by the turn's
 * progress, never swapped: pose = from + (rest − from)·progress. From the turn's end on, exactly its rest pose.
 */
export function turnPose(t: number, rest: PhonePose, u: number, layout: TurnLayout): PhonePose {
  if (t >= turnEnd()) return rest;
  const F = TURN_FROM[layout], d = drift(t, u), p = turnProgress(t);
  const yaw = F.yaw + d.yaw, pitch = F.pitch + d.pitch, roll = F.roll + d.roll, y = rest.y + d.y;
  return {
    yaw: yaw + (rest.yaw - yaw) * p, pitch: pitch + (rest.pitch - pitch) * p, roll: roll + (rest.roll - roll) * p,
    x: rest.x, y: y + (rest.y - y) * p, scale: rest.scale,
  };
}

/** A pose with a landing's nudge added (board units, down positive; degrees). */
export const nudged = (p: PhonePose, k: PhoneNudge, u: number): PhonePose =>
  ({ ...p, x: p.x + k.x * u, y: p.y + k.y * u, yaw: p.yaw + k.yaw, pitch: p.pitch + k.pitch });

/** The phone through the intro: turning, then taking each card's landing on top of the turn. */
export function introPose(t: number, rest: PhonePose, u: number, layout: TurnLayout, cards: readonly HeroCard[], rects: readonly ScreenRect[]): PhonePose {
  return nudged(turnPose(t, rest, u, layout), phoneNudge(t, cards, rects), u);
}

/** When the glass first faces the camera on the turn (its screen may show from here), s. */
export function faceTime(rest: PhonePose, view: PhoneView, u: number, layout: TurnLayout): number {
  for (let t = HERO_TIMES.turnAt; t <= turnEnd(); t += 0.001) if (glassFacesCamera(turnPose(t, rest, u, layout), view)) return t;
  return turnEnd();
}

/** A pose between two (each value eased by `a`, 0..1): a card's frame, from the world (the rest pose's glass plane) to
    the turning glass it lands on. */
export function lerpPose(a: PhonePose, b: PhonePose, k: number): PhonePose {
  return {
    yaw: a.yaw + (b.yaw - a.yaw) * k, pitch: a.pitch + (b.pitch - a.pitch) * k, roll: a.roll + (b.roll - a.roll) * k,
    x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, scale: a.scale + (b.scale - a.scale) * k,
  };
}
