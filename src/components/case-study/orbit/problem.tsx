import Image from "next/image";
import { useId } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { ORBIT_PROBLEM_PHONE } from "@/content/case-studies/orbit-media";

/* Board 03 · Problem (docs/prototypes/orbit-mockups.html): the story in two lines, the gap as three columns, two real
   store reviews. The board is the wording. Every fact traces to the researcher's files (products/orbit/work/researcher/):
   the competitor lines to competitors-2026-11-26.md's "What's safe to say", the reviews to evidence.md, word for word,
   with their stars, names and dates as recorded. No motion: the block is still (the phone is a picture, not a renderer). */

/** A competitor's clip (Liam's own screen recording, still to come): nothing at all on the page while `src` is empty. */
export type Clip = { src: string; poster: string; label: string };

export const PROBLEM_STORY = [
  "It began as a remake of Knowunity's whiteboard, for a job interview.",
  "The job didn't come. The idea stayed.",
] as const;

type Column = { id: string; name: string; fact: string; source: string; clip?: Clip };

export const PROBLEM_GAP: readonly Column[] = [
  {
    id: "knowunity", name: "Knowunity",
    fact: "Asks for your exam date and builds a day-by-day plan.",
    source: "Knowunity help: study plans · checked 26 Nov 2026",
    clip: { src: "", poster: "", label: "Knowunity's study plan, asking for the exam date" },
  },
  {
    id: "duolingo", name: "Duolingo",
    fact: "Says its own streak runs on loss aversion.",
    source: "Duolingo blog: the streak · checked 26 Nov 2026",
    clip: { src: "", poster: "", label: "Duolingo's streak" },
  },
];

export const PROBLEM_ORBIT = {
  name: "Orbit",
  fact: "One test, one date, and a plan that ends there.",
  source: "Today: the test, its date, on time",
} as const;

type Review = { quote: string; stars: 1 | 2 | 3 | 4 | 5; name: string; date: string; app: string; store: string };

/** Real store reviews: their own words, case and punctuation, untouched. */
export const PROBLEM_REVIEWS: readonly Review[] = [
  { quote: "Went through over 400 questions on here just to barely see any in the actual test.",
    stars: 1, name: "Sasco876", date: "12 Dec 2024", app: "Life in the UK - 2026", store: "App Store" },   // as evidence.md names the app
  { quote: "when we get a question wrong I'd rather it explain and maybe give us a practice question rather than saying wrong or incorrect",
    stars: 4, name: "Dory0366", date: "26 May 2026", app: "Knowunity", store: "App Store" },
];

/** A competitor's clip under its fact: muted, looping, inline, poster first (LazyVideo). Nothing while it has no src. */
export function CompetitorClip({ clip }: { clip: Clip }) {
  if (!clip.src) return null;
  return (
    <div className="clip">
      <LazyVideo src={clip.src} poster={clip.poster} label={clip.label} />
    </div>
  );
}

const STAR = "M12 2.6l2.83 5.73 6.32.92-4.57 4.46 1.08 6.3L12 17.03l-5.66 2.98 1.08-6.3L2.85 9.25l6.32-.92z";

/** Filled and empty stars, read out as "n of 5 stars". */
function Stars({ n }: { n: number }) {
  return (
    <span className="stars" role="img" aria-label={`${n} of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} className={i < n ? "on" : "off"} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={STAR} /></svg>
      ))}
    </span>
  );
}

export function OrbitProblem({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  const P = ORBIT_PROBLEM_PHONE;
  return (
    <section aria-labelledby={id} data-block={kind} className="f problem">
      <div className="g12">
        <h2 id={id} className="title">{title}</h2>
        <div className="story">
          <p className="display">{PROBLEM_STORY[0]}</p>
          <p className="display quiet">{PROBLEM_STORY[1]}</p>
        </div>
      </div>
      <ul className="gap3">
        {PROBLEM_GAP.map((c) => (
          <li key={c.id} className="col">
            <h3 className="label">{c.name}</h3>
            <p className="fact">{c.fact}</p>
            <p className="src">{c.source}</p>
            {c.clip && <CompetitorClip clip={c.clip} />}
          </li>
        ))}
        <li className="col us">
          <h3 className="label">{PROBLEM_ORBIT.name}</h3>
          <p className="fact">{PROBLEM_ORBIT.fact}</p>
          <p className="src">{PROBLEM_ORBIT.source}</p>
        </li>
      </ul>
      {/* The row under the strip: Orbit's phone in column 3, the two reviews stacked under Knowunity and Duolingo
          (a competitor's clip, when it exists, stays under its own fact in the strip above, so nothing here moves).
          The phone comes first: the phone layout reads Orbit's fact, his phone, then the reviews. */}
      <div className="row2">
        <div className="vis">
          <Image src={P.src} alt={P.alt} width={P.width} height={P.height} sizes="(min-width: 1100px) 15vw, 54vw" />
        </div>
        <div className="reviews">
          {PROBLEM_REVIEWS.map((r) => (
            <figure key={r.name} className="rev">
              <blockquote><q>{r.quote}</q></blockquote>
              <figcaption className="who">
                <Stars n={r.stars} />
                <span className="src">{`${r.name} · ${r.date} · ${r.app}, ${r.store}`}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
