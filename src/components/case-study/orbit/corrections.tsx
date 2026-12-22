import type { ChallengeExample } from "@/lib/case-studies/types";

/** The challenge's three corrections (Liam, 22 Dec 2026: the AI process in one short part): what the AI got wrong, and
 *  what changed so it can't happen again. */
export function OrbitCorrections({ examples = [] }: { index: number; examples?: readonly ChallengeExample[] }) {
  return (
    <ul role="list" className="cor">
      {examples.map((e) => (
        <li key={e.id}><h4>{e.title}</h4><p>{e.happened}</p><p>{e.fix}</p></li>
      ))}
    </ul>
  );
}
