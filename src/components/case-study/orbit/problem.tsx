import { useId } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { AV1_LEVEL, ORBIT_PROBLEM_CLIPS, av1Type } from "@/content/case-studies/orbit-media";

/* Problem, round 3 (docs/superpowers/specs/2026-12-06-orbit-round-3-design.md §3): the problem in one line (Liam, 5 Dec),
   then Duolingo and Knowunity as they are, two loops cut from Liam's own screen recordings of 5 Dec 2026, side by side,
   then two real store reviews. The captions say only what the loops show: Duolingo's 67 seconds run from "Lesson
   complete!" (131.0 s into his recording) to home (198.0 s); Knowunity's free board every 5 days is its own notice. The
   reviews come from the researcher's evidence.md (products/orbit/work/researcher/), word for word, with their stars,
   names and dates as recorded. Each outside source is a link to it. */

export const PROBLEM_LINE = "Most study apps are designed to keep you coming back.";

type App = { id: keyof typeof ORBIT_PROBLEM_CLIPS; name: string; caption: string; source: string; href: string };

/** `href`: the app's page on the App Store (a screen recording has no link of its own). */
export const PROBLEM_APPS: readonly App[] = [
  { id: "duolingo", name: "Duolingo", caption: "67 seconds of rewards after one lesson.",
    source: "Duolingo, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id570060128" },
  { id: "knowunity", name: "Knowunity", caption: "One free board. Next one in 5 days.",
    source: "Knowunity, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id1484296272" },
];

/** `href`: the app's page on the store. The App Store has no link to one review, so the link says where it goes: the
 *  app's store page, where the review lives. */
type Review = { quote: string; stars: 1 | 2 | 3 | 4 | 5; name: string; date: string; app: string; store: string; href: string };

/** Real store reviews: their own words, case and punctuation, untouched. */
export const PROBLEM_REVIEWS: readonly Review[] = [
  { quote: "Went through over 400 questions on here just to barely see any in the actual test.",
    stars: 1, name: "Sasco876", date: "12 Dec 2024", app: "Life in the UK - 2026", store: "App Store",   // as evidence.md names the app
    href: "https://apps.apple.com/gb/app/id1556292798" },
  { quote: "when we get a question wrong I'd rather it explain and maybe give us a practice question rather than saying wrong or incorrect",
    stars: 4, name: "Dory0366", date: "26 May 2026", app: "Knowunity", store: "App Store",
    href: "https://apps.apple.com/us/app/id1484296272" },
];

/** A source, opening in a new tab; the words after the visible ones are for screen readers only (.vh). */
function SourceLink({ href, children, note }: { href: string; children: string; note: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}<span className="vh">{note}</span>
    </a>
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
  return (
    <section aria-labelledby={id} data-block={kind} className="f problem">
      <div className="g12">
        <h2 id={id} className="title">{title}</h2>
        <p className="display">{PROBLEM_LINE}</p>
      </div>
      <div className="pr-row">
      <div className="apps">
        {PROBLEM_APPS.map((a) => {
          const m = ORBIT_PROBLEM_CLIPS[a.id];
          return (
            <figure key={a.id} className="app">
              <div className="screen">
                <LazyVideo src={m.src} webm={m.src.replace(/\.mp4$/, ".webm")} webmType={av1Type(AV1_LEVEL.loops)} poster={m.poster!} label={m.alt} />
              </div>
              <figcaption>
                <h3 className="label">{a.name}</h3>
                <p className="cap">{a.caption}</p>
                <p className="src"><SourceLink href={a.href} note=": the app's store page, opens in a new tab">{a.source}</SourceLink></p>
              </figcaption>
            </figure>
          );
        })}
      </div>
      <div className="reviews">
        {PROBLEM_REVIEWS.map((r) => (
          <figure key={r.name} className="rev">
            <blockquote><q>{r.quote}</q></blockquote>
            <figcaption className="who">
              <Stars n={r.stars} />
              <span className="src">
                {`${r.name} · ${r.date} · `}
                <SourceLink href={r.href} note=": the app's store page, opens in a new tab">{`${r.app}, ${r.store}`}</SourceLink>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
      </div>
    </section>
  );
}
