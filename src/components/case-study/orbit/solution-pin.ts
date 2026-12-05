/* The Solution's pinned phone, as numbers (solution.tsx draws it). The class plays in order while the page scrolls: the
   swell first (Today opening the class), then the four steps (the board step left in round 3: a UI choice, not a solution). The phone is the hero's, taken over in the hero's own pose
   (hero-orbit.ts ORBIT_STAGE.desktop: the hero hands its phone on at the pose it rests in), and it turns a little toward
   us as the class goes on. Pure: no DOM. */
import type { PhonePose } from "./phone3d";
import { PHONE } from "./phone3d";
import { ORBIT_STAGE } from "./hero-orbit";

export const SOLUTION_CHAPTERS = ["swell", "guess", "ask", "explain", "teach"] as const;
export type Chapter = (typeof SOLUTION_CHAPTERS)[number];
export type Step = Exclude<Chapter, "swell">;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (t: number) => t * t * (3 - 2 * t);

/** Which chapter is on: the last step whose top has passed `line` (the viewport's reading line), or the swell before
 *  the first. `stepTops`: each step's top in viewport px, in order. */
export function chapterAt(stepTops: readonly number[], line: number): number {
  let c = 0;
  stepTops.forEach((t, i) => { if (t <= line) c = i + 1; });
  return c;
}

/** How far through the class the page is, 0 to 1: from the steps' top reaching the reading line to their end reaching it. */
export function pinProgress(top: number, height: number, line: number): number {
  return height > 0 ? clamp01((line - top) / height) : 0;
}

/** The phone's size in its stage: as tall as the stage allows (84%) and never wider than 78% of it. */
export function phoneScale(box: { width: number; height: number }): number {
  return Math.max(0.1, Math.min((box.height * 0.84) / PHONE.height, (box.width * 0.78) / PHONE.width));
}

/** The hero's rest pose: where the pin takes the phone over. */
export const HANDOFF = { yaw: ORBIT_STAGE.desktop.phone.yaw, pitch: ORBIT_STAGE.desktop.phone.pitch } as const;
/** Where it ends, after the last step: turned most of the way to us, still leaning. */
export const PIN_END = { yaw: -6, pitch: 3 } as const;
/** A loop change nudges the phone (degrees of yaw), settling within about half a second, as the hero's landings do. */
export const SWAP_NUDGE = 2.2;
export const SWAP_SETTLE_S = 0.55;

/** The swap's nudge `t` seconds after a change: out fast, back softly, nothing left at SWAP_SETTLE_S. */
export function swapNudge(t: number): number {
  if (t <= 0 || t >= SWAP_SETTLE_S) return 0;
  const k = t / SWAP_SETTLE_S;
  return SWAP_NUDGE * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k) ** 1.4;
}

/** The pinned phone's pose at `progress` (0 to 1), centred in a stage of this size, plus a swap's nudge. */
export function pinPose(progress: number, box: { width: number; height: number }, nudge = 0): PhonePose {
  const k = easeInOut(clamp01(progress));
  return {
    yaw: HANDOFF.yaw + (PIN_END.yaw - HANDOFF.yaw) * k + nudge,
    pitch: HANDOFF.pitch + (PIN_END.pitch - HANDOFF.pitch) * k,
    roll: 0, x: 0, y: 0, scale: phoneScale(box),
  };
}

/** A stacked step's phone (below 1100 px, and under reduced motion): the hero's phone layout's lean. */
export function stackPose(box: { width: number; height: number }): PhonePose {
  const P = ORBIT_STAGE.phone.phone;
  return { yaw: P.yaw, pitch: P.pitch, roll: 0, x: 0, y: 0, scale: phoneScale(box) };
}
