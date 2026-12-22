import { useId } from "react";
import { ORBIT_PROBLEM_CLIPS, ORBIT_PROBLEM_CUES } from "@/content/case-studies/orbit-media";
import { ProblemClip } from "./problem-clip";

/* Competitor analysis (Liam, 8 Dec 2026: the problem statement moved to a screen of its own, statement.tsx, and this
   section became Competitor analysis). Reframed 11 Dec 2026 (Liam: Duolingo and Knowunity don't teach for these tests,
   so compare Orbit with the apps people actually use for them): one number for each test the page shows first, then the
   Competitor analysis title and three columns. The official practice app (the one GOV.UK points to) is its own App Store
   image (Liam won't buy the app, so no recording) beside its latest 50 reviews as a dot grid, with one of them quoted. Question-bank apps are the biggest one's rating and a real review.
   Knowunity, which sells SAT mocks, is Liam's recording of one class (5 Dec 2026), its three problems beside it and a
   real store review under them. The research behind every number and quote is
   products/orbit/work/researcher/competitors-reframe-2026-12-11.md; reviews are word for word. Each source is a link. */

/** The problem statement in the template's five parts: who and their goal, the obstacle, its root cause, the harm, and
 *  how it is measured. `key`: the part's few words that carry it, lit in ink. Liam's approved draft of 6 Dec 2026; the
 *  obstacle and its root cause reworded on 11 Dec 2026 to what the store reviews show (a bank that doesn't match the test). */
export const PROBLEM_STATEMENT = [
  { lead: "", key: "People with a test date", rest: ", like the Life in the UK test or the SAT, are trying to learn the material before that day, " },
  { lead: "but their study apps ", key: "drill a bank of practice questions", rest: ", " },
  { lead: "because a bank ", key: "only covers part of what the test can ask", rest: ". " },
  { lead: "This leads to learners who know the answers by heart but ", key: "meet questions they've never seen on test day", rest: ", " },
  { lead: "which we can measure by ", key: "how many pass on their first try", rest: "." },
] as const;
export const PROBLEM_TEXT = PROBLEM_STATEMENT.map((p) => p.lead + p.key + p.rest).join("");

/** One number for each test (Liam, 11 Dec 2026: "we need to have at least 1 of each", so Orbit reads as made for many
 *  tests), each from its own publisher. Life in the UK: the Home Office's table LUK_01, its last four quarters (Oct 2025
 *  to Sep 2026): 440,350 tests taken, 334,643 passed, so 105,707 failed (24%; it counts tests, so a resit counts again).
 *  The SAT has no pass mark: the College Board, 30 Sep 2025: 39% of the class of 2025's takers met both college-readiness
 *  benchmarks, so 61% missed at least one. */
export const PROBLEM_STATS = [
  { n: "1 in 4", line: "Life in the UK tests are failed.", source: "Home Office · Oct 2025 to Sep 2026",
    href: "https://assets.publishing.service.gov.uk/media/6b0581e965ba947e5dc0504a/visas-status-and-immigration-data-jul-to-sep-2026.ods",
    note: ": its table LUK_01, a spreadsheet, opens in a new tab" },
  { n: "6 in 10", line: "SAT takers miss a college-ready score.", source: "College Board · class of 2025",
    href: "https://newsroom.collegeboard.org/sat-participation-class-2025-surpasses-2-million-test-takers-first-time-2020",
    note: ": its release of 30 Sep 2025, opens in a new tab" },
] as const;

/** Real store reviews: their own words, case and punctuation, untouched (evidence.md and competitors-reframe; "..." are
 *  the researcher's cuts). */
type Review = { quote: string; stars: 1 | 2 | 3 | 4 | 5; name?: string; date: string; app: string; store: string; href: string };
type Link = { text: string; href: string; note: string };

const OFFICIAL_STORE = "https://apps.apple.com/gb/app/id632064672";
const GOV_UK = "https://www.gov.uk/life-in-the-uk-test";

/** The official app: its latest 50 App Store reviews (GB, 14 Aug to 9 Dec 2026), read one by one on 11 Dec 2026. 20 say
 *  the real test didn't match the app: different, missing or much harder questions. `shot`: the app's own App Store image
 *  "+400 practice questions" (the 7th of its listing's 8, 1242 x 2208, saved 720 wide), whole and uncropped; the review
 *  beside it answers it. */
export const PROBLEM_OFFICIAL = {
  name: "The official app",
  why: "The one GOV.UK points to.",
  reviews: 50,
  mismatch: 20,
  line: "of its latest 50 reviews say the real test didn't match.",
  shot: { src: "/case-studies/orbit/problem/official-store.webp", width: 720, height: 1280,
    alt: "The official app's own App Store image: +400 practice questions, over a phone showing a Life in the UK question." },
  review: { quote: "5 out of the +400 multiple choice questions are in the real test.",
    stars: 1, name: "MsolHK", date: "8 Sep 2026", app: "Official Life in the UK Test", store: "App Store", href: OFFICIAL_STORE } as Review,
  sources: [
    { text: "GOV.UK", href: GOV_UK, note: ": the Life in the UK Test page, opens in a new tab" },
    { text: "50 App Store reviews, read 11 Dec 2026", href: OFFICIAL_STORE, note: ": the app's store page, opens in a new tab" },
  ] as readonly Link[],
} as const;

/** Question-bank apps: the biggest one's rating (Life in the UK - 2026, GB: 4.79 from 20,823 ratings, 11 Dec 2026) and a
 *  real review of it. */
export const PROBLEM_BANK = {
  name: "Question-bank apps",
  why: "The biggest is rated 4.8 by 20,000 people.",
  review: { quote: "Went through over 400 questions on here just to barely see any in the actual test.",
    stars: 1, name: "Sasco876", date: "12 Dec 2024", app: "Life in the UK - 2026", store: "App Store",   // as evidence.md names the app
    href: "https://apps.apple.com/gb/app/id1556292798" } as Review,
} as const;

type App = { id: keyof typeof ORBIT_PROBLEM_CLIPS; name: string; why: string; lines: readonly [string, string, string]; source: string; href: string; review: Review };

/** `href`: the app's page on the App Store (a screen recording has no link of its own). Knowunity's US listing names
 *  "SAT and ACT prep" and SAT-format mocks (competitors-2026-11-26.md). */
export const PROBLEM_APPS: readonly App[] = [
  { id: "knowunity", name: "Knowunity", why: "An AI study app with SAT mocks.",
    lines: ["One free board every 5 days.", "It draws and asks nothing.", "Asking for a quiz hits the paywall."],
    source: "Knowunity · one class, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id1484296272",
    // evidence.md records no name for this one
    review: { quote: "now everything is behind a paywall and the ai is very inaccurate I dont use it anymore",
      stars: 3, date: "23 Oct 2026", app: "Knowunity", store: "App Store", href: "https://apps.apple.com/us/app/id1484296272" } },
];

/** A source, opening in a new tab; the words after the visible ones are for screen readers only (.vh). */
export function SourceLink({ href, children, note }: { href: string; children: string; note: string }) {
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
export function StoreReview({ r, className }: { r: Review; className?: string }) {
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

/** `total` reviews as dots, ten to a row; the first `lit` of them in Orbit's colour. One picture, read out as its count. */
export function ReviewDots({ total, lit }: { total: number; lit: number }) {
  return (
    <div className="pr-dots" role="img" aria-label={`${lit} of ${total} reviews`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < lit ? "on" : undefined} />)}
    </div>
  );
}

export function OrbitProblem({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  const o = PROBLEM_OFFICIAL, b = PROBLEM_BANK;
  return (
    <section aria-labelledby={id} data-block={kind} className="f problem">
      <div className="g12">
        <ul className="pr-stats" aria-label="The Life in the UK test in numbers">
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
        <div className="pr-col official">
          <h3 className="label">{o.name}</h3>
          <p className="pr-why">{o.why}</p>
          <div className="pr-app">
            <img className="pr-shot" src={o.shot.src} alt={o.shot.alt} width={o.shot.width} height={o.shot.height} loading="lazy" decoding="async" />
            <div className="pr-tally">
              <ReviewDots total={o.reviews} lit={o.mismatch} />
              <p className="pr-dl"><b>{o.mismatch}</b> {o.line}</p>
            </div>
            <StoreReview r={o.review} className="sm" />
          </div>
          <p className="src">
            {o.sources.map((l, i) => (
              <span key={l.href}>{i > 0 ? " · " : ""}<SourceLink href={l.href} note={l.note}>{l.text}</SourceLink></span>
            ))}
          </p>
        </div>
        <div className="pr-col bank">
          <h3 className="label">{b.name}</h3>
          <p className="pr-why">{b.why}</p>
          <StoreReview r={b.review} />
        </div>
        {PROBLEM_APPS.map((a) => (
          <div key={a.id} className="pr-col app">
            <h3 className="label">{a.name}</h3>
            <p className="pr-why">{a.why}</p>
            <div className="pr-app">
              <ProblemClip media={ORBIT_PROBLEM_CLIPS[a.id]} cues={ORBIT_PROBLEM_CUES[a.id]} lines={a.lines} />
              <StoreReview r={a.review} className="sm" />
            </div>
            <p className="src"><SourceLink href={a.href} note=": the app's store page, opens in a new tab">{a.source}</SourceLink></p>
          </div>
        ))}
      </div>
    </section>
  );
}
