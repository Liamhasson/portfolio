import type { CaseStudy } from "@/lib/case-studies/types";

/** The public preview of the app (checked 5 Dec 2026: 200, no login). */
export const ORBIT_PREVIEW_URL = "https://orbit-git-studio-learning-app-liamhasson-2414s-projects.vercel.app";
/** Try Orbit opens the first question of the history class, so a visitor is learning at once (Liam, 22 Dec 2026). */
export const ORBIT_TRY_URL = `${ORBIT_PREVIEW_URL}/?screen=guess`;

/** Tools: only what the Orbit repo proves (ruling R2, 5 Dec 2026). Liam confirmed 6 Dec 2026: no Figma; "HTML Canvas" so it
 *  can't be read as Canva (the sketches and the character are drawn on the browser's canvas). */
export const ORBIT_TOOLS = ["Claude Code", "JavaScript", "HTML Canvas"] as const;

/** Orbit, from the approved board (docs/prototypes/orbit-mockups.html, 5 Dec 2026); where it differs from the spec, the board wins. */
export const orbit: CaseStudy = {
  slug: "orbit",
  title: "Orbit",
  descriptor: "Mobile app · Product design",
  line: "Every class in Orbit is built on how people really learn.",
  liveUrl: ORBIT_TRY_URL,
  liveLabel: "Try Orbit",
  atAGlance: {
    role: "Product design, character & motion",
    timeline: "12 Nov to 22 Dec 2026",
    team: "Solo, with Claude Code",
    tools: ORBIT_TOOLS,
    type: "Personal project",
  },
  // 22 Dec 2026 (Liam: the AI process shrinks to one short part): one challenge, with its three real examples: the
  // spheres glued in place by a fix in one screen (17 Nov, 2f65bb6), the first comparison getting Knowunity wrong, and the
  // answer gone after 1.3 s (fixed in the usability round, f3f87ea). The design challenges are told in the journey.
  oneChallenge: true,
  challenges: [
    {
      kind: "design",
      title: "Keeping AI on the plan.",
      story: "I designed Orbit in code, with Claude writing it while I directed and reviewed every part. With each new part it made its own calls, even on things the plan had already settled. So I let it decide what's objectively right, and every design decision comes to me.",
      examples: [
        { id: "bounce", title: "Orbit lost his bounce.", happened: "A fix in one screen glued his spheres in place.", fix: "Every move is now tuned in his own lab first." },
        { id: "facts", title: "Strong research, wrong facts.", happened: "The first comparison got Knowunity wrong.", fix: "Every claim now links to its source." },
        { id: "answer", title: "A basic answer state got skipped.", happened: "The answer vanished after 1.3 seconds, too fast to read.", fix: "Right answers now stay green while the class moves on." },
      ],
    },
  ],
  outcome: {
    // Liam, 8 Dec 2026: "rephrase the last section, the impact section, to ... outcome ... because there was no impact"
    title: "Outcome",
    lines: [
      "A working prototype you can open on your phone today.",
      "I tested it with 8 AI agents playing learners through set tasks. No real users yet.",
    ],
    link: { href: ORBIT_TRY_URL, label: "Try Orbit" },
  },
  // the hero film's last picture (22 Dec 2026), so the way in from other pages shows the app as it looks now
  peek: { src: "/case-studies/orbit/peek-film.jpg", alt: "Orbit smiling in front of Magna Carta, its seal stamped with a crown", width: 1456, height: 1120 },
  screenCap: 13,
  // Measured at 1440 x 900 on the journey version (22 Dec 2026).
  budget: { hero: 1.0, atAGlance: 0.3, problem: 0.95, signature: 4.65, supporting: 3.5, challenges: 0.8, outcome: 0.9, next: 0.7 },
};
