import { LazyVideo } from "../lazy-video";
import "./eventread.css";

const DIR = "/case-studies/eventread/hero-flow";
const FLOW = "the search filled in for January 2027 in Berlin, Rock, 500 to 1,500 people; the month's calendar arrives with a red, orange or green dot on every night; 29 January opens as Critical with 4 conflicts, 11 January as a Threat with 1, and 13 January with no conflicts";

/** Board frame 01, filmed (Liam, 2026-12-13): the main flow on the live app, from the search to the month's calendar and
 *  three of its nights, one of each level (scripts/capture/eventread-hero.mjs, then -cut.mjs). Phones get the app's own
 *  phone layout, filmed apart. The picture under the films is their first frame, so the first view never waits for a
 *  video; under reduced motion it is the calendar on the red night, and no film plays. */
export function EventreadHeroVisual() {
  return (
    <div className="tray hero-film">
      <picture>
        <source media="(prefers-reduced-motion: reduce) and (min-width: 600px)" srcSet={`${DIR}-still.jpg`} width={2400} height={1098} />
        <source media="(prefers-reduced-motion: reduce)" srcSet={`${DIR}-phone-still.jpg`} width={780} height={1200} />
        <source media="(min-width: 600px)" srcSet={`${DIR}.jpg`} width={2400} height={1098} />
        <img src={`${DIR}-phone.jpg`} alt="Eventread, the check for competing shows before a date is booked" width={780} height={1200} fetchPriority="high" />
      </picture>
      <div className="film film-wide"><LazyVideo deferPoster src={`${DIR}.mp4`} poster={`${DIR}.jpg`} label={`Eventread in use: ${FLOW}`} /></div>
      <div className="film film-phone"><LazyVideo deferPoster src={`${DIR}-phone.mp4`} poster={`${DIR}-phone.jpg`} label={`Eventread in use on a phone: ${FLOW}`} /></div>
    </div>
  );
}
