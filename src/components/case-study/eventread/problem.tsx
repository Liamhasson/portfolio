import Image from "next/image";
import { useId } from "react";

/** The one block of context (storyboard, Liam, 31 Dec 2026), beside Liam on stage: the person this happened to. The photo is
 *  Marni Came at Badehaus (tools/marni-came/sources/cheers-badehaus.jpg), another night than the one in the story. */
export function EventreadProblem({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f problem">
      <div className="g12 pair">
        <div className="t">
          <h2 id={id} className="title">{title}</h2>
          <h3 className="big"><b>My band’s release show</b> fell on the same night as an arena show.</h3>
          <p className="q">We lost our audience to Måneskin. A friend’s band lost theirs to the Champions League final. Nobody had checked, because there was nothing to check with. I had worked with artists, managers and promoters for eight years, so I built it.</p>
        </div>
        <figure className="p stage-photo">
          <Image src="/case-studies/eventread/stage.jpg" alt="Liam singing on stage with a guitar, reaching out to clink a bottle with someone’s glass in the crowd" width={1720} height={1146} sizes="(min-width: 1100px) 60vw, 92vw" />
          <figcaption>On stage with my band, Marni Came</figcaption>
        </figure>
      </div>
    </section>
  );
}
