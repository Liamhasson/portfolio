import { useId } from "react";
import { InUse } from "../in-use";

/** After the approval, the same style on Cyvore's second product. */
export function CyvoreScanMySms() {
  const id = useId();
  return (
    <section id="scan-my-sms" aria-labelledby={id} className="f ver r sms">
      <InUse className="v" src="/case-studies/cyvore-new/in-use-kitchen-2.jpg" shape="16 / 10" at={60} atPhone={78} shapePhone="1 / 1" wide="60vw"
        alt="A man at his kitchen table with a text message about a parcel on his phone. On his laptop, Scan My SMS says: This link is a scam" />
      <div className="t">
        <h2 id={id} className="title">Scan My SMS</h2>
        <p className="big"><b>The same style,</b> on a second product.</p>
        <p className="q">Cyvore&rsquo;s free tool for checking suspicious messages, in English and Hebrew.</p>
      </div>
    </section>
  );
}
