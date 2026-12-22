import { useId } from "react";
import { ORBIT_ANSWERS, ORBIT_DRAWN, ORBIT_SIZES } from "@/content/case-studies/orbit-journey";

/** Mobile details (Liam, 22 Dec 2026: the one doubt about their work was mobile UI). Small things that make it a phone app:
 *  the same question on three phones, an answer's states, and what the phone does in the hand. The sizes were measured in
 *  the app; the buzzes are its own (js/haptics.js: 10 ms once, and 12 ms twice, 70 ms apart). */
export const MOBILE_LINE = "Designed for one thumb, on a small screen.";
export const MOBILE_WORDS = {
  sizes: { t: "The drawing gives way. The answers don't.", b: "On a small phone the sketch shrinks, and every answer stays 48 px tall. They sit low, where the thumb already is." },
  states: { t: "Every answer says what happened.", b: "Red has a cross and green has a tick, so nothing depends on colour. The hint opens inside the answer they picked." },
  buzz: { t: "They feel it before they read it.", b: "One tick for right, two for wrong." },
  still: { t: "It works without the motion.", b: "With Reduce Motion on, the pictures are already drawn and Orbit slows right down." },
} as const;

const Img = ({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like the board's pictures
  <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
);

function Buzz({ label, pulses }: { label: string; pulses: readonly number[] }) {
  return (
    <div className="mb-buzz">
      <svg viewBox="0 0 240 56" aria-hidden="true" focusable="false">
        {Array.from({ length: 30 }, (_, i) => {
          const hit = pulses.includes(i);
          return <rect key={i} x={i * 8 + 2} y={hit ? 4 : 25} width="4" height={hit ? 48 : 6} rx="2" className={hit ? "on" : undefined} />;
        })}
      </svg>
      <p>{label}</p>
    </div>
  );
}

export function OrbitMobile({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  const W = MOBILE_WORDS;
  return (
    <section aria-labelledby={id} data-block={kind} className="f mobile">
      <div className="g12">
        <h2 id={id} className="title">{title}</h2>
        <p className="display">{MOBILE_LINE}</p>
      </div>
      <div className="mb">
        <div className="mb-c mb-sizes">
          <ul role="list" aria-label="The same question on three phones">
            {ORBIT_SIZES.map((s) => (
              <li key={s.w} style={{ width: `${(s.w / 402) * 100}%`, flexGrow: s.w }}>
                <Img src={s.src} width={s.width} height={s.height} alt={`Orbit's first question on a phone ${s.w} px wide, with all five answers on the screen.`} />
                <p className="label">{`${s.w} × ${s.h}`}</p>
              </li>
            ))}
          </ul>
          <h3>{W.sizes.t}</h3>
          <p className="mb-b">{W.sizes.b}</p>
        </div>
        <div className="mb-c mb-states">
          <ul role="list" aria-label="An answer's three states">
            {ORBIT_ANSWERS.map((a) => (
              <li key={a.k}>
                <p className="label">{a.k}</p>
                <Img src={a.src} alt={a.alt} width={960} height={a.k.startsWith("Wrong") ? 263 : 158} />
              </li>
            ))}
          </ul>
          <h3>{W.states.t}</h3>
          <p className="mb-b">{W.states.b}</p>
        </div>
        <div className="mb-c mb-feel">
          <Buzz label="Right" pulses={[14]} />
          <Buzz label="Wrong" pulses={[12, 18]} />
          <h3>{W.buzz.t}</h3>
          <p className="mb-b">{W.buzz.b}</p>
        </div>
        <div className="mb-c mb-still">
          <Img {...ORBIT_DRAWN} />
          <div>
            <h3>{W.still.t}</h3>
            <p className="mb-b">{W.still.b}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
