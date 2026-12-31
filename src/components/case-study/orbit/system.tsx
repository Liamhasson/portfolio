import { useId, type CSSProperties } from "react";
import { ORBIT_BLOCKS, ORBIT_TOKENS } from "@/content/case-studies/orbit-journey";
import { LiveOrbit } from "./character";

/** Design system (Liam, 22 Dec 2026: "we did work with a design system, just in code ... even show it"; 31 Dec 2026: shorter,
 *  and it carries the story of keeping AI on it). The app's own tokens, its components photographed from its own system page
 *  on both grounds, and Orbit's moods, live. */
export const SYSTEM_STORY = "Claude wrote the code while I directed and reviewed it. Claude is fast, but it drifts: it drew the same kind of choice six different ways. So the rules went into the code, with tests that fail when something slips.";
export const SYSTEM_ORBIT = "Orbit is part of it too. His mood shows how it’s going before they read a word.";

const Img = ({ src, alt, width, height, className }: { src: string; alt: string; width: number; height: number; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like the board's pictures
  <img className={className} src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
);

export function OrbitSystem({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f system">
      <div className="g12 open">
        <h2 id={id} className="title">{title}</h2>
        <h3 className="big"><b>The app grew from 5 classes to 46,</b> on one system.</h3>
        <p className="q">{SYSTEM_STORY}</p>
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
          <div className="sy-c sy-typec">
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
        {ORBIT_BLOCKS.map((b) => <Img key={b.id} className={`sy-blocks sy-${b.id}`} src={b.src} alt={b.alt} width={960} height={b.id === "light" ? 1681 : 1643} />)}
      </div>
      <div className="sy-orbit">
        <p className="sy-line">{SYSTEM_ORBIT}</p>
        <LiveOrbit />
      </div>
    </section>
  );
}
