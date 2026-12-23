import { useId } from "react";
import { AV1_LEVEL } from "@/content/case-studies/orbit-media";
import { JOURNEY_SCREEN } from "@/content/case-studies/orbit-journey";
import type { Media } from "@/lib/case-studies/types";
import { AppScreen } from "./app-screen";

/** The app itself, right after the hero (Liam, 23 Dec 2026: no finished screen showed before Solution, and "one video is
 *  stronger than 3 still screens"). One phone plays the SAT maths class: the learner turns the line until each mile adds
 *  $2, Orbit draws why, then asks a question written like the test's. Filmed from the live app (bee070b), opened from Today the
 *  way a learner opens it, at 60 pictures a second. The film starts with the graph drawn, so its first picture says
 *  something where a phone won't autoplay. */
export const SHOWN_LINE = ["Starts with a taxi fare.", "Ends with a test question."] as const;
export const SHOWN_NOTE = "An SAT maths class. Orbit draws it. The learner turns the line, then answers.";
const BASE = "/case-studies/orbit/shown";
export const SHOWN_FILM: Media = {
  src: `${BASE}/slope.mp4`, poster: `${BASE}/slope-first.webp`, ...JOURNEY_SCREEN,
  alt: "A taxi's fare on a graph. A finger turns the line until each mile adds $2, Orbit draws the steps and says the slope is 2, then asks for the slope through two points. The right answer, 3, turns green.",
};

export function OrbitShown() {
  const id = useId();
  return (
    <section aria-labelledby={id} className="f shown">
      <div className="sh-words">
        <h2 id={id} className="sh-line"><span>{SHOWN_LINE[0]}</span> <span>{SHOWN_LINE[1]}</span></h2>
        <p className="sh-note">{SHOWN_NOTE}</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy; shown only with reduced motion */}
      <AppScreen m={SHOWN_FILM} fit="full" level={AV1_LEVEL.journey} still={<img className="jr-still" src={`${BASE}/slope.webp`} alt="" width={JOURNEY_SCREEN.width} height={JOURNEY_SCREEN.height} loading="lazy" decoding="async" />} />
    </section>
  );
}
