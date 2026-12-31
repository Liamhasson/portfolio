import { useId } from "react";
import { LazyVideo } from "../lazy-video";
import { FirstAudit } from "./first-audit";
import { nordicFonts } from "./fonts";

/** What the site sells in place of the price (storyboard, Liam, 31 Dec 2026): the free first audit, working, then the site's own
 *  "What this costs" in use (recorded 2026-10-26, scripts/capture/nordic-logic-site.mjs). The comparison is Challenge 1's. */
export function NordicLogicSolution({ kind, title }: { kind: "signature"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className={`f solution ${nordicFonts}`}>
      <div className="g12 open">
        <h2 id={id} className="title">{title}</h2>
        <h3 className="big"><b>It sells what a buyer can check.</b> The first step is a free audit.</h3>
        <p className="q">People send their invoices, see every error, then decide. One person reviews every dispute, and files are deleted on request.</p>
      </div>
      <div className="fa-tray">
        <p className="fa-q" aria-hidden="true">Your first audit.<span>Free, with nothing to connect.</span></p>
        <FirstAudit />
      </div>

      <div className="g12 pair r cost">
        <LazyVideo
          className="p"
          src="/case-studies/nordic-logic/what-it-costs.mp4"
          poster="/case-studies/nordic-logic/what-it-costs.jpg"
          label="What this costs, on the live site: a cursor drags the delivery spend and the estimated recovery moves as a 1–3% range; below it, a $1,000 recovery splits into $650 kept and a $350 fee"
        />
        <div className="t">
          <h3 className="big"><b>The price is plain:</b> nothing to pay unless money comes back.</h3>
          <p className="q">People drag their own delivery spend and see what they could get back. An example shows the split: $650 for them, $350 for Nordic Logic.</p>
        </div>
      </div>
    </section>
  );
}
