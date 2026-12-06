"use client";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { ORBIT_CHALLENGE_BEFORE, ORBIT_CHALLENGE_MEDIA } from "@/content/case-studies/orbit-media";
import { PhoneMock } from "./phone-mock";

/** Board frame 08, round 4: each challenge as a before and an after, side by side, each the app's screen whole in the
 *  page's one phone mockup with its one line under it (the lines come from the study, through ChallengeList). Before:
 *  the build before the usability round's fixes; after: the fix as it is now. Reduced motion: their posters. */
export function OrbitChallengeExtras({ index, pair }: { index: number; pair?: { before: string; after: string } }) {
  const after = ORBIT_CHALLENGE_MEDIA[index], before = ORBIT_CHALLENGE_BEFORE[index];
  if (!after || !before) return null;
  const side = (m: typeof after, tag: string, line?: string) => (
    <figure className={`ch-side ${tag.toLowerCase()}`}>
      <PhoneMock screen={{ width: m.width, height: m.height }}>
        <LazyVideo deferPoster src={m.src} poster={m.poster!} label={m.alt} />
      </PhoneMock>
      <figcaption>
        <span className="tag">{tag}</span>
        {line && <p>{line}</p>}
      </figcaption>
    </figure>
  );
  return (
    <div className="ch-shot">
      {side(before, "Before", pair?.before)}
      {side(after, "After", pair?.after)}
    </div>
  );
}
