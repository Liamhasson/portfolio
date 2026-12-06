"use client";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { ORBIT_CHALLENGE_MEDIA } from "@/content/case-studies/orbit-media";

/** Board frame 08: each challenge's fix, moving: its final screen as recorded from the app (orbit-clip.mjs challenge-n),
 *  whole, on the panel. Reduced motion: its poster. */
export function OrbitChallengeExtras({ index }: { index: number }) {
  const m = ORBIT_CHALLENGE_MEDIA[index];
  if (!m) return null;
  return (
    <div className="ch-shot">
      <div className="screen">
        <LazyVideo deferPoster src={m.src} poster={m.poster!} label={m.alt} />
      </div>
    </div>
  );
}
