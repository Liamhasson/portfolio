import { useId, type CSSProperties } from "react";
import { ORBIT_ANSWERS, ORBIT_BLOCKS, ORBIT_SIZES, ORBIT_TOKENS } from "@/content/case-studies/orbit-journey";
import { LiveOrbit } from "./character";

/** Design system (Liam, 22 Dec 2026: "we did work with a design system, just in code ... even show it"; second round: one
 *  section, with what was Mobile details). The app's own tokens, its components photographed from its own system page on
 *  both grounds, an answer's states, one screen on three phones, and Orbit's moods, live. The sizes were measured in the app. */
export const SYSTEM_LINE = "Every screen is built from one system, in code.";
export const SYSTEM_STORY = "Colours, type and components are set once. Change one, and every screen follows.";
export const SYSTEM_WORDS = {
  states: { t: "Every answer says what happened.", b: "Red has a cross and green has a tick, so nothing depends on colour. The hint opens inside the answer they picked." },
  sizes: { t: "The drawing gives way. The answers don't.", b: "On a small phone the sketch shrinks, and every answer stays 48 px tall. They sit low, where the thumb already is." },
} as const;
export const SYSTEM_ORBIT = "Orbit is part of it too. His mood shows how it's going before they read a word.";

const Img = ({ src, alt, width, height, className }: { src: string; alt: string; width: number; height: number; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like the board's pictures
  <img className={className} src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
);

export function OrbitSystem({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f system">
      <div className="g12">
        <h2 id={id} className="title">{title}</h2>
        <div className="sy-words">
          <p className="display">{SYSTEM_LINE}</p>
          <p className="body">{SYSTEM_STORY}</p>
        </div>
      </div>
      <div className="sy">
        <div className="sy-tokens">
          <div className="sy-c">
            <p className="label">Colour, on both grounds</p>
            <ul role="list" className="sy-cols" style={{ "--on-light": ORBIT_TOKENS.grounds.light, "--on-dark": ORBIT_TOKENS.grounds.dark } as CSSProperties}>
              {ORBIT_TOKENS.colours.map((c) => (
                <li key={c.name}>
                  <i aria-hidden="true"><b style={{ background: c.light }} /></i><i aria-hidden="true"><b style={{ background: c.dark }} /></i>
                  <span>{c.name}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="sy-c">
            <p className="label">Type</p>
            <ul role="list" className="sy-type">
              {ORBIT_TOKENS.type.map((t) => (
                <li key={t.name}>
                  <span className="sy-say" style={{ "--fs": t.size, "--fw": t.weight } as CSSProperties}>{t.say}</span>
                  <span className="label">{`${t.name} ${t.size}/${t.line}`}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {ORBIT_BLOCKS.map((b) => <Img key={b.id} className="sy-blocks" src={b.src} alt={b.alt} width={960} height={b.id === "light" ? 1681 : 1643} />)}
      </div>
      <div className="mb">
        <div className="mb-c mb-states">
          <ul role="list" aria-label="An answer's three states">
            {ORBIT_ANSWERS.map((a) => (
              <li key={a.k}>
                <p className="label">{a.k}</p>
                <Img src={a.src} alt={a.alt} width={960} height={a.k.startsWith("Wrong") ? 263 : 158} />
              </li>
            ))}
          </ul>
          <h3>{SYSTEM_WORDS.states.t}</h3>
          <p className="mb-b">{SYSTEM_WORDS.states.b}</p>
        </div>
        <div className="mb-c mb-sizes">
          <ul role="list" aria-label="The same question on three phones">
            {ORBIT_SIZES.map((z) => (
              <li key={z.w} style={{ flexGrow: z.w }}>
                <Img src={z.src} width={z.width} height={z.height} alt={`Orbit's first question on a phone ${z.w} px wide, with all five answers on the screen.`} />
                <p className="label">{`${z.w} × ${z.h}`}</p>
              </li>
            ))}
          </ul>
          <h3>{SYSTEM_WORDS.sizes.t}</h3>
          <p className="mb-b">{SYSTEM_WORDS.sizes.b}</p>
        </div>
      </div>
      <div className="sy-orbit">
        <p className="sy-line">{SYSTEM_ORBIT}</p>
        <LiveOrbit />
      </div>
    </section>
  );
}
