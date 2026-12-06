import { LazyVideo } from "../lazy-video";
import "./nordic-logic.css";

/** Board frame 01: the live home page arriving in its tray (recorded 2026-12-06 at 2×, in a 1440×1320 window so the
 *  portal under it shows whole; scripts/capture/nordic-logic-site.mjs hero). Since Dec 5 the site has no 3D intro: the
 *  headline builds, the "No …" line types its five words while the cursor crosses the dots to the main button, and the
 *  last word ("fee unless we recover") crossfades back to the start (0.6 s). Reduced motion: the poster, on that word. */
export function NordicLogicHeroVisual() {
  return (
    <div className="tray">
      <LazyVideo
        src="/case-studies/nordic-logic/hero-live.mp4"
        poster="/case-studies/nordic-logic/hero-live.jpg"
        label="Nordic Logic's home page arriving: Your carriers owe you builds over the dot grid, the line under it types No setup fee, No monthly fee, No minimum, No add-on fees and No fee unless we recover, while a cursor rests on Get my free audit; the client portal's overview sits below"
      />
      <p className="label nl-sample">Portal figures are sample data</p>
    </div>
  );
}
