import { useId } from "react";
import { FILMS } from "@/content/case-studies/cyvore";
import { Film } from "./media";

/** The finished site, right after the problem (Liam, 30 Dec 2026: the work comes early): the whole site in one film on a
 *  computer screen, then two close-ups. */
export function CyvoreSolution({ kind, title }: { kind: "signature"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind}>
      <div className="f dark open split">
        <h2 id={id} className="title">{title}</h2>
        <div>
          <h3 className="big"><b>A pixel art world</b> that still works like a normal website.</h3>
          <p className="q">None of the leading security companies I checked used pixel art. Each part of the site is a room in one office, and Charlie the cat runs between them.</p>
        </div>
      </div>
      <div className="f dark dec">
        <div className="desk"><div className="mon"><Film film={FILMS.whole} /></div></div>
      </div>
      <div className="f dark dec two">
        <div>
          <Film film={FILMS.console} />
          <div>
            <h4 className="big"><b>Pixels for the world,</b> not for the text you read.</h4>
            <p className="q">Pixel text is hard to scan, so every pixel frame holds a clean, modern screen.</p>
          </div>
        </div>
        <div>
          <Film film={FILMS.rooms} />
          <div>
            <h4 className="big"><b>Characters</b> from Cyvore&rsquo;s team.</h4>
            <p className="q">I recreated some at higher quality, generated more and added the motion.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
