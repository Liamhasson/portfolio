"use client";
import { LazyVideo } from "@/components/case-study/lazy-video";
import type { Media } from "@/lib/case-studies/types";
import { AV1_LEVEL, av1Type } from "@/content/case-studies/orbit-media";

/** One of the app's recorded screens, flat and whole (780 x 1688, never cropped), rounded like Problem's screens, playing
 *  its loop while on screen (its poster under reduced motion). `webm`: it has an AV1 twin at the loops' level. `label`: a
 *  small caption under it (a label, not Liam's words). */
export function AppScreen({ m, label, webm = true }: { m: Media; label?: string; webm?: boolean }) {
  return (
    <figure className="scr">
      <div className="screen">
        <LazyVideo deferPoster src={m.src} poster={m.poster!} label={m.alt}
          {...(webm ? { webm: m.src.replace(/\.mp4$/, ".webm"), webmType: av1Type(AV1_LEVEL.loops) } : {})} />
      </div>
      {label && <figcaption className="label">{label}</figcaption>}
    </figure>
  );
}
