import { useId } from "react";
import { LazyVideo } from "../lazy-video";

/** Each scene's own title and line, from the site; the film is cropped to its scene, so the words stay readable here. */
const CARDS = [
  { n: 1, title: "Three carriers, in depth", line: "FedEx, DHL and UPS, checked per carrier.", label: "FedEx, DHL and UPS vans, each lit in turn" },
  { n: 2, title: "Carrier comparison", line: "Which one is cheaper, per destination.", label: "Three carrier lanes across a dot map of the US, the cheapest drawn in blue" },
  { n: 3, title: "Multiple shops", line: "Audited together, disputed separately.", label: "One hub audits several shops" },
  { n: 4, title: "No minimum", line: "No setup fee, no add-ons.", label: "Parcels of every size pass through the same gate" },
] as const;

/** The site's dark chapter: "Where the money hides" from its home page, used by a cursor (recorded 2026-10-26,
 *  scripts/capture/nordic-logic-site.mjs), then the four 3D scenes from its How it works page in one row (storyboard,
 *  Liam, 31 Dec 2026: the denial chapter is cut). */
export function NordicLogicHowItWorks({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f onyx how">
      <div className="g12 pair">
        <div className="t">
          <h2 id={id} className="title">{title}</h2>
          <h3 className="big"><b>Each billing error opens</b> on the invoice line it hides in.</h3>
          <p className="q">The home page names five errors that shippers will recognize from their own invoices.</p>
        </div>
        <LazyVideo
          className="p money"
          src="/case-studies/nordic-logic/money-hides.mp4"
          poster="/case-studies/nordic-logic/money-hides.jpg"
          label="Where the money hides, on the live site: a cursor opens dimensional weight, fuel surcharge, duplicate charges, address correction and residential surcharge in turn, each beside the invoice line it hides in"
        />
      </div>
      <div className="monthly">
        <h3 className="big"><b>I built four 3D scenes</b> to answer what buyers ask next.</h3>
        <ul role="list" className="cards">
          {CARDS.map((c) => (
            <li key={c.n}>
              <LazyVideo src={`/case-studies/nordic-logic/why-${c.n}.mp4`} poster={`/case-studies/nordic-logic/why-${c.n}-poster.jpg`} label={c.label} />
              <h4>{c.title}</h4>
              <p>{c.line}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
