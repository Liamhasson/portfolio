import { LazyVideo } from "@/components/case-study/lazy-video";
import { AV1_LEVEL, av1Type } from "@/content/case-studies/orbit-media";
import { JOURNEY_SCREEN, ORBIT_CLASS_FILM, ORBIT_CLASS_PICTURES, ORBIT_GLIDE, ORBIT_HELP, ORBIT_KEPT, ORBIT_PATH, ORBIT_ROWS } from "@/content/case-studies/orbit-journey";
import { AppScreen } from "./app-screen";
import { PhoneMock } from "./phone-mock";

/** Each challenge's own visual (Liam, 22 Dec 2026: "some visual to balance the text"), the final app only.
 *  01: the class as it runs, one picture and one line a screen, with the longer explanation in Notes at the end.
 *  02: the formula and the calculator. 03: the path. Each on one large phone. 04: one row on two screens, and Orbit moving by
 *  his lab's rules. */
const Picture = ({ src, alt }: { src: string; alt: string }) => (
  <PhoneMock fit="full" screen={JOURNEY_SCREEN}>
    {/* eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like the board's pictures */}
    <img src={src} alt={alt} width={603} height={1311} loading="lazy" decoding="async" />
  </PhoneMock>
);

const Still = ({ src }: { src: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy
  <img className="jr-still" src={src} alt="" width={JOURNEY_SCREEN.width} height={JOURNEY_SCREEN.height} loading="lazy" decoding="async" />
);

function ClassRow() {
  const [a, b, c, notes] = ORBIT_CLASS_PICTURES;
  return (
    // on a phone the row is swiped, so it takes the keyboard too
    <div className="cv-class" role="group" aria-label="Five screens, from classes for all three tests" tabIndex={0}>
      <Picture src={a.src} alt={a.alt} />
      <Picture src={b.src} alt={b.alt} />
      <AppScreen m={ORBIT_CLASS_FILM.media} fit="full" level={AV1_LEVEL.journey} still={<Still src={ORBIT_CLASS_FILM.still} />} />
      <Picture src={c.src} alt={c.alt} />
      <Picture src={notes.src} alt={notes.alt} />
    </div>
  );
}

function OnePhone({ of, className }: { of: typeof ORBIT_HELP | typeof ORBIT_PATH; className: string }) {
  return (
    <div className={`cv-one ${className}`}>
      <AppScreen m={of.media} fit="full" level={AV1_LEVEL.journey} still={<Still src={of.still} />} />
    </div>
  );
}

function Kept() {
  return (
    <div className="cv-kept">
      <figure className="cv-lists">
        <div>
          {ORBIT_ROWS.map((r) => (
            // eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like the board's pictures
            <img key={r.id} src={r.src} alt={r.alt} width={960} height={1056} loading="lazy" decoding="async" />
          ))}
        </div>
        <figcaption>{ORBIT_KEPT.rows}</figcaption>
      </figure>
      <figure className="cv-glide">
        <LazyVideo deferPoster src={ORBIT_GLIDE.src} poster={ORBIT_GLIDE.poster} label={ORBIT_GLIDE.alt} webm={ORBIT_GLIDE.src.replace(".mp4", ".webm")} webmType={av1Type(AV1_LEVEL.loops)} />
        <figcaption>{ORBIT_KEPT.glide}</figcaption>
      </figure>
    </div>
  );
}

export function OrbitChallengeVisual({ index }: { index: number }) {
  return index === 0 ? <ClassRow /> : index === 1 ? <OnePhone of={ORBIT_HELP} className="cv-help" /> : index === 2 ? <OnePhone of={ORBIT_PATH} className="cv-path" /> : <Kept />;
}
