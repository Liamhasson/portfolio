import { ORBIT_LOOPS, ORBIT_MORE } from "@/content/case-studies/orbit-media";
import { AppScreen } from "./app-screen";

/** Impact, between the lines and the link (round 3): the working app, more than the one class: a class from each of its
 *  two tests, and the history class the page followed, each playing (orbit-clip.mjs board, government, sat). Labels are
 *  the app's own test and class names (js/lessons/catalog.js in the snapshot). */
export const ORBIT_CLASSES = [
  { m: ORBIT_LOOPS.board, label: "Life in the UK · A long and illustrious history" },
  { m: ORBIT_MORE.government, label: "Life in the UK · The UK government" },
  { m: ORBIT_MORE.sat, label: "SAT · Where two lines meet" },
] as const;

export function OrbitOutcomeVisual() {
  return (
    <ul className="ov" aria-label="Three of Orbit's classes">
      {ORBIT_CLASSES.map((c) => (
        <li key={c.label}><AppScreen m={c.m} label={c.label} /></li>
      ))}
    </ul>
  );
}
