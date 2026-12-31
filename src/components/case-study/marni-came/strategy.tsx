import { useId } from "react";
import { marniFonts } from "@/components/marni-came/fonts";
import { MC_ASSETS } from "@/lib/marni-came/assets";

/** The references and what each taught (Liam's BA case studies). Free-licensed Wikimedia Commons photos, graded to the
 *  brand's black and white and credited as edited (tools/marni-came/sources/refs/credits.json). */
const REFS = [
  { name: "David Bowie", line: "A persona can be built on purpose.", src: MC_ASSETS.refs.bowie, alt: "David Bowie as Ziggy Stardust, singing on stage", credit: "Boris Yaro (CC BY 4.0)", href: "https://commons.wikimedia.org/wiki/File:David_Bowie,_as_Ziggy_Stardust,_performing_at_the_Santa_Monica_Civic_Auditorium_(cropped).jpg" },
  { name: "Kurt Cobain", line: "Raw beats polished.", src: MC_ASSETS.refs.cobain, alt: "Kurt Cobain playing with Nirvana under the stage lights", credit: "P.B. Rage (CC BY-SA 2.0)", href: "https://commons.wikimedia.org/wiki/File:Nirvana_around_1992_(high_quality).jpg" },
  { name: "Dave Grohl", line: "Talk to the crowd like old friends.", src: MC_ASSETS.refs.grohl, alt: "Dave Grohl singing and reaching out to the crowd at Rock am Ring 2018", credit: "Andreas Lawen, Fotandi (CC BY-SA 4.0)", href: "https://commons.wikimedia.org/wiki/File:Foo_Fighters_-_Rock_am_Ring_2018-5613.jpg" },
  { name: "Måneskin", line: "Keep the fans close, online too.", src: MC_ASSETS.refs.maneskin, alt: "Victoria De Angelis of Måneskin in the middle of the crowd, fans screaming and singing around her", credit: "Måneskin, photographer unknown", href: "" },
] as const;

/** Strategy (Liam, 2026-10-21): the points of his BA, sharpened: the promise beside the picture that proves it, who it's for,
 *  the references and the voice. The photos' credits sit in one line under them (31 Dec 2026). */
export function MarniCameStrategy({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className={`f mc-sec strategy ${marniFonts}`}>
      <div className="g12 pair r">
        <div className="t">
          <h2 id={id} className="title">{title}</h2>
          <h3 className="big"><b>Nobody watches a Marni Came show.</b> Everyone&rsquo;s in it.</h3>
          <p className="q">A modern grunge sound that keeps its mistakes, and a show the crowd plays in.</p>
        </div>
        <figure className="p mc-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MC_ASSETS.cheers} alt="Liam mid-song at Badehaus, reaching from the stage to clink his beer with someone’s glass in the crowd" loading="lazy" />
        </figure>
      </div>
      <div className="g12 mc-aud">
        <h3 className="mc-sub">Rock fans and players, <span className="nw">18&ndash;35</span>, in Berlin&rsquo;s scene.</h3>
        <dl>
          <div><dt>They value</dt><dd>Real over polished, and a crowd to belong to.</dd></div>
          <div><dt>They miss</dt><dd>Rock that feels made for them, not for the charts.</dd></div>
          <div><dt>Where they are</dt><dd>At gigs, on Instagram and Facebook, digging on Spotify, YouTube and Apple Music.</dd></div>
        </dl>
      </div>
      <div className="mc-in mc-block">
        <h3 className="mc-sub">References</h3>
        <ul className="mc-st-refs">
          {REFS.map((r) => (
            <li key={r.name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.src} alt={r.alt} loading="lazy" />
              <h4>{r.name}</h4>
              <p>{r.line}</p>
            </li>
          ))}
        </ul>
        <p className="mc-credits">Photos, edited: {REFS.map((r, i) => (
          <span key={r.name}>{i > 0 && " · "}{r.href ? <a href={r.href} target="_blank" rel="noreferrer">{r.credit}<span className="sr-only"> (opens in a new tab)</span></a> : r.credit}</span>
        ))}</p>
      </div>
      <div className="mc-in mc-block">
        <h3 className="mc-sub">Talk with them, not to them.</h3>
        <figure className="mc-st-voice-ph">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MC_ASSETS.backstage} alt="Liam and Imri talking with some of the audience backstage at Badehaus, before the Dopamine video shoot" loading="lazy" />
          <figcaption className="mc-cap">With our audience, backstage at Badehaus</figcaption>
        </figure>
      </div>
    </section>
  );
}
