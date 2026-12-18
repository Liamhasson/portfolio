import { useId } from "react";
import { FILMS, STILLS } from "@/content/case-studies/cyvore-new";
import { Film, Still } from "./media";

/** What the call settled, on a screen of its own, then the Solution: the still picture from Cyvore's team, the moving
 *  site, and three decisions that answer what the versions taught. */
export function CyvoreNewSolution() {
  const id = useId();
  return (
    <>
      <section aria-label="What the call settled" className="f dark solo turn">
        <p className="state">We had been designing for <b>the people who visit.</b> We needed to design for <b>the people they trust.</b></p>
        <p className="q">Investors visit the site, but they rely on CISOs to judge whether a company is worth backing.</p>
      </section>
      <section aria-labelledby={id} data-block="signature">
        <div className="f dark open">
          <h2 id={id} className="title">Solution</h2>
          <h3 className="big"><b>Something from every version.</b></h3>
          <p className="q">The pixel cat from the first, the story from the second, the structure from the third.</p>
        </div>
        <div className="f dark ver">
          <Still still={STILLS.stillPicture} wide={60} className="pic" />
          <div className="t">
            <h4 className="big small"><b>From a still picture</b> to a working site.</h4>
            <p className="q">The direction came from Cyvore&apos;s team, with this picture and first assets. I remade them at higher quality and added the motion.</p>
          </div>
        </div>
        <div className="f dark wide-row">
          <Film film={FILMS.close} className="wide" />
          <h4 className="big"><b>Pixel art,</b> and a world of its own.</h4>
          <p className="q">None of the leading security companies I checked used pixel art.</p>
        </div>
        <div className="f dark dec">
          <Film film={FILMS.console} className="con" />
          <h4 className="big"><b>Pixels for the world,</b> not the interface.</h4>
          <p className="q">Pixel text is hard to scan, so every pixel frame holds a clean, modern screen.</p>
        </div>
        <div className="f dark dec two">
          <div>
            <Film film={FILMS.scroll} />
            <h4 className="big"><b>It scrolls</b> the way people expect.</h4>
            <p className="q">One straight page, with sticky sections, hover animations and short loops.</p>
          </div>
          <div>
            <Film film={FILMS.rooms} />
            <h4 className="big"><b>One office.</b></h4>
            <p className="q">Each part of the site has its own room, and Charlie runs between them.</p>
          </div>
        </div>
      </section>
    </>
  );
}
