import { useId } from "react";
import { FILMS, VERSIONS } from "@/content/case-studies/cyvore";
import { Film } from "./media";

/** Two screens: the mascot in his lab, then the three working sites that came before the approved one, all scrolling together. */
export function CyvoreProcess({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind}>
      <div className="f ver r mascot">
        <Film film={FILMS.lab} />
        <div className="t">
          <h2 id={id} className="title">{title}</h2>
          <h3 className="big"><b>I redesigned the mascot,</b> then let Cyvore try him in 3D.</h3>
          <p className="q">They could see him from every side and try 14 visual styles before choosing. We looked at Wiz, Huskeys and Charm Security, who stay friendly in a serious field.</p>
        </div>
      </div>
      <div className="f vers">
        <h3 className="big"><b>Three working sites</b> came before the final one.</h3>
        <ol role="list" className="trio">
          {VERSIONS.map(({ name, why, film }) => (
            <li key={name}>
              <Film film={film} />
              <h4 className="big"><b>{name}</b></h4>
              <p className="q">{why}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
