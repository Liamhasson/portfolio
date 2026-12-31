import Image from "next/image";
import { useId, type CSSProperties } from "react";
import { FlowDemo, type FlowStep } from "../flow-demo";
import { InUse } from "../in-use";
import { LazyVideo } from "../lazy-video";
import { EventreadSources } from "./sources";

/** A recording cropped to the part of the product it shows: size and offset in the recording's 1728-wide pixels, then the
 *  square a phone gets. */
const crop = (w: number, x: number, y: number, mw: number, mx: number, my: number) =>
  ({ "--w": w, "--h": w * 640 / 1296, "--x": x, "--y": y, "--mw": mw, "--mx": mx, "--my": my }) as CSSProperties;

const STEPS: readonly FlowStep[] = [
  {
    label: "Save a search as an act", line: "Every act plays the same genre and room size again.", hold: 7.1,
    visual: (
      <div className="crop" style={crop(1400, 163, 190, 530, 1022, 190)}>
        <LazyVideo src="/case-studies/eventread/flow-save-act.mp4" poster="/case-studies/eventread/flow-save-act-poster.jpg" label="Results for Berlin, November 2026: the Save Rock · 500–1,500 as an act offer is named The Quiet Hours and becomes a chip" />
      </div>
    ),
  },
  {
    label: "Search again in one click", line: "Pick the act, and both fill in.", hold: 7.8,
    visual: (
      <div className="crop" style={crop(1400, 163, 350, 520, 1015, 375)}>
        <LazyVideo src="/case-studies/eventread/flow-pick-act.mp4" poster="/case-studies/eventread/flow-pick-act-poster.jpg" label="The search form: picking Mira Solenne fills Electronic and 1,500–5,000" />
      </div>
    ),
  },
  {
    label: "Follow the date you booked", line: "It’s checked again every day, and an email goes out if a show lands on it.", hold: 5,
    visual: <Image src="/case-studies/eventread/followed-dates.jpg" alt="Followed dates: two dates followed, both at risk, three new conflicts since the last visit" width={1800} height={1180} sizes="(min-width: 1100px) 92vw, 140vw" />,
  },
  {
    label: "Plan a tour as one run", line: "Cities in any order, on the quietest nights the run can reach.", hold: 5,
    visual: <Image src="/case-studies/eventread/tour-route.jpg" alt="Tour planner result: Berlin to Paris, 8 stops, 2,495 km, 12 days; the 20 shortest alternative routes checked, none better" width={2256} height={1480} sizes="(min-width: 1100px) 92vw, 140vw" />,
  },
];

/** How it works (storyboard, Liam, 31 Dec 2026): the product walked through on one large screen, then where its listings come from. */
export function EventreadHowItWorks({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f walk">
      <div className="g12 open">
        <h2 id={id} className="title">{title}</h2>
        <h3 className="big"><b>Follow a date,</b> and it keeps checking it for you.</h3>
      </div>
      <InUse className="across" src="/case-studies/eventread/in-use-venue.jpg" shape="2 / 1" atPhone={76} shapePhone="1 / 1"
        alt="A man in a small venue’s office with Eventread’s calendar for Berlin, November 2026 on his laptop, while a colleague takes a call" />
      <FlowDemo label="Eventread, step by step" steps={STEPS} />

      <div className="g12 pair r two-sources">
        <EventreadSources />
        <div className="t">
          <h3 className="big"><b>One source missed most of the city.</b> So I added a second.</h3>
          <p className="q">Ticketmaster has the big ticketed shows. JamBase has the small rooms, and that’s often where your own crowd is.</p>
        </div>
      </div>
    </section>
  );
}
