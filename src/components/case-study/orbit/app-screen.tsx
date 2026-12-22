"use client";
import type { ReactNode } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import type { Media } from "@/lib/case-studies/types";
import { AV1_LEVEL, av1Type } from "@/content/case-studies/orbit-media";
import { PhoneMock, type PhoneFit } from "./phone-mock";

/** One of the app's recorded screens, whole (780 x 1688, never cropped), in the page's one phone mockup, playing its loop
 *  while on screen (its poster under reduced motion). `webm`: it has an AV1 twin at the loops' level. `label`: a
 *  small caption under it (a label, not Liam's words). `fit="full"`: a film of the whole glass, status bar and all, with
 *  its own AV1 `level`. */
export function AppScreen({ m, label, webm = true, fit = "safe", level = AV1_LEVEL.loops, still }: { m: Media; label?: string; webm?: boolean; fit?: PhoneFit; level?: number; still?: ReactNode }) {
  return (
    <figure className="scr">
      <PhoneMock fit={fit} screen={{ width: m.width, height: m.height }}>
        <LazyVideo deferPoster src={m.src} poster={m.poster!} label={m.alt}
          {...(webm ? { webm: m.src.replace(/\.mp4$/, ".webm"), webmType: av1Type(level) } : {})} />
      {still}</PhoneMock>
      {label && <figcaption className="label">{label}</figcaption>}
    </figure>
  );
}
