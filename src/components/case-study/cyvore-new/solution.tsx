import Image from "next/image";
import { useId } from "react";
import { FILMS, STILLS } from "@/content/case-studies/cyvore-new";
import { Film, Still } from "./media";

/** What the call settled, on a screen of its own, then the Solution: the still picture and the characters from Cyvore's team, the
 *  whole site in one film on a computer screen, then two decisions. */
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
            <h4 className="big small"><b>Back to pixel design.</b></h4>
            <p className="q">The direction came from Cyvore&apos;s team, with this picture of a homepage and a set of characters.</p>
          </div>
        </div>
        <div className="f dark dec">
          <div className="kit">
            <Image src={STILLS.assetsCharlie.src} alt={STILLS.assetsCharlie.alt} width={STILLS.assetsCharlie.width} height={STILLS.assetsCharlie.height} sizes="(min-width: 1100px) 42vw, 90vw" />
            <Image src={STILLS.assetsVillains.src} alt={STILLS.assetsVillains.alt} width={STILLS.assetsVillains.width} height={STILLS.assetsVillains.height} sizes="(min-width: 1100px) 45vw, 90vw" />
          </div>
          <h4 className="big"><b>The assets,</b> as they arrived.</h4>
          <p className="q">I recreated some at higher quality, generated more assets and added the motion.</p>
        </div>
        <div className="f dark dec">
          <div className="desk"><div className="mon"><Film film={FILMS.whole} /></div></div>
          <h4 className="big"><b>Pixel art,</b> and a world of its own.</h4>
          <p className="q">None of the leading security companies I checked used pixel art. It still scrolls the way people expect.</p>
        </div>
        <div className="f dark dec two">
          <div>
            <Film film={FILMS.console} />
            <h4 className="big"><b>Pixels for the world,</b> not the interface.</h4>
            <p className="q">Pixel text is hard to scan, so every pixel frame holds a clean, modern screen.</p>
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
