import { useId } from "react";
import { BuildStrip } from "./build-strip";

/* Board 07 · How it was built (round 3, round 4): the line, the studio story in the board's words, then the proof side by
   side, half and half, the same shape: the AI studio's Live build page, the app running beside the map of flows the team
   built (Liam picked it from four studio shots, 6 Dec 2026), and Orbit's character lab, moving (orbit-clip.mjs lab). The
   lab is a tool, not the app, so it sits in the same plain window as the studio, never in the phone. Under the words, the
   app repo's counts at the snapshot's commit (2cd7e37, 5 Dec 2026; the board's 237 was an earlier count, re-counted at
   build as the board asked). */

/* Round 5 (Liam, 7 Dec 2026): Orbit was an experiment in building a whole app in code, with no Figma or Framer, so this
   board shows how: the line, the story in his voice (mytone.md: plain, joined with because and so, Claude as a
   process), the 3½ weeks as a pencil strip of the repo's own days (build-strip.tsx), then his two tools with what each
   did. The studio's stall is Challenge 01's story, so it isn't told twice.
   Round 6 (Liam, 8 Dec 2026): the lab moved to Character, live, so the studio's picture stands here alone, and it's
   now its team at work on the research and the first build (Liam picked it from three studio views). */
/* Round 7 (Liam, 8 Dec 2026, his answer to "what should someone come away knowing about how you built Orbit?"): Orbit
   was his experiment in an agentic workflow for making a product end to end; the system and design are built in code and
   ready to hand over to developers (so never "no handoff"); he stayed off Figma and design-only tools because code gives
   him the creative freedom where his creativity has the most impact; and for the learner, an app grounded only in
   research and proven teaching methods, delivered as a world of sketches. His words, approved that day. */
export const BUILT_LINE = "Orbit was my experiment in making a whole product with agents, from the first idea to a working app.";
export const BUILT_STORY =
  "I designed the whole system and every screen in code, so it's all ready to hand over to developers. I stayed away from Figma and other design-only tools because working in code gives me a creative freedom they can't, and that's where my creativity has the most impact. Claude wrote the code while I directed and reviewed every part.";
export const BUILT_LEARNER =
  "For the learner, Orbit is a learning app grounded only in research and teaching methods that are proven to help people learn. Every class plays out as one world of sketches that never ends, which shows what they're learning in a way that's mesmerizing without being overwhelming.";
/** The app repo at the snapshot's commit: `git rev-list --count 2cd7e37` and its test files (tests/, *.test.*). */
export const BUILT_REPO = { commits: 218, testFiles: 68, at: "at the 5 Dec build" } as const;
export const BUILT_LABELS = {
  studio: { k: "My AI studio", line: "Its agents ran the research and the first design directions from 16 to 21 November." },
} as const;
/** The studio's team on Orbit at work (Liam, 8 Dec 2026: "the team ... in action"): its own Agents table as it stood at
 *  08:01 on 17 Nov 2026, when the lead had just handed out the first three jobs. It's the dashboard's own data cut to the
 *  events up to that minute, with its clock set to it, so every status and job is the one it showed then; only Agent,
 *  Status and Doing now are kept, since the other columns are today's totals. On a phone the same moment at the
 *  dashboard's own narrow layout, Agent and Status only (it drops Doing now there), so its words stay readable. */
export const BUILT_STUDIO_SHOT = {
  src: "/case-studies/orbit/built/studio-team.webp", width: 1600, height: 615,
  phone: { src: "/case-studies/orbit/built/studio-team-phone.webp", width: 1056, height: 916 },
  alt: "The AI studio's team on Orbit at 8:01 on 17 November: the Team Lead, Researcher, Product Designer and Developer all working at once. The Researcher is verifying the citizenship-test countries and the handbook's terms, the Product Designer is writing the spec for the picker, home and the UK class, and the Developer is working out the saved state.",
} as const;

export function OrbitBuilt({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className="f built">
      <div className="bt">
        <div className="bt-text">
          <h2 id={id} className="title">{title}</h2>
          <p className="display">{BUILT_LINE}</p>
          <div className="studio">
            <p>{BUILT_STORY}</p>
            <p>{BUILT_LEARNER}</p>
          </div>
          <p className="repo label">
            <span><b>{BUILT_REPO.commits}</b> commits</span>
            <span><b>{BUILT_REPO.testFiles}</b> test files</span>
            <span>{BUILT_REPO.at}</span>
          </p>
        </div>
        <BuildStrip />
        <div className="bt-one">
          <figure className="bt-shot">
            {/* eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy, like the board's sketches */}
            <img className="only-d" src={BUILT_STUDIO_SHOT.src} alt={BUILT_STUDIO_SHOT.alt} width={BUILT_STUDIO_SHOT.width} height={BUILT_STUDIO_SHOT.height} loading="lazy" decoding="async" />
            {/* eslint-disable-next-line @next/next/no-img-element -- the same moment, narrow, for a phone */}
            <img className="only-m bt-phone" src={BUILT_STUDIO_SHOT.phone.src} alt={BUILT_STUDIO_SHOT.alt} width={BUILT_STUDIO_SHOT.phone.width} height={BUILT_STUDIO_SHOT.phone.height} loading="lazy" decoding="async" />
            <figcaption><span className="label">{BUILT_LABELS.studio.k}</span><span className="bt-line">{BUILT_LABELS.studio.line}</span></figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
