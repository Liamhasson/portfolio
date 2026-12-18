import { useId } from "react";
import { FILMS } from "@/content/case-studies/cyvore-new";
import { Film } from "./media";

/** After the approval, the same style on Cyvore's second product. */
export function CyvoreNewScanMySms() {
  const id = useId();
  return (
    <section aria-labelledby={id} className="f ver r sms">
      <Film film={FILMS.sms} />
      <div className="t">
        <h2 id={id} className="title">Scan My SMS</h2>
        <p className="big"><b>The same style,</b> on a second product.</p>
        <p className="q">Cyvore&apos;s free tool for checking suspicious messages, in English and Hebrew.</p>
      </div>
    </section>
  );
}
