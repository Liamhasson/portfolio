/** LateShipment's own pages (/pricing, /solutions/dhl-lost-and-damaged-claims), checked on 2026-10-13. The two fees are level;
 *  so is the free first step. The last two rows are what the site sells. */
const ROWS: { k: string; them: React.ReactNode; us: React.ReactNode; diff?: true }[] = [
  { k: "Fee on billing errors", them: "35%, or 25% inside a bundle", us: "35%" },
  { k: "Fee on lost and damaged claims", them: "50%", us: "50%" },
  { k: "The first step", them: "A free invoice review, a 30-day trial or a demo", us: "A free first audit, from one file" },
  { k: "What you buy", them: "One of four products in a platform", us: "Only the audit", diff: true },
  { k: "Who files", them: "Automated refund claims", us: "One named person reviews every dispute", diff: true },
];

function Comparison() {
  return (
    <div className="ev">
      <div className="cmp" role="table" aria-label="Nordic Logic compared with LateShipment">
        <div role="row" className="cmp-row th">
          <span role="columnheader"><span className="sr-only">Compared</span></span>
          <span role="columnheader">LateShipment</span>
          <span role="columnheader">Nordic Logic</span>
        </div>
        {ROWS.map(({ k, them, us, diff }) => (
          <div key={k} role="row" className={diff ? "cmp-row diff" : "cmp-row"}>
            <span role="rowheader" className="k">{k}</span>
            <span role="cell" className="v"><span className="cmp-who" aria-hidden="true">LateShipment</span>{them}</span>
            <span role="cell" className="v us"><span className="cmp-who" aria-hidden="true">Nordic Logic</span>{us}</span>
          </div>
        ))}
      </div>
      <p className="label cmp-src">LateShipment’s own pages, checked 13 Oct 2026</p>
    </div>
  );
}

/** The exchange the story turns on, in its own words (Liam, 2026-09-21: the collaboration with Claude Code is shown). */
function AskedWhere() {
  return (
    <figure className="ev ask">
      <figcaption className="label">Claude Code, while building the calculator</figcaption>
      <dl>
        <div><dt>Me</dt><dd>Where did you get this number from?</dd></div>
        <div className="ai"><dt>Claude</dt><dd>I made it up, and I was wrong to.</dd></div>
      </dl>
    </figure>
  );
}

/** Each challenge's evidence, beside its story. */
export function NordicLogicChallengeExtras({ index }: { index: number }) {
  return index === 0 ? <Comparison /> : <AskedWhere />;
}
