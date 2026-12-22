import { useId } from "react";
import { PROBLEM_OFFICIAL, PROBLEM_STATS } from "./problem";

/** Problem on one screen (Liam, 22 Dec 2026): what goes wrong, in one sentence, then the proof. The numbers, the reviews
 *  and their sources are problem.tsx's own. Knowunity gets one fair line: its lessons are drawn too. */
export const WHY_LINE = "Study apps drill a bank of questions. On test day the words change, and learners who know the answers by heart get stuck.";
export const WHY_KNOWUNITY = "Knowunity draws its lessons too. What I wanted to add is the learner answering all the way through.";

function Source({ href, children, note }: { href: string; children: string; note: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}<span className="vh">{note}</span></a>;
}

export function OrbitWhy({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  const r = PROBLEM_OFFICIAL.review;
  return (
    <section aria-labelledby={id} data-block={kind} className="f why">
      <div className="g12">
        <h2 id={id} className="title">{title}</h2>
        <p className="display">{WHY_LINE}</p>
      </div>
      <ul role="list" className="wy-row">
        {PROBLEM_STATS.map((s) => (
          <li key={s.n}>
            <p className="wy-n">{s.n}</p>
            <p className="wy-t">{s.line}</p>
            <p className="src"><Source href={s.href} note={s.note}>{s.source}</Source></p>
          </li>
        ))}
        <li>
          <p className="wy-n">{`${PROBLEM_OFFICIAL.mismatch} of ${PROBLEM_OFFICIAL.reviews}`}</p>
          <p className="wy-t">latest reviews of the official app say the real test didn&rsquo;t match.</p>
          <p className="src"><Source href={r.href} note={PROBLEM_OFFICIAL.sources[1].note}>{PROBLEM_OFFICIAL.sources[1].text}</Source></p>
        </li>
      </ul>
      <p className="wy-kn">{WHY_KNOWUNITY}</p>
    </section>
  );
}
