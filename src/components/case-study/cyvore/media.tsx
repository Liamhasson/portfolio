import Image from "next/image";
import type { Media } from "@/lib/case-studies/types";
import { LazyVideo } from "../lazy-video";

/** The frame in the shape of what it holds: never cropped, on any screen. */
const shape = (m: Media) => ({ aspectRatio: `${m.width} / ${m.height}` });

/** A clip in its rounded frame. The poster waits until the clip comes near, except the hero's. */
export function Film({ film, className = "", first = false }: { film: Media & { poster: string }; className?: string; first?: boolean }) {
  return (
    <div className={`v ${className}`.trim()} style={shape(film)}>
      <LazyVideo src={film.src} poster={film.poster} label={film.alt} deferPoster={!first} ahead="80%" />
    </div>
  );
}

/** A picture in the same frame. `wide`: how much of the page's width it fills on desktop, in vw. */
export function Still({ still, wide, className = "" }: { still: Media; wide: number; className?: string }) {
  return (
    <div className={`v ${className}`.trim()} style={shape(still)}>
      <Image src={still.src} alt={still.alt} width={still.width} height={still.height} sizes={`(min-width: 1100px) ${wide}vw, 100vw`} />
    </div>
  );
}
