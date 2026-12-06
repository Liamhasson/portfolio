import { useId } from "react";
import { ORBIT_MORE } from "@/content/case-studies/orbit-media";
import { AppScreen } from "./app-screen";

/* Board 06 · Business (round 3): the model, designed and labelled as not built yet. Two lines, then the flow from their
   test date to test day and what comes after. Beside it, the part that is in the app today: they tell Orbit their test
   date, and Today shows the path to it (orbit-clip.mjs date). The board's wording, except its two "X, not Y" lines (Liam's
   copy rule): its tag says "Not built yet" and its pay line says what they pay for. */

export const BUSINESS_TAG = "Not built yet";
export const BUSINESS_LINES = ["No streaks. The test date is the pull.", "They pay for one test at a time."] as const;
export const BUSINESS_FLOW = ["Test date", "Classes until then", "Test day: How did it go?"] as const;
export const BUSINESS_FORK = ["Passed: one offer, the next test", "Didn't pass: no guilt, back to work"] as const;
export const BUSINESS_SCREEN_LABEL = "In the app today: their test date";

export function OrbitBusiness({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f business">
      <div className="biz">
        <div className="biz-text">
          <p className="tag">{BUSINESS_TAG}</p>
          <h2 id={id} className="title">{title}</h2>
          <p className="display">
            {BUSINESS_LINES[0]}
            <span className="quiet"><br />{BUSINESS_LINES[1]}</span>
          </p>
          <ol className="flow" aria-label="From their test date to test day">
            {BUSINESS_FLOW.map((n, i) => (
              <li key={n} className={i === BUSINESS_FLOW.length - 1 ? "node hot" : "node"}>{n}</li>
            ))}
            <li className="fork">
              <ul>
                {BUSINESS_FORK.map((n) => <li key={n} className="node">{n}</li>)}
              </ul>
            </li>
          </ol>
        </div>
        <AppScreen m={ORBIT_MORE.date} label={BUSINESS_SCREEN_LABEL} />
      </div>
    </section>
  );
}
