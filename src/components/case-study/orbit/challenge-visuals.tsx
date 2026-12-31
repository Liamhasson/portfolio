import { AV1_LEVEL } from "@/content/case-studies/orbit-media";
import { JOURNEY_SCREEN, ORBIT_ANSWERS, ORBIT_CLASS_FILM, ORBIT_CLASS_PICTURES, ORBIT_HELP } from "@/content/case-studies/orbit-journey";
import { InUse } from "../in-use";
import { AppScreen } from "./app-screen";
import { PhoneMock } from "./phone-mock";

/** Each challenge's own visual (Liam, 22 Dec 2026: "some visual to balance the text"), the final app only.
 *  01: the class as it runs, one picture and one line a screen, with the longer explanation in Notes at the end.
 *  02: the formula, and an answer's three states. 03: the path, on the way somewhere. */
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
    <div className="ev cv-class" role="group" aria-label="Five screens, from classes for all three tests" tabIndex={0}>
      <Picture src={a.src} alt={a.alt} />
      <Picture src={b.src} alt={b.alt} />
      <AppScreen m={ORBIT_CLASS_FILM.media} fit="full" level={AV1_LEVEL.journey} still={<Still src={ORBIT_CLASS_FILM.still} />} />
      <Picture src={c.src} alt={c.alt} />
      <Picture src={notes.src} alt={notes.alt} />
    </div>
  );
}

function Help() {
  return (
    <div className="ev cv-one cv-help">
      <figure>
        <AppScreen m={ORBIT_HELP.media} fit="full" level={AV1_LEVEL.journey} still={<Still src={ORBIT_HELP.still} />} />
        <figcaption>The formula has no numbers.</figcaption>
      </figure>
      <figure>
        <ul role="list" aria-label="An answer’s three states">
          {ORBIT_ANSWERS.map((a) => (
            <li key={a.k}>
              <p className="label">{a.k}</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like the board's pictures */}
              <img src={a.src} alt={a.alt} width={960} height={a.k.startsWith("Wrong") ? 263 : 158} loading="lazy" decoding="async" />
            </li>
          ))}
        </ul>
        <figcaption>The hint opens inside the answer they picked.</figcaption>
      </figure>
    </div>
  );
}

const Path = () => (
  <InUse className="ev" src="/case-studies/orbit/shown/in-use-bus-2.jpg" shape="4 / 3" at={55} atPhone={53} wide="60vw"
    alt="A woman on a rainy bus with Orbit’s Today screen on her phone: one step to do now, Finish the thought, 2 minutes" />
);

export function OrbitChallengeVisual({ index }: { index: number }) {
  return index === 0 ? <ClassRow /> : index === 1 ? <Help /> : <Path />;
}
