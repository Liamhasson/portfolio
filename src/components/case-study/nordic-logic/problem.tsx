import { useId } from "react";

/** The one block of context (storyboard, Liam, 31 Dec 2026), beside what the check found: the same fee twice, over the
 *  line the brief opened with. LateShipment's fee: its own pricing page, checked 13 Oct 2026. */
export function NordicLogicProblem({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f problem">
      <div className="g12 pair">
        <div className="t">
          <h2 id={id} className="title">{title}</h2>
          <h3 className="big"><b>The price was meant to be the difference.</b> It was the same.</h3>
          <p className="q">Nordic Logic finds what parcel carriers overcharge, and keeps 35% of what it wins back. The brief sold that as cheaper than the market. I checked, and the closest competitor charges 35% too. With no clients to point to yet, the site needed a better reason to choose it.</p>
        </div>
        <div className="p same">
          <p className="same-brief"><span className="label">The brief</span>“35%, the market standard is <span className="nw">40–50%</span>.”</p>
          <dl className="same-fees">
            <div><dt>LateShipment</dt><dd>35<small>%</small></dd></div>
            <span aria-hidden="true">=</span>
            <div><dt>Nordic Logic</dt><dd>35<small>%</small></dd></div>
          </dl>
          <p className="label">Fee on billing errors · LateShipment’s pricing page</p>
        </div>
      </div>
    </section>
  );
}
