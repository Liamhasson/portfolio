"use client";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { ORBIT_CHALLENGE_BEFORE, ORBIT_CHALLENGE_MEDIA, ORBIT_POSES, av1Type } from "@/content/case-studies/orbit-media";
import type { ChallengeExample } from "@/lib/case-studies/types";
import { PhoneMock } from "./phone-mock";
import { StallDiagram } from "./stall-diagram";

/** Challenges, round 5 (Liam, 6 Dec 2026): two challenges from the build and the ideation; the second, keeping AI on the
 *  plan, shows three examples, each a visual over its lines: what went wrong, then the fix in his orange.
 *  - bounce: his spheres bouncing round him today (the Combo mood's loop), as the lab keeps them.
 *  - facts: the first draft's claim beside what the check found (the checked competitor file: Knowunity has an
 *    exam-date plan).
 *  - answer: the answer screen before the usability round's fix and after it, each whole in the page's phone.
 *  Reduced motion: posters. */
export const FACT_CHECK = { draft: "Knowunity ignores the test date.", checked: "It has an exam-date plan." } as const;

const ANSWER = 0;   // the answer state is the first of the usability round's recorded before-and-afters

function Phone({ m, tag }: { m: (typeof ORBIT_CHALLENGE_MEDIA)[number]; tag: "Before" | "After" }) {
  return (
    <figure className={`ch-side ${tag.toLowerCase()}`}>
      <PhoneMock screen={{ width: m.width, height: m.height }}>
        <LazyVideo deferPoster src={m.src} poster={m.poster!} label={m.alt} />
      </PhoneMock>
      <figcaption><span className="tag">{tag}</span></figcaption>
    </figure>
  );
}

function Visual({ id }: { id: string }) {
  if (id === "bounce") {
    const m = ORBIT_POSES.combo;
    return (
      <div className="ex-vis ex-bounce">
        <LazyVideo deferPoster src={m.video} poster={m.poster} label="Orbit with his spheres bouncing round him, as his lab tunes them."
          webm={m.video.replace(/\.mp4$/, ".webm")} webmType={av1Type(m.av1Level)} />
      </div>
    );
  }
  if (id === "facts") {
    return (
      <div className="ex-vis ex-facts">
        <p className="ex-claim draft"><span className="tag">First draft</span><q>{FACT_CHECK.draft}</q></p>
        <p className="ex-claim checked"><span className="tag">Checked</span><span>{FACT_CHECK.checked}</span></p>
      </div>
    );
  }
  if (id === "answer") {
    return (
      <div className="ex-vis ch-shot">
        <Phone m={ORBIT_CHALLENGE_BEFORE[ANSWER]} tag="Before" />
        <Phone m={ORBIT_CHALLENGE_MEDIA[ANSWER]} tag="After" />
      </div>
    );
  }
  return null;
}

export function OrbitChallengeExtras({ index, examples }: { index: number; examples?: readonly ChallengeExample[] }) {
  if (index === 0) return <StallDiagram />;
  if (!examples?.length) return null;
  return (
    <ul className="ch-examples" role="list">
      {examples.map((e) => (
        <li key={e.id} className="ch-ex" data-ex={e.id}>
          <Visual id={e.id} />
          <h4 className="ex-t">{e.title}</h4>
          <p className="ex-happened">{e.happened}</p>
          <p className="ex-fix">{e.fix}</p>
        </li>
      ))}
    </ul>
  );
}
