import { useId } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { AV1_LEVEL, av1Type } from "@/content/case-studies/orbit-media";
import { PhoneMock } from "./phone-mock";
import { PROBLEM_BANK, PROBLEM_OFFICIAL, PROBLEM_STATS, ReviewDots, SourceLink, StoreReview } from "./problem";
import { STATUS_ROW } from "./problem-clip";

/** Problem (Liam, 22 Dec 2026, second round: "bring back the visuals of the competitor analysis"): what goes wrong, in one
 *  sentence, then the apps people use today. The numbers, the reviews and their sources are problem.tsx's.
 *  Knowunity, last, is what Orbit is closest to: only its class drawing itself (no review, nothing about its prices), and
 *  the one thing Orbit adds. The recording is Liam's own (5 Dec 2026), 6.0 to 14.0 s of knowunity.mp4, held at its end. */
export const WHY_LINE = ["People learn the answers,", " then the test changes the question."] as const;
export const WHY_BODY = "Many study apps drill a bank of questions. On test day the phrasing changes, and learners who memorized the answers get stuck. 1 in 4 Life in the UK tests are failed.";
export const WHY_KNOWUNITY = {
  name: "Knowunity", why: "It draws the lesson, like Orbit.",
  line: "In the class I recorded, it didn’t ask anything back.",
  source: "One class, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id1484296272",
  media: { src: "/case-studies/orbit/problem/knowunity-draws.mp4", poster: "/case-studies/orbit/problem/knowunity-draws.jpg", alt: "Knowunity’s whiteboard drawing England’s history: a title, a timeline, then a chart and a table.", width: 780, height: 1688 },
  /** how fast the recording runs here */
  speed: 12,
} as const;

export function OrbitWhy({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  const fails = PROBLEM_STATS[0], o = PROBLEM_OFFICIAL, b = PROBLEM_BANK, k = WHY_KNOWUNITY;
  return (
    <section aria-labelledby={id} data-block={kind} className="f problem why">
      <div className="g12 open">
        <h2 id={id} className="title">{title}</h2>
        <h3 className="big"><b>{WHY_LINE[0]}</b>{WHY_LINE[1]}</h3>
        <div className="q">
          <p>{WHY_BODY}</p>
          <p className="src"><SourceLink href={fails.href} note={fails.note}>{fails.source}</SourceLink></p>
        </div>
      </div>
      <ul role="list" className="wy-apps">
        <li className="wy-app official">
          <h3>{o.name}</h3>
          <p className="wy-w">{o.why}</p>
          <div className="wy-in">
            {/* eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like the board's pictures */}
            <img className="wy-shot" src={o.shot.src} alt={o.shot.alt} width={o.shot.width} height={o.shot.height} loading="lazy" decoding="async" />
            <div className="wy-tally">
              <ReviewDots total={o.reviews} lit={o.mismatch} />
              <p className="pr-dl"><b>{o.mismatch}</b> {o.line}</p>
              <p className="src"><SourceLink href={o.sources[1].href} note={o.sources[1].note}>{o.sources[1].text}</SourceLink></p>
            </div>
          </div>
        </li>
        <li className="wy-app bank">
          <h3>{b.name}</h3>
          <p className="wy-w">{b.why}</p>
          <StoreReview r={b.review} />
        </li>
        <li className="wy-app known">
          <h3>{k.name}</h3>
          <p className="wy-w">{k.why}</p>
          <div className="wy-in">
            <PhoneMock fit="full" screen={{ width: k.media.width, height: k.media.height }} statusRow={STATUS_ROW}>
              <LazyVideo deferPoster src={k.media.src} webm={k.media.src.replace(/\.mp4$/, ".webm")} webmType={av1Type(AV1_LEVEL.loops)} poster={k.media.poster} label={k.media.alt} />
            </PhoneMock>
            <div className="wy-tally">
              <p className="pr-dl">{k.line}</p>
              <p className="src"><SourceLink href={k.href} note=": the app’s store page, opens in a new tab">{`${k.source}, shown ${k.speed}× faster`}</SourceLink></p>
            </div>
          </div>
        </li>
      </ul>
    </section>
  );
}
