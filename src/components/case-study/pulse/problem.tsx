import { useId } from "react";

const MILES = [
  [7, "The first habit loop.", "A goal is set and a first workout is booked."],
  [30, "A routine.", "Weekly challenges, designed to adapt to how you train."],
  [60, "A habit.", "The Training Log, designed to show your progress against yourself."],
  [90, "Staying power.", "My Routine, designed to adapt to your preferences and schedule."],
] as const;

/** Problem (storyboard, Liam, 31 Dec 2026): what the interviews and the platforms showed, then the four milestones as one line.
 *  From Liam's own research (6 interviews, the Urban Sports Club / ClassPass analysis); each feature is worded as what it is
 *  designed to do (the app isn't built). */
export function PulseProblem({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f problem">
      <div className="g12 open">
        <h2 id={id} className="title">{title}</h2>
        <h3 className="big"><b>People cancelled workouts for small reasons,</b> and the apps didn’t react.</h3>
        <p className="q">I interviewed six people and studied Urban Sports Club and ClassPass. Both treat every booking as a one-off, so I designed Pulse around building a habit.</p>
      </div>
      <div className="miles">
        {MILES.map(([day, name, line]) => (
          <div className="mile" key={day}><div className="mile-day"><small>Day</small>{day}</div><p><b>{name}</b> {line}</p></div>
        ))}
      </div>
    </section>
  );
}
