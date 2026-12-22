import { useId, type ComponentType } from "react";
import { isPairChallenge, isStoryChallenge, type Challenge, type ChallengeExample } from "@/lib/case-studies/types";

/** Board frame 06 · Challenges: numbered, each with its chips (and final screen) from the study, then what happened,
    what I did and what it changed. A before-and-after challenge (Orbit) hands its two lines to the study's Extras, which
    sets each under its screen. A story challenge (Orbit, round 5) is its short story, then its examples, which the
    study's Extras sets with their visuals. */
export function ChallengeList({ challenges, intro, Extras, After }: { challenges: readonly Challenge[]; intro?: string; Extras?: ComponentType<{ index: number; pair?: { before: string; after: string }; examples?: readonly ChallengeExample[] }>; After?: ComponentType }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="f chal">
      <div className="g12">
        <h2 id={headingId} className="title" style={{ gridColumn: "1 / 10", marginLeft: "calc(var(--u) * -3)" }}>
          {challenges.length === 1 ? "Challenge" : "Challenges"}
        </h2>
        {intro && <p className="intro">{intro}</p>}
      </div>
      <ol role="list" className={["chs", challenges.length === 1 && "one", challenges.length === 2 && "two", Extras && challenges.length > 2 && challenges.every((c) => isStoryChallenge(c) && !c.examples) && "story"].filter(Boolean).join(" ")}>
        {challenges.map((c, i) => (
          <li key={c.title} className="ch">
            <div className="ch-head">
              <span className="ch-num">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="ch-title">{c.key && c.title.startsWith(c.key) ? <><b>{c.key}</b>{c.title.slice(c.key.length)}</> : c.title}</h3>
            </div>
            {isPairChallenge(c) ? (
              Extras && <Extras index={i} pair={{ before: c.before, after: c.after }} />
            ) : isStoryChallenge(c) ? (
              <>
                <p className="ch-story">{c.story}{c.lesson && <> <b>{c.lesson}</b></>}</p>
                {Extras && <Extras index={i} examples={c.examples} />}
              </>
            ) : (
              <>
                {Extras && <Extras index={i} />}
                <div className="step">
                  <div className="k">What happened</div>
                  <p>{c.happened}</p>
                </div>
                <div className="step">
                  <div className="k">What I did</div>
                  <p>{c.did}</p>
                </div>
                <div className="step res">
                  <div className="k">What it changed</div>
                  <p>{c.changed}</p>
                </div>
              </>
            )}
          </li>
        ))}
      </ol>
      {After && <After />}
    </section>
  );
}
