import { useId } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { AV1_LEVEL, av1Type } from "@/content/case-studies/orbit-media";

/** Right after the hero, the page's one big picture (Liam, 29 Dec 2026: "focus on one class that isn't being shown in the
 *  rest of the case study ... an eye catcher, a wow moment", and never a list of the tests, which says where the app ends).
 *  The class "Places of interest" asks why the Titanic's museum is in Belfast. The ship glides
 *  out of the phone, across the page and back in, in the app's own pencil: one loop with no cut ("very smooth, the whole motion"). The phone is the app itself, filmed; the ship is drawn
 *  complete here, and goes further than in the class (scripts/capture/orbit-ship). The film opens on the ship outside the
 *  phone, so its first picture says it all where a phone won't autoplay, and with reduced motion. */
export const SHOWN_LINE = ["Why is the Titanic", "museum in Belfast?"] as const;
export const SHOWN_NOTE = "The ship was built there. In Orbit, you watch it leave.";
const BASE = "/case-studies/orbit/shown";
/** One film for the wide page, one for a phone's. Only the one that shows is ever fetched. The wide one (2560 x 1600, 60 a
 *  second) is H.264 alone: every Mac plays that in hardware, and an AV1 of this size would be work for the processor. */
export const SHOWN_FILMS = [
  { id: "wide", src: `${BASE}/titanic-glide.mp4`, poster: `${BASE}/titanic-glide.webp`, webm: {} },
  { id: "tall", src: `${BASE}/titanic-glide-phone.mp4`, poster: `${BASE}/titanic-glide-phone.webp`, webm: { webm: `${BASE}/titanic-glide-phone.webm`, webmType: av1Type(AV1_LEVEL.shownPhone) } },
] as const;
export const SHOWN_ALT = "Orbit's class about the Titanic, on a phone. His drawing of the shipyard in Belfast, with people waving on the quay. The Titanic glides out through the side of the phone and across the page, smoke coming from its funnels, and back in again. The line under the drawing: A famous ship, built here, that sank. Now there is a museum.";

export function OrbitShown() {
  const id = useId();
  return (
    <section aria-labelledby={id} className="f shown">
      <div className="sh-words">
        <h2 id={id} className="sh-line"><span>{SHOWN_LINE[0]}</span> <span>{SHOWN_LINE[1]}</span></h2>
        <p className="sh-note">{SHOWN_NOTE}</p>
      </div>
      {SHOWN_FILMS.map((f) => (
        <div key={f.id} className={`sh-film ${f.id}`}>
          <LazyVideo deferPoster src={f.src} poster={f.poster} label={SHOWN_ALT} {...f.webm} />
        </div>
      ))}
    </section>
  );
}
