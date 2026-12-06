import { useId } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { AV1_LEVEL, ORBIT_LAB, av1Type } from "@/content/case-studies/orbit-media";

/* Board 07 · How it was built (round 3, round 4): the line, the studio story in the board's words, then the proof side by
   side, half and half, the same shape: the AI studio's Live build page, the app running beside the map of flows the team
   built (Liam picked it from four studio shots, 6 Dec 2026), and Orbit's character lab, moving (orbit-clip.mjs lab). The
   lab is a tool, not the app, so it sits in the same plain window as the studio, never in the phone. Under the words, the
   app repo's counts at the snapshot's commit (2cd7e37, 5 Dec 2026; the board's 237 was an earlier count, re-counted at
   build as the board asked). */

export const BUILT_LINE = "I directed. Claude coded.";
export const BUILT_STUDIO =
  "My AI studio did the early research and direction. Building with it needed too much steering and overran its budget, so I directed the rest myself.";
/** The app repo at the snapshot's commit: `git rev-list --count 2cd7e37` and its test files (tests/, *.test.*). */
export const BUILT_REPO = { commits: 218, testFiles: 68, at: "at the 5 Dec build" } as const;
export const BUILT_LABELS = { studio: "My AI studio at work", lab: "Tuned in the lab" } as const;
/** The studio's Live build page for Orbit (its dashboard, 6 Dec 2026), cropped to the page. */
export const BUILT_STUDIO_SHOT = {
  src: "/case-studies/orbit/built/studio-live.webp", width: 1600, height: 1058,
  alt: "The AI studio's Live build page: Orbit running on a phone, beside the map of flows the team built, each marked Built.",
} as const;

export function OrbitBuilt({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f built">
      <div className="bt">
        <div className="bt-text">
          <h2 id={id} className="title">{title}</h2>
          <p className="display">{BUILT_LINE}</p>
          <p className="studio">{BUILT_STUDIO}</p>
          <p className="repo label">
            <span><b>{BUILT_REPO.commits}</b> commits</span>
            <span><b>{BUILT_REPO.testFiles}</b> test files</span>
            <span>{BUILT_REPO.at}</span>
          </p>
        </div>
        <div className="bt-pair">
          <figure className="bt-shot">
            {/* eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like the board's sketches */}
            <img src={BUILT_STUDIO_SHOT.src} alt={BUILT_STUDIO_SHOT.alt} width={BUILT_STUDIO_SHOT.width} height={BUILT_STUDIO_SHOT.height} loading="lazy" decoding="async" />
            <figcaption className="label">{BUILT_LABELS.studio}</figcaption>
          </figure>
          <figure className="bt-shot">
            <LazyVideo deferPoster src={ORBIT_LAB.src} poster={ORBIT_LAB.poster!} label={ORBIT_LAB.alt}
              webm={ORBIT_LAB.src.replace(/\.mp4$/, ".webm")} webmType={av1Type(AV1_LEVEL.loops)} />
            <figcaption className="label">{BUILT_LABELS.lab}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
