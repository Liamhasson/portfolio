import Image from "next/image";
import { useId } from "react";
import { Icon } from "../icons";

/** Board frame 05b · Design system (Liam, 2026-10-11: its own section, replacing challenge 03): the three references
    and what each gave, then the product's core components. */
export function EventreadDesignSystem({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f dsys">
        <div className="g12 open">
          <h2 id={id} className="title">{title}</h2>
          <h3 className="big"><b>Colour only ever means risk.</b> Everything else is ink on paper.</h3>
          <p className="q">The interface had grown one feature at a time, and colour was often decoration. I studied how three strong products do it, and built one system from what I learned.</p>
        </div>
        <div className="ds-refs">
          <div className="ds-ref">
            <div className="label">From Vercel</div>
            <h3>Type</h3>
            <div className="ds-spec app" data-product="">
              <div className="ds-sans">The check every booker skips.</div>
              <div className="ds-mono">1,000 CAP · 20:00 · 2,495 KM</div>
            </div>
            <p className="ds-note">Geist Sans for words, Geist Mono for numbers and labels.</p>
          </div>
          <div className="ds-ref">
            <div className="label">From Ramp</div>
            <h3>Colour</h3>
            <div className="ds-spec app" data-product="">
              <div className="ds-badges"><span className="badge lg safe">Safe</span><span className="badge lg threat">Threat</span><span className="badge lg crit">Critical</span></div>
              <div className="ds-swatches">
                <div><i style={{ background: "#23784d" }}></i><span>SAFE · 23784D</span></div>
                <div><i style={{ background: "#f0a020" }}></i><span>THREAT · F0A020</span></div>
                <div><i style={{ background: "#c8333a" }}></i><span>CRITICAL · C8333A</span></div>
              </div>
            </div>
            <p className="ds-note">A dot on the calendar, a word beside every show.</p>
          </div>
          <div className="ds-ref">
            <div className="label">From Cal.com</div>
            <h3>Month view</h3>
            <div className="ds-month"><Image src="/case-studies/eventread/calendar-berlin-2026-11.jpg" alt="Eventread’s month view: each day tile carries its risk" width={2400} height={1500} sizes="(min-width: 1100px) 1100px, 700px" /></div>
            <p className="ds-note">A month at a glance, each day carrying its risk.</p>
          </div>
        </div>
        <div className="ds-comps">
          <div className="label">Core components</div>
          <div className="row-c app" data-product="">
            <span className="btn btn-ink">Save tour</span>
            <span className="btn btn-ghost">Edit inputs</span>
            <span className="mini-btn"><Icon name="plus" />Follow this date</span>
            <span className="counter crit">Conflicts<b>9</b></span>
            <div className="seg"><span className="on">Rock</span><span>Alternative</span><span>Pop</span></div>
            <div className="time"><b><Icon name="minus" /></b><span>20:00</span><b><Icon name="plus" /></b></div>
          </div>
        </div>
      </section>
  );
}
