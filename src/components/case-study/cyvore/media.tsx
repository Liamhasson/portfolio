import type { Media } from "@/lib/case-studies/types";
import { LazyVideo } from "../lazy-video";

/** The frame in the shape of what it holds: never cropped, on any screen. */
const shape = (m: Media) => ({ aspectRatio: `${m.width} / ${m.height}` });

/** A clip in its rounded frame. The poster and the clip wait until it comes near, so the first view loads only the hero. */
export function Film({ film, className = "" }: { film: Media & { poster: string }; className?: string }) {
  return (
    <div className={`v ${className}`.trim()} style={shape(film)}>
      <LazyVideo src={film.src} poster={film.poster} label={film.alt} deferPoster ahead="50%" />
    </div>
  );
}
