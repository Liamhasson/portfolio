"use client";
import { useRef } from "react";
import { PROBLEM_STATEMENT } from "@/content/case-studies/cyvore-new";
import { useDrawProgress } from "../orbit/draw-on-scroll";

/** The problem statement alone on its own screen, its key words lighting in turn as it scrolls in, all lit by the time it
 *  fills the view (as on Orbit, orbit/statement.tsx). Under reduced motion they are lit from the start. */
export const STATEMENT_LIGHT = PROBLEM_STATEMENT.map((_, i) => [0.2 + i * 0.12, 0.32 + i * 0.12] as const);

/** `title`: the section's name for screen readers; the screen shows no title. */
export function CyvoreNewStatement({ kind, title }: { kind: "problem"; title: string }) {
  const ref = useRef<HTMLElement>(null);
  useDrawProgress(ref);
  return (
    <section ref={ref} aria-label={title} data-block={kind} className="f dark solo pst">
      <p className="state">
        {PROBLEM_STATEMENT.map((p, i) => (
          <span key={p.key}>{p.lead}<b style={{ "--a": STATEMENT_LIGHT[i][0], "--b": STATEMENT_LIGHT[i][1] }}>{p.key}</b>{p.rest}</span>
        ))}
      </p>
    </section>
  );
}
