import Image from "next/image";
import { useId } from "react";
import { LazyVideo } from "../lazy-video";
import { nordicFonts } from "./fonts";

/** The mark alone (brand/svg/nordic-logic-mark-ink.svg, 276 × 240): five bars, N and L sharing one stem. */
const MARK = "M49.0908 240.002H0V204.546H49.0908V240.002ZM275.457 240.002H139.092L118.543 204.546H275.457V240.002ZM49.0908 188.864H0V153.411H49.0908V188.864ZM139.092 155.183V153.411H188.184V188.864H109.454L88.9072 153.411H138.064L139.092 155.183ZM128.969 137.729H79.8184L59.2715 102.275H108.407L128.969 137.729ZM188.184 137.729H139.092V102.275H188.184V137.729ZM99.3115 86.5928H50.1816L49.0908 84.71V86.5928H0V50.9893H78.6631L99.3115 86.5928ZM188.184 86.5928H139.092V50.9893H188.184V86.5928ZM69.5674 35.3066H0V0H49.0908L69.5674 35.3066ZM188.184 35.3066H139.092V0H188.184V35.3066Z";
/** Each bar's top and foot. */
const ROWS = [0, 35.31, 50.99, 86.59, 102.28, 137.73, 153.41, 188.86, 204.55, 240];
/** The site's colours, each at the size it's worth: surfaces wide, the one blue narrow (web-v2 globals.css). */
const COLOURS: [string, string][] = [["Daylight", "#f9f9f8"], ["Paper", "#ffffff"], ["Mist", "#efedeb"], ["Onyx", "#0f151b"], ["Signal", "#1b4dff"]];

/** Half its old length (storyboard, Liam, 31 Dec 2026): the mark under its construction with the logo suite under it, then one
 *  row with the colours, the type and the dot grid. The words and nevers, the invoice, the voice and the portal are cut. */
export function NordicLogicBrand({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className={`f brand ${nordicFonts}`}>
      <div className="g12 pair">
        <div className="t">
          <h2 id={id} className="title">{title}</h2>
          <h3 className="big"><b>The mark has an error in it,</b> on purpose.</h3>
          <p className="q">One bar never reaches the margin. It’s the billing error Nordic Logic exists to find. I designed the mark in plain geometry, so it still works printed in one colour.</p>
        </div>
        <div className="p b3-hero">
          <div className="b3-cons">
            <svg viewBox="-80 -70 456 380" role="img" aria-label="The mark under its construction: five bars, a 30° diagonal taken from Schibsted Grotesk’s N, its clear space of one bar and one gap, and the one bar that never reaches the margin">
              <rect className="cs" x={-51.4} y={-51.4} width={378.8} height={342.8} />
              <g className="rw">{ROWS.map((y) => <line key={y} x1={-51.4} x2={327.4} y1={y} y2={y} />)}</g>
              <line className="dg" x1={-28.9} y1={-50} x2={167} y2={289} /><line className="dg" x1={20.2} y1={-50} x2={216} y2={289} />
              <line className="dg" x1={0} y1={-50} x2={0} y2={0} />
              <path className="arc" d="M0 -48 A48 48 0 0 0 -24 -41.6" />
              <line className="lead" x1={-58} x2={0} y1={120} y2={120} />
              <path d={MARK} fill="#0C1116" />
              <rect className="err" x={0} y={102.28} width={49.09} height={35.45} />
            </svg>
            {/* (the notes as text over the drawing, not in it: an SVG's text scales with the drawing, under the floors) */}
            <span className="an only-d" aria-hidden="true" style={{ left: "19%", top: "8.5%" }}>30°</span>
            <span className="an sig only-d" aria-hidden="true" style={{ right: "95.4%", top: "50.6%" }}>The error</span>
            <span className="an c only-d" aria-hidden="true" style={{ left: "56%", top: "97%" }}>Clear space · one bar and one gap</span>
          </div>
          <ul className="b3-suite" aria-label="The logo suite">
            <li className="h"><div className="lk"><Image src="/case-studies/nordic-logic/lockup-horizontal.svg" alt="The horizontal lockup" width={665} height={119} /></div><p className="lb">Horizontal · min 14px wordmark</p></li>
            <li className="s"><div className="lk"><Image src="/case-studies/nordic-logic/lockup-stacked.svg" alt="The stacked lockup" width={455} height={199} /></div><p className="lb">Stacked</p></li>
            <li className="m"><div className="lk"><Image src="/case-studies/nordic-logic/mark-ink.svg" alt="The mark alone" width={276} height={240} /></div><p className="lb">Mark · min 16px</p></li>
            <li className="k"><div className="lk ko"><Image src="/case-studies/nordic-logic/lockup-knockout.svg" alt="The knockout lockup on Onyx" width={665} height={119} /></div><p className="lb">Knockout · on Onyx</p></li>
            <li className="i">
              <div className="lk b3-fav">
                <Image src="/case-studies/nordic-logic/app-icon.png" alt="The app icon at 32px" width={32} height={32} />
                <Image src="/case-studies/nordic-logic/app-icon.png" alt="The favicon at 16px" width={16} height={16} />
              </div>
              <p className="lb">32 · 16px</p>
            </li>
          </ul>
        </div>
      </div>

      <div className="b3-bento">
        <div className="b3-card c-sys">
          <ul className="b3-colours" aria-label="The colours">
            {COLOURS.map(([n, c]) => <li key={n}><i style={{ background: c }} /><span>{n}</span><span>{c.slice(1)}</span></li>)}
          </ul>
          <p className="t">Warm surfaces, and one blue for what matters.</p>
        </div>
        <div className="b3-card c-sys">
          <div className="b3-names">
            <div><span className="n1">Schibsted Grotesk</span><span className="label">Display</span></div>
            <div><span className="n2">Instrument Sans</span><span className="label">Body</span></div>
            <div><span className="n3">IBM Plex Mono</span><span className="label">Figures</span></div>
          </div>
          <p className="t">Each typeface has one job.</p>
        </div>
        <div className="b3-card b3-tex">
          <LazyVideo className="b3-dots" src="/case-studies/nordic-logic/dot-grid-depth.mp4" poster="/case-studies/nordic-logic/dot-grid-depth.jpg" label="The site’s dot grid: around the pointer the dots part, grow and darken, then ease back into place" />
          <p className="t">The dot grid parts around the cursor.</p>
        </div>
      </div>
    </section>
  );
}
