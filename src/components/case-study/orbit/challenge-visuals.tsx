import { AV1_LEVEL } from "@/content/case-studies/orbit-media";
import { JOURNEY_SCREEN, ORBIT_CLAIM, ORBIT_CLASS_FILM, ORBIT_CLASS_PICTURES, ORBIT_PATH, ORBIT_ROWS } from "@/content/case-studies/orbit-journey";
import { AppScreen } from "./app-screen";
import { PhoneMock } from "./phone-mock";
import { SourceLink } from "./problem";

/** Each challenge's own visual (Liam, 22 Dec 2026: "some visual to balance the text"), the final app only.
 *  01: the class as it runs, one picture and one line a screen, with the longer explanation in Notes at the end.
 *  02: the path, on one large phone. 03: a claim corrected by its source, and one set of rows on both grounds. */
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
    <div className="cv-class" role="group" aria-label="Five screens of the UK history class" tabIndex={0}>
      <Picture src={a.src} alt={a.alt} />
      <Picture src={b.src} alt={b.alt} />
      <AppScreen m={ORBIT_CLASS_FILM.media} fit="full" level={AV1_LEVEL.journey} still={<Still src={ORBIT_CLASS_FILM.still} />} />
      <Picture src={c.src} alt={c.alt} />
      <Picture src={notes.src} alt={notes.alt} />
    </div>
  );
}

function PathPhone() {
  return (
    <div className="cv-path">
      <AppScreen m={ORBIT_PATH.media} fit="full" level={AV1_LEVEL.journey} still={<Still src={ORBIT_PATH.still} />} />
    </div>
  );
}

function Checked() {
  const c = ORBIT_CLAIM;
  return (
    <div className="cv-check">
      <div className="cv-claim">
        <p className="k">What the AI said</p>
        <p className="cv-was">{c.first}</p>
        <p className="k">What the source says</p>
        <p className="cv-now">{c.now}</p>
        <p className="src"><SourceLink href={c.href} note=": opens in a new tab">{c.source}</SourceLink>{` · ${c.checked}`}</p>
      </div>
      {ORBIT_ROWS.map((r) => (
        // eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like the board's pictures
        <img key={r.id} className="cv-rows" src={r.src} alt={r.alt} width={960} height={800} loading="lazy" decoding="async" />
      ))}
    </div>
  );
}

export function OrbitChallengeVisual({ index }: { index: number }) {
  return index === 0 ? <ClassRow /> : index === 1 ? <PathPhone /> : <Checked />;
}
