import { useId, type ReactNode } from "react";
import { FILMS, STILLS } from "@/content/case-studies/cyvore-new";
import { Film, Still } from "./media";

/** The reason behind a step: why the first cat changed (Liam, 19 Dec 2026), then why each version made way for the next
 *  (Liam, 18 Dec 2026: show the friction and the resolution of each stage). */
function Why({ lead, children, film }: { lead: string; children: ReactNode; film?: ReactNode }) {
  return (
    <div className={film ? "f why has-film" : "f why"}>
      {film}
      <p className="big"><b>{lead}</b> {children}</p>
    </div>
  );
}

/** The cat Liam was given, then the versions in the order they were made, each followed by why it changed; the mascot lab
 *  in version A's time. */
export function CyvoreNewProcess({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind}>
      <div className="f open cat">
        <h2 id={id} className="title">{title}</h2>
        <h3 className="big"><b>It started with a cat.</b></h3>
        <p className="q">Cyvore gave me the character. I&nbsp;took him further.</p>
        <Still still={STILLS.catSheet} wide={60} className="sheet" />
      </div>
      <div className="f lead"><h3 className="big"><b>Three directions,</b> each a working site.</h3></div>
      <div className="f ver">
        <Film film={FILMS.versionA} />
        <div className="t"><h4 className="big"><b>Playful.</b></h4><p className="q">A pixel cat that walks between the pages.</p></div>
      </div>
      <Why lead="The cat I was given wasn&apos;t memorable enough.">Cyvore wanted a site people remember, and he had a generic, AI&#8209;generated look, closer to a meme.</Why>
      <div className="f dec kept">
        <Film film={FILMS.agents} />
        <h4 className="big"><b>I kept what had a story.</b></h4>
        <p className="q">The kilt, and three identical agents. Only their equipment tells them apart, and ties each one to his part of Cyvore&apos;s product.</p>
      </div>
      <Why lead="Then I simplified him.">Wiz and Charm Security keep their characters minimal, each in its own style. I built mine from pixels, because pixels belong to computers and cyber.</Why>
      <div className="f lab">
        <h4 className="big"><b>A live 3D lab,</b> so Cyvore could choose their mascot.</h4>
        <p className="q">They could see him from every side and try 14 visual styles, with different outfits and glasses.</p>
        <Film film={FILMS.lab} />
      </div>
      <Why lead="A strong site, but the mascot needed more personality.">Cyvore wanted the painted cat back, with trolls to fight and a village to protect.</Why>
      <div className="f ver r">
        <Film film={FILMS.versionB} />
        <div className="t"><h4 className="big"><b>Bold.</b></h4><p className="q">An animated film you scroll through.</p></div>
      </div>
      <Why lead="Memorable, but too much." film={<Film film={FILMS.versionBScroll} />}>Everything moved at once, and people had to explore to find anything. So I kept the characters and calmed the rest.</Why>
      <div className="f ver r">
        <Film film={FILMS.versionC} />
        <div className="t"><h4 className="big"><b>Calm.</b></h4><p className="q">Built around search, from Cyvore&apos;s own guide.</p></div>
      </div>
      <Why lead="The structure held. The look didn&apos;t.">It was clear, but not unique enough to be remembered.</Why>
    </section>
  );
}
