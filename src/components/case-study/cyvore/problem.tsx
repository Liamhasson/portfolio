import { useId } from "react";
import { FILMS } from "@/content/case-studies/cyvore";
import { Film } from "./media";

/** The one block of context, beside the site it talks about (filmed as it was online on 18 Dec 2026; Liam didn't design it). */
export function CyvoreProblem({ kind, title }: { kind: "problem"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f ver r prob">
      <Film film={FILMS.oldSite} />
      <div className="t">
        <h2 id={id} className="title">{title}</h2>
        <h3 className="big"><b>Cyvore&rsquo;s website</b> was hard to remember.</h3>
        <p className="q">Cyvore protects companies from scams that arrive by email, chat and calls. Its old website felt dark and serious, like a detective story. They wanted one that people would remember.</p>
      </div>
    </section>
  );
}
