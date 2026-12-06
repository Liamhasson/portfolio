import { useId } from "react";
import { ORBIT_LAB, ORBIT_LOOPS } from "@/content/case-studies/orbit-media";
import { AppScreen } from "./app-screen";

/* Board 07 · How it was built (round 3): the line, the studio story in the board's words, then the proof side by side,
   both moving: the cutouts lab where Three in a row was tuned (orbit-clip.mjs lab), and the same cutout in a class (the
   ask loop). Under the words, the app repo's counts at the snapshot's commit (2cd7e37, 5 Dec 2026; the board's 237 was
   an earlier count, re-counted at build as the board asked). */

export const BUILT_LINE = "I directed. Claude coded.";
export const BUILT_STUDIO =
  "My AI studio did the early research and direction. Building with it needed too much steering and overran its budget, so I directed the rest myself.";
/** The app repo at the snapshot's commit: `git rev-list --count 2cd7e37` and its test files (tests/, *.test.*). */
export const BUILT_REPO = { commits: 218, testFiles: 68, at: "at the 5 Dec build" } as const;
export const BUILT_LABELS = { lab: "Tuned in the lab", app: "Then used in the app" } as const;

export function OrbitBuilt({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f built">
      <div className="bt">
        <div className="bt-text">
          <h2 id={id} className="title">{title}</h2>
          <p className="display">{BUILT_LINE}</p>
          <p className="studio">{BUILT_STUDIO}</p>
          <p className="repo label">
            <span><b>{BUILT_REPO.commits}</b> commits</span>
            <span><b>{BUILT_REPO.testFiles}</b> test files</span>
            <span>{BUILT_REPO.at}</span>
          </p>
        </div>
        <div className="bt-pair">
          <AppScreen m={ORBIT_LAB} label={BUILT_LABELS.lab} />
          <AppScreen m={ORBIT_LOOPS.ask} label={BUILT_LABELS.app} />
        </div>
      </div>
    </section>
  );
}
