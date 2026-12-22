/** Outcome, in thoughts rather than numbers, as Orbit has no users yet (Liam, 22 Dec 2026: "my thought process"; and
 *  "Don't invent metrics, users, quotes or results"): what works, what comes first with real learners, what went wrong. */
export const NEXT_STEPS = [
  { t: "What works", b: "Five classes across two tests, from the first tap to practice, built for a phone." },
  { t: "What I'd measure first", b: "Whether learners get a reworded question right a few days later. That's the promise. Then, how many finish their first class and come back the next day." },
  { t: "What I got wrong", b: "I kept adding screens before the basics matched, and then had to rebuild them on the system. Next time the system comes first." },
] as const;

export function OrbitNextSteps() {
  return (
    <ul role="list" className="nxt">
      {NEXT_STEPS.map((n) => <li key={n.t}><h3>{n.t}</h3><p>{n.b}</p></li>)}
    </ul>
  );
}
