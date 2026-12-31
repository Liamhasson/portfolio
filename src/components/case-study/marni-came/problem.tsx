import { useId } from "react";
import { marniFonts } from "@/components/marni-came/fonts";
import { MC_ASSETS } from "@/lib/marni-came/assets";

/** The one block of context, beside the band it happened to (Liam, 31 Dec 2026: the same shape as the other studies; the
 *  blurred crowd it had was the darkest picture on the page). */
export function MarniCameProblem({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className={`f mc-sec problem ${marniFonts}`}>
      <div className="g12 pair">
        <div className="t">
          <h2 id={id} className="title">{title}</h2>
          <h3 className="big"><b>Loud is easy.</b> Being remembered isn&rsquo;t.</h3>
          <p className="q">Marni Came was a new band in a crowded Berlin scene: no label, no budget, and a lot of polished competition. So I studied how four artists built a persona, and asked what a band our size could bring that others didn&rsquo;t.</p>
        </div>
        <figure className="p mc-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MC_ASSETS.bandGroupStudy} alt="The four of Marni Came in black and white: Pedro, Sami, Liam and Rikki, left to right" loading="lazy" />
        </figure>
      </div>
    </section>
  );
}
