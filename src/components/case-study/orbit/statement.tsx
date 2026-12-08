"use client";
import { useRef } from "react";
import { useDrawProgress } from "./draw-on-scroll";
import { PROBLEM_STATEMENT } from "./problem";
import { win } from "./sketch-kit";

/** The problem statement on a screen of its own (Liam, 8 Dec 2026: "I want the problem statement to have a screen on its
 *  own. Just the text, no title. no visuals. just premium look for the text and give the problem statement the space it
 *  deserves"). His approved statement in large type, alone on the night. The quieter words are there from the start; each
 *  part's key words light to ink in turn as the screen scrolls in (his taste: motion tied to the scroll), all of them by
 *  the time the screen is fully in view. Under reduced motion they are lit from the start. */

/** Each key's window of the screen's scroll (draw-on-scroll's progress), in reading order. A screen whose top is at the
 *  viewport's top has progress 0.72 / 0.85, about 0.85, so the last one is lit by then. */
export const STATEMENT_LIGHT = PROBLEM_STATEMENT.map((_, i) => [0.2 + i * 0.12, 0.32 + i * 0.12] as const);

/** `title`: the section's name for screen readers only; the screen shows no title. */
export function OrbitStatement({ kind, title }: { kind: "problem"; title: string }) {
  const ref = useRef<HTMLElement>(null);
  useDrawProgress(ref);
  return (
    <section ref={ref} aria-label={title} data-block={kind} className="f pst">
      <p className="pst-text">
        {PROBLEM_STATEMENT.map((p, i) => (
          <span key={p.key}>{p.lead}<b style={win(...STATEMENT_LIGHT[i])}>{p.key}</b>{p.rest}</span>
        ))}
      </p>
    </section>
  );
}
