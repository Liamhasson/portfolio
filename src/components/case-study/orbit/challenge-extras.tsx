"use client";
import type { ChallengeExample } from "@/lib/case-studies/types";
import { DriftDiagram } from "./drift-diagram";
import { StallDiagram } from "./stall-diagram";

/** The Challenges' pictures (round 6, Liam, 7 Dec 2026: "a visual presentation of the challenge itself"), both in the
 *  pencil of his look's sketchbook and drawn as the page scrolls: 01, the studio stalling at the build
 *  (stall-diagram.tsx); 02, the AI drifting from the plan three times and my nudge back each time, one drift for each
 *  real example (drift-diagram.tsx). */
export function OrbitChallengeExtras({ index, examples }: { index: number; examples?: readonly ChallengeExample[] }) {
  if (index === 0) return <StallDiagram />;
  return examples?.length ? <DriftDiagram examples={examples} /> : null;
}
