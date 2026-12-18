import { useId } from "react";
import { FILMS } from "@/content/case-studies/cyvore-new";
import { Film } from "./media";

/** The site the problem statement talks about, filmed as it was online on 18 Dec 2026 (Liam: include it). */
export function CyvoreNewBefore({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f before">
      <Film film={FILMS.oldSite} />
      <div className="cap">
        <h2 id={id} className="big"><b>{title}.</b></h2>
        <p className="q">Dark, serious, and told as a detective story.</p>
      </div>
    </section>
  );
}
