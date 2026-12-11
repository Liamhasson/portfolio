/* The Solution's phone, as numbers (solution.tsx draws it). Round 3 (spec 2026-12-06 §4): one phone that plays one reel
   on its own clock. It is the hero's phone, taken over in the hero's rest pose; as the page scrolls through the four
   steps it comes a little closer and swings slowly round toward us, chasing that pose with a soft spring, and it floats
   gently on top, so it is never fully still. The steps never touch the screen. Pure: no DOM. */
import type { PhonePose } from "./phone3d";
import { PHONE } from "./phone3d";
import { ORBIT_STAGE } from "./hero-orbit";

export const SOLUTION_CHAPTERS = ["guess", "ask", "explain", "teach"] as const;
export type Step = (typeof SOLUTION_CHAPTERS)[number];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (t: number) => t * t * (3 - 2 * t);

/** Which step is under the reading line: 1 to 4 for the last step whose top has passed `line`, 0 before the first.
 *  `stepTops`: each step's top in viewport px, in order. It only brightens that step's caption. */
export function chapterAt(stepTops: readonly number[], line: number): number {
  let c = 0;
  stepTops.forEach((t, i) => { if (t <= line) c = i + 1; });
  return c;
}

/** How far through the steps the page is, 0 to 1: from the first step's top reaching the reading line to the last's. */
export function pinProgress(top: number, height: number, line: number): number {
  return height > 0 ? clamp01((line - top) / height) : 0;
}

/** The phone's base size in its stage: as tall as the stage allows (84%) and never wider than 78% of it. */
export function phoneScale(box: { width: number; height: number }): number {
  return Math.max(0.1, Math.min((box.height * 0.84) / PHONE.height, (box.width * 0.78) / PHONE.width));
}

/** The hero's rest pose: where the Solution takes the phone over. */
export const HANDOFF = { yaw: ORBIT_STAGE.desktop.phone.yaw, pitch: ORBIT_STAGE.desktop.phone.pitch } as const;
/** Where the scroll takes it by the last step: turned a little the other way, closer. */
export const SCROLL_END = { yaw: 8, pitch: 3, grow: 1.15 } as const;

/** The pose the scroll asks for at `p` (0 to 1): one slow S-curve from the hand-off to SCROLL_END. */
export function scrollPose(p: number, box: { width: number; height: number }): PhonePose {
  const k = easeInOut(clamp01(p));
  const base = phoneScale(box);
  return {
    yaw: HANDOFF.yaw + (SCROLL_END.yaw - HANDOFF.yaw) * k,
    pitch: HANDOFF.pitch + (SCROLL_END.pitch - HANDOFF.pitch) * k,
    roll: 0, x: 0, y: 0,
    scale: base * (1 + (SCROLL_END.grow - 1) * k),
  };
}

/** The float on top, `t` seconds in: a few px up and down and a little yaw and roll, on periods that never line up. */
export function drift(t: number): { y: number; yaw: number; roll: number } {
  const w = (period: number) => (2 * Math.PI * t) / period;
  return { y: 6 * Math.sin(w(5.3)), yaw: 1.5 * Math.sin(w(6.1) + 1), roll: 0.8 * Math.sin(w(7.3) + 2) };
}

/** The spring's stiffness: critically damped, it settles within 2% in about 0.65 s. */
export const SPRING_W = 9;
/** One step of a critically damped spring from `x` (moving at `v`) toward `target`, `dt` seconds on, clamped to 1/20 s so
 *  a long gap (a hidden tab, a slow frame) can't throw it. Exact for the step: from rest it never passes the target. */
export function springStep(x: number, v: number, target: number, dt: number): [x: number, v: number] {
  const h = Math.min(Math.max(dt, 0), 1 / 20);
  const d = x - target, w = SPRING_W, e = Math.exp(-w * h);
  const c = v + w * d;
  return [target + (d + c * h) * e, (v - w * c * h) * e];
}

/** The phone below 1100 px (above the steps): the hero's phone layout's lean. */
export function stackPose(box: { width: number; height: number }): PhonePose {
  const P = ORBIT_STAGE.phone.phone;
  return { yaw: P.yaw, pitch: P.pitch, roll: 0, x: 0, y: 0, scale: phoneScale(box) };
}
