import { useId } from "react";
import { ORBIT_MORE } from "@/content/case-studies/orbit-media";
import { AppScreen } from "./app-screen";

/* Board 06 · Business (round 4, the draft Liam approved 6 Dec 2026): Orbit's own model, no money comparison, no prices.
   Two lines, then the road from their test date to what comes after it, left to right. The two steps that are in the app
   today play in the page's one phone mockup (orbit-clip.mjs date, path); the two that aren't built are dashed cards,
   each tagged "Not built yet". Last, the measure from Problem's statement: first-try passes. */

export const BUSINESS_TAG = "Not built yet";
export const BUSINESS_LINES = ["No streaks. The test date is the pull.", "They pay for one test at a time."] as const;
export const BUSINESS_BUILT = [
  { id: "date", label: "They set their test date." },
  { id: "path", label: "Orbit plans the road to it." },
] as const;
export const BUSINESS_TEST_DAY = "Test day: How did it go?";
export const BUSINESS_FORK = ["Passed: the next test.", "Didn't pass: back to work, no guilt."] as const;
export const BUSINESS_MEASURE = "We measure it by first-try passes.";

export function OrbitBusiness({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f business">
      <div className="biz">
        <h2 id={id} className="title">{title}</h2>
        <p className="display">
          {BUSINESS_LINES[0]}
          <span className="quiet"><br />{BUSINESS_LINES[1]}</span>
        </p>
        <ol className="road" aria-label="From their test date to test day and after">
          {BUSINESS_BUILT.map((s) => (
            <li key={s.id} className="rd-step">
              <AppScreen m={ORBIT_MORE[s.id]} />
              <p className="rd-l">{s.label}</p>
            </li>
          ))}
          <li className="rd-step rd-later">
            <div className="rd-card">
              <p className="tag">{BUSINESS_TAG}</p>
              <p className="rd-t">{BUSINESS_TEST_DAY}</p>
            </div>
          </li>
          <li className="rd-step rd-later">
            <div className="rd-card">
              <p className="tag">{BUSINESS_TAG}</p>
              <ul className="rd-fork">
                {BUSINESS_FORK.map((f) => <li key={f} className="rd-t">{f}</li>)}
              </ul>
            </div>
          </li>
        </ol>
        <p className="rd-measure">{BUSINESS_MEASURE}</p>
      </div>
    </section>
  );
}
