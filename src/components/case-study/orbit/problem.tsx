import { useId } from "react";
import { ORBIT_PROBLEM_CLIPS, ORBIT_PROBLEM_CUES } from "@/content/case-studies/orbit-media";
import { ProblemClip } from "./problem-clip";

/* Competitor analysis (Liam, 8 Dec 2026: the problem statement moved to a screen of its own, statement.tsx, and this
   section became Competitor analysis, the study apps people use today looked at in use). Before it, round 4: the problem
   statement (Liam's template, his approved draft of 6 Dec 2026), then three kinds of study app side by side, all on one
   desktop screen. Now (Liam, 8 Dec 2026: "between the problem statement and the competitor analysis, there's these two
   stats"): the two tests in numbers first, then the Competitor analysis title and the three kinds of study app. Duolingo and Knowunity each play in the page's phone mockup, their three
   problems beside them and a real store review under those. Duolingo and Knowunity are one lesson and one class each, recorded by
   Liam on 5 Dec 2026, re-cut to slow down on three moments each; every line says only what its moment shows (checked
   frame by frame on 6 Dec). Test-prep apps are a real store review, from the researcher's evidence.md
   (products/orbit/work/researcher/), word for word, with its stars, name and date as recorded. Each source is a link. */

/** The problem statement, approved by Liam on 6 Dec 2026, in the template's five parts: who and their goal, the obstacle,
 *  its root cause, the harm, and how it is measured. `key`: the part's few words that carry it, lit in ink. */
export const PROBLEM_STATEMENT = [
  { lead: "", key: "People with a test date", rest: ", like the Life in the UK test or the SAT, are trying to learn the material before that day, " },
  { lead: "but their study apps ", key: "drill the same question banks and chase daily streaks", rest: ", " },
  { lead: "because they're ", key: "built to keep people coming back", rest: ". " },
  { lead: "This leads to learners who know the answers by heart but ", key: "meet questions they've never seen on test day", rest: ", " },
  { lead: "which we can measure by ", key: "how many pass on their first try", rest: "." },
] as const;
export const PROBLEM_TEXT = PROBLEM_STATEMENT.map((p) => p.lead + p.key + p.rest).join("");

/** The two tests in numbers (round 4, Liam's approved draft of 6 Dec 2026), each from its own publisher's figures.
 *  Life in the UK: the Home Office's table LUK_01, Jul to Sep 2026: 103,267 tests taken, 78,707 passed, so 24,560 failed
 *  (24%; it counts tests, so a resit counts again). The SAT: the College Board, 30 Sep 2025: 39% of the class of 2025's
 *  takers met both college-readiness benchmarks, so 61% missed at least one. */
export const PROBLEM_STATS = [
  { n: "1 in 4", line: "Life in the UK tests are failed.", source: "Home Office · Jul–Sep 2026",
    href: "https://assets.publishing.service.gov.uk/media/6b0581e965ba947e5dc0504a/visas-status-and-immigration-data-jul-to-sep-2026.ods",
    note: ": its table LUK_01, a spreadsheet, opens in a new tab" },
  { n: "6 in 10", line: "SAT takers miss a college-ready score.", source: "College Board · class of 2025",
    href: "https://newsroom.collegeboard.org/sat-participation-class-2025-surpasses-2-million-test-takers-first-time-2020",
    note: ": its release of 30 Sep 2025, opens in a new tab" },
] as const;

/** Real store reviews: their own words, case and punctuation, untouched (evidence.md; its "..." are the researcher's cuts). */
type Review = { quote: string; stars: 1 | 2 | 3 | 4 | 5; name?: string; date: string; app: string; store: string; href: string };

type App = { id: keyof typeof ORBIT_PROBLEM_CLIPS; name: string; lines: readonly [string, string, string]; source: string; href: string; review: Review };

/** `href`: the app's page on the App Store (a screen recording has no link of its own). */
export const PROBLEM_APPS: readonly App[] = [
  { id: "duolingo", name: "Duolingo",
    lines: ["85 seconds of matching word pairs.", "17 seconds selling Super.", "A streak goal that pays in gems."],
    source: "Duolingo · one lesson, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id570060128",
    review: { quote: "Has become difficult to use since the introduction of new non-learning related features... the mountain of post-lesson animations now break concentration.",
      stars: 2, name: "flat_D", date: "11 Nov 2026", app: "Duolingo", store: "App Store", href: "https://apps.apple.com/gb/app/id570060128" } },
  { id: "knowunity", name: "Knowunity",
    lines: ["One free board every 5 days.", "It draws and asks nothing.", "Asking for a quiz hits the paywall."],
    source: "Knowunity · one class, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id1484296272",
    // evidence.md records no name for this one
    review: { quote: "now everything is behind a paywall and the ai is very inaccurate I dont use it anymore",
      stars: 3, date: "23 Oct 2026", app: "Knowunity", store: "App Store", href: "https://apps.apple.com/us/app/id1484296272" } },
];

/** Test-prep apps: a real store review. `href`: the app's page on the store. The App Store has no link to one review, so
 *  the link says where it goes: the app's store page, where the review lives. */
export const PROBLEM_REVIEWS: readonly Review[] = [
  { quote: "Went through over 400 questions on here just to barely see any in the actual test.",
    stars: 1, name: "Sasco876", date: "12 Dec 2024", app: "Life in the UK - 2026", store: "App Store",   // as evidence.md names the app
    href: "https://apps.apple.com/gb/app/id1556292798" },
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

/** A store review: the quote, its stars, who and when, and the app's store page. */
function StoreReview({ r, className }: { r: Review; className?: string }) {
  return (
    <figure className={className ? `rev ${className}` : "rev"}>
      <blockquote><q>{r.quote}</q></blockquote>
      <figcaption className="who">
        <Stars n={r.stars} />
        <span className="src">
          {`${r.name ? `${r.name} · ` : ""}${r.date} · `}
          <SourceLink href={r.href} note=": the app's store page, opens in a new tab">{`${r.app}, ${r.store}`}</SourceLink>
        </span>
      </figcaption>
    </figure>
  );
}

export function OrbitProblem({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f problem">
      <div className="g12">
        <ul className="pr-stats" aria-label="The two tests in numbers">
          {PROBLEM_STATS.map((x) => (
            <li key={x.n}>
              <p className="pr-n">{x.n}</p>
              <p className="pr-l">{x.line}</p>
              <p className="src"><SourceLink href={x.href} note={x.note}>{x.source}</SourceLink></p>
            </li>
          ))}
        </ul>
        <h2 id={id} className="title">{title}</h2>
      </div>
      <div className="pr-row">
        {PROBLEM_APPS.map((a) => (
          <div key={a.id} className="pr-col app">
            <h3 className="label">{a.name}</h3>
            <div className="pr-app">
              <ProblemClip media={ORBIT_PROBLEM_CLIPS[a.id]} cues={ORBIT_PROBLEM_CUES[a.id]} lines={a.lines} />
              <StoreReview r={a.review} className="sm" />
            </div>
            <p className="src"><SourceLink href={a.href} note=": the app's store page, opens in a new tab">{a.source}</SourceLink></p>
          </div>
        ))}
        <div className="pr-col bank">
          <h3 className="label">Test-prep apps</h3>
          <StoreReview r={PROBLEM_REVIEWS[0]} />
        </div>
      </div>
    </section>
  );
}
