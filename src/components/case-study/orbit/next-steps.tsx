import { Drift, HOME } from "./drift";

/** Outcome, in thoughts rather than numbers, as Orbit has no users yet (Liam, 22 Dec 2026: "my thought process"; and
 *  "Don't invent metrics, users, quotes or results"): what works, and what comes first with real learners. Beside them,
 *  pieces of the app's home screen float among its drawings. */
export const NEXT_STEPS = [
  { t: "What works", b: "Five classes across two tests, from the first tap to practice, built for a phone." },
  { t: "What I'd measure first", b: "Whether learners get a reworded question right a few days later. That's the promise. Then, how many finish their first class and come back the next day." },
] as const;

export function OrbitNextSteps() {
  return (
    <>
      <ul role="list" className="nxt">
        {NEXT_STEPS.map((n) => <li key={n.t}><h3>{n.t}</h3><p>{n.b}</p></li>)}
      </ul>
      <Drift pieces={HOME} className="drift-home" />
    </>
  );
}
