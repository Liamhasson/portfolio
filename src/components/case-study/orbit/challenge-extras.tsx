"use client";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { ORBIT_CHALLENGE_BEFORE, ORBIT_CHALLENGE_MEDIA, ORBIT_POSES, av1Type } from "@/content/case-studies/orbit-media";
import type { ChallengeExample } from "@/lib/case-studies/types";
import { PhoneMock } from "./phone-mock";

/** Challenges, round 5 (Liam, 6 Dec 2026): two challenges from the build and the ideation; the second, keeping AI on the
 *  plan, shows three examples, each a visual over its lines: what went wrong, then the fix in his orange.
 *  - bounce: his spheres bouncing round him today (the Combo mood's loop), as the lab keeps them.
 *  - facts: the first draft's claim beside what the check found (the checked competitor file: Knowunity has an
 *    exam-date plan).
 *  - answer: the answer screen before the usability round's fix and after it, each whole in the page's phone.
 *  Reduced motion: posters. */
/** Challenge 01's picture (Liam, 6 Dec 2026: "the dashboard's upper part ... the credits that were burned and the whole
 *  timeline"): the top of the AI studio's Overview on the Orbit project, captured from its dashboard that day: the
 *  project's stages, Kickoff to Launch, and its Budget card, 9.32M fresh tokens over 32 agent runs. */
export const STUDIO_BUDGET_SHOT = {
  src: "/case-studies/orbit/built/studio-budget.webp", width: 1600, height: 656,
  alt: "The AI studio's dashboard for Orbit: its stages from Kickoff to Launch, Build under way, and a budget of 9.32 million fresh tokens: 7.74 million by its agents and 1.57 million by its lead, over 32 agent runs.",
  label: "The studio on Orbit: 9.32M tokens, 32 agent runs",
  /** on a phone: the dashboard's own narrow layout, the same view stacked, so its numbers stay readable */
  narrow: { src: "/case-studies/orbit/built/studio-budget-narrow.webp", width: 800, height: 1571 },
} as const;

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
  if (index === 0) {
    return (
      <figure className="ch-studio">
        <picture>
          <source media="(max-width: 700px)" srcSet={STUDIO_BUDGET_SHOT.narrow.src} width={STUDIO_BUDGET_SHOT.narrow.width} height={STUDIO_BUDGET_SHOT.narrow.height} />
          {/* eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like Built's studio shot */}
          <img src={STUDIO_BUDGET_SHOT.src} alt={STUDIO_BUDGET_SHOT.alt} width={STUDIO_BUDGET_SHOT.width} height={STUDIO_BUDGET_SHOT.height} loading="lazy" decoding="async" />
        </picture>
        <figcaption className="label">{STUDIO_BUDGET_SHOT.label}</figcaption>
      </figure>
    );
  }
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
