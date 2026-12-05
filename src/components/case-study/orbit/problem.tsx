import { useId } from "react";
import { ORBIT_PROBLEM_CLIPS, ORBIT_PROBLEM_CUES } from "@/content/case-studies/orbit-media";
import { ProblemClip } from "./problem-clip";

/* Problem, merged (docs/superpowers/specs/2026-12-06-orbit-round-3-design.md §3): the problem in one line (Liam, 5 Dec),
   then three kinds of study app side by side. Duolingo and Knowunity are one lesson and one class each, recorded by
   Liam on 5 Dec 2026, re-cut to slow down on three moments each; every line says only what its moment shows (checked
   frame by frame on 6 Dec). Test-prep apps are a real store review, from the researcher's evidence.md
   (products/orbit/work/researcher/), word for word, with its stars, name and date as recorded. Each source is a link. */

export const PROBLEM_LINE = "Most study apps are designed to keep you coming back.";

type App = { id: keyof typeof ORBIT_PROBLEM_CLIPS; name: string; lines: readonly [string, string, string]; source: string; href: string };

/** `href`: the app's page on the App Store (a screen recording has no link of its own). */
export const PROBLEM_APPS: readonly App[] = [
  { id: "duolingo", name: "Duolingo",
    lines: ["85 seconds of matching word pairs.", "17 seconds selling Super.", "A streak goal that pays in gems."],
    source: "Duolingo · one lesson, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id570060128" },
  { id: "knowunity", name: "Knowunity",
    lines: ["One free board every 5 days.", "It draws and asks nothing.", "Asking for a quiz hits the paywall."],
    source: "Knowunity · one class, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id1484296272" },
];

/** `href`: the app's page on the store. The App Store has no link to one review, so the link says where it goes: the
 *  app's store page, where the review lives. */
type Review = { quote: string; stars: 1 | 2 | 3 | 4 | 5; name: string; date: string; app: string; store: string; href: string };

/** Real store reviews: their own words, case and punctuation, untouched. */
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

export function OrbitProblem({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  const r = PROBLEM_REVIEWS[0];
  return (
    <section aria-labelledby={id} data-block={kind} className="f problem">
      <div className="g12">
        <h2 id={id} className="title">{title}</h2>
        <p className="display">{PROBLEM_LINE}</p>
      </div>
      <div className="pr-row">
        {PROBLEM_APPS.map((a) => (
          <div key={a.id} className="pr-col app">
            <h3 className="label">{a.name}</h3>
            <ProblemClip media={ORBIT_PROBLEM_CLIPS[a.id]} cues={ORBIT_PROBLEM_CUES[a.id]} lines={a.lines} />
            <p className="src"><SourceLink href={a.href} note=": the app's store page, opens in a new tab">{a.source}</SourceLink></p>
          </div>
        ))}
        <div className="pr-col bank">
          <h3 className="label">Test-prep apps</h3>
          <figure className="rev">
            <blockquote><q>{r.quote}</q></blockquote>
            <figcaption className="who">
              <Stars n={r.stars} />
              <span className="src">
                {`${r.name} · ${r.date} · `}
                <SourceLink href={r.href} note=": the app's store page, opens in a new tab">{`${r.app}, ${r.store}`}</SourceLink>
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
