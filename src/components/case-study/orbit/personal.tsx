import { useId } from "react";
import { ORBIT_PERSONAL, type PersonalId } from "@/content/case-studies/orbit-media";
import { AppScreen } from "./app-screen";

/* Personalization (round 4, Liam's approved draft of 6 Dec 2026, in place of Business, which needed screens that were
   never designed): what makes Orbit work for each person with a test. Four moments, each a loop of the app as it is
   (orbit-clip.mjs onboard, drawn, twice, practice) in the page's one phone mockup, a number, a title and a line or two
   under it. Every claim is the app's own (the snapshot at 2cd7e37): the first run (js/flow.js, catalog.js LEVELS, the
   word help), the class (klass.js: wrong once, back to the sketch; wrong twice, another way in), and Practice for you
   (skills.js, state.js: a wrong answer due the next day; "You said you've got … Show me?"). */

export const PERSONAL_LINE = "Orbit starts where each learner is and keeps up as they answer.";
export const PERSONAL_STEPS: readonly { id: PersonalId; title: string; text: string }[] = [
  { id: "onboard", title: "They tell him about their test.",
    text: "They pick their test, its date and their level in each subject. They start where they need him most, and if English is their second language, harder words explain themselves on a tap." },
  { id: "drawn", title: "He teaches by drawing.",
    text: "Each class is a sketch Orbit draws while he explains. They guess first, and the guess is never marked." },
  { id: "twice", title: "Wrong answers get a new way in.",
    text: "Wrong once, and he goes back to the sketch that taught it. Wrong twice, and he explains it another way." },
  { id: "practice", title: "Practice follows them.",
    text: "Five questions from their trickiest skills, picked again after every answer. Missed ones come back the next day. Say they've got a subject, and he asks them to prove it." },
];

export function OrbitPersonal({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f personal">
      <div className="pz">
        <h2 id={id} className="title">{title}</h2>
        <p className="display">{PERSONAL_LINE}</p>
        <ol className="pz-steps">
          {PERSONAL_STEPS.map((s, i) => (
            <li key={s.id} className="pz-step">
              <AppScreen m={ORBIT_PERSONAL[s.id]} />
              <span className="pz-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="pz-t">{s.title}</h3>
              <p className="pz-p">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
