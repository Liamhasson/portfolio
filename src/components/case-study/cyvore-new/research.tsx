import { useId } from "react";
import { STILLS } from "@/content/case-studies/cyvore-new";
import { Still } from "./media";

/** Three findings. Charm Security: Liam, 18 Dec 2026, a big influence on the character Cyvore wanted. */
export function CyvoreNewResearch({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind}>
      <div className="f open">
        <h2 id={id} className="title">{title}</h2>
        <h3 className="big"><b>Optimism,</b> not fear.</h3>
        <p className="q">We looked to Wiz, and to Huskeys, the brand Cyvore aspires to.</p>
        <div className="refs">
          <Still still={STILLS.wiz} wide={52} />
          <Still still={STILLS.huskeys} wide={44} />
        </div>
      </div>
      <div className="f ver r">
        <Still still={STILLS.charm} wide={60} className="charm" />
        <div className="t">
          <h3 className="big"><b>A character</b> people remember.</h3>
          <p className="q">Charm Security was a big influence on the mascot Cyvore wanted.</p>
        </div>
      </div>
      <div className="f aud">
        <h3 className="big"><b>Two</b> audiences.</h3>
        <p className="q">Investors, expected to be most of the visitors, and CISOs, the security leads who judge the product.</p>
      </div>
    </section>
  );
}
