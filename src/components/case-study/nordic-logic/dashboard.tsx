import { useId } from "react";
import { LazyVideo } from "../lazy-video";
import { nordicFonts } from "./fonts";

/** The site's colour tokens the portal is built from (web-v2 globals.css; the portal's Portal.module.css uses them by name). */
const TOKENS: [string, string][] = [["Onyx", "#0f151b"], ["Daylight", "#f9f9f8"], ["Paper", "#ffffff"], ["Signal", "#1b4dff"]];

/** After Brand (Liam, 2026-12-06): the client portal Liam designed for Emil's audit app, which the site's hero now carries
 *  as a working copy. One film of the live hero's portal clicked through page by page (recorded 2026-12-06 at 2×,
 *  scripts/capture/nordic-logic-site.mjs portal; cropped to its window), and, kept short on purpose, what it shares with
 *  the website. Brand's card rule holds: the product sits on Onyx. */
export function NordicLogicDashboard({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className={`f dash ${nordicFonts}`}>
      <div className="g12" style={{ alignItems: "end" }}>
        <h2 id={id} className="title" style={{ gridColumn: "1 / 7", marginLeft: "calc(var(--u) * -3)" }}>{title}</h2>
        <p className="body" style={{ gridColumn: "8 / 13" }}>
          <span className="lead">One design system, two products.</span> After the first audit, clients follow their recoveries in a portal I designed for Emil’s audit app: overview, disputes, savings, documents, claims and contact. It’s built from the website’s own system, so the home page can carry a working copy of it.
        </p>
      </div>

      <div className="g12 dash-row">
        <LazyVideo
          className="dash-film"
          src="/case-studies/nordic-logic/portal-film.mp4"
          poster="/case-studies/nordic-logic/portal-film.jpg"
          label="The client portal on the live site: a cursor opens Disputes and scrolls its table, then Savings and its charts, Documents, Report a claim, and Contact, where it opens a question, then returns to the Overview"
        />
        <div className="dash-side">
          <p className="label">Shared with the website</p>
          <div className="dash-item">
            <ul className="dash-sw" aria-label="Colour tokens">
              {TOKENS.map(([n, c]) => <li key={n}><i style={{ background: c }} />{n}</li>)}
            </ul>
            <p>The same colour tokens, Onyx and Signal included.</p>
          </div>
          <div className="dash-item">
            <p className="dash-type"><span className="n1">Schibsted Grotesk</span><span className="n2">Instrument Sans</span><span className="n3">IBM Plex Mono</span></p>
            <p>The same three typefaces.</p>
          </div>
          <div className="dash-item">
            <p>The same cards, hairlines, buttons and fields.</p>
          </div>
          <p className="label dash-note">Recorded on the live site · sample data</p>
        </div>
      </div>
    </section>
  );
}
