import { useId } from "react";
import { InUse } from "../in-use";
import { LazyVideo } from "../lazy-video";

/** The client portal Liam designed for Nordic Logic's audit app, right after the Solution so the product is seen early
 *  (storyboard, 31 Dec 2026). One film of the live hero's portal clicked through page by page (recorded 2026-12-06 at 2×,
 *  scripts/capture/nordic-logic-site.mjs portal; cropped to its window, and cut to open on Disputes: the hero has just shown the
 *  Overview). */
export function NordicLogicDashboard({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f dash">
      <div className="g12 pair">
        <div className="t">
          <h2 id={id} className="title">{title}</h2>
          <h3 className="big"><b>I redesigned the founder’s portal</b> to match the website.</h3>
          <p className="q">The founder had already built the tool where clients will follow their claims. I redesigned its pages without changing how it works, then rebuilt them in code, so visitors can click through the portal on the home page.</p>
        </div>
        <LazyVideo
          className="p dash-film"
          src="/case-studies/nordic-logic/portal-film.mp4"
          poster="/case-studies/nordic-logic/portal-film.jpg"
          label="The client portal on the live site: a cursor scrolls the Disputes table, then opens Savings and its charts, Documents, Report a claim, and Contact, where it opens a question, then the Overview"
        />
      </div>
      <InUse className="across" src="/case-studies/nordic-logic/in-use-packing.jpg" shape="2 / 1" atPhone={66} shapePhone="1 / 1"
        alt="A shop owner at a packing table with the portal’s Savings page on her laptop: $29,807.30 recovered, while a colleague tapes a box" />
    </section>
  );
}
