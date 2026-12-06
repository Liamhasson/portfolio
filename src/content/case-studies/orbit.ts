import type { CaseStudy } from "@/lib/case-studies/types";

/** The public preview of the app (checked 5 Dec 2026: 200, no login). */
export const ORBIT_PREVIEW_URL = "https://orbit-git-studio-learning-app-liamhasson-2414s-projects.vercel.app";

/** Tools: only what the Orbit repo proves (ruling R2, 5 Dec 2026). Liam confirmed 6 Dec 2026: no Figma; "HTML Canvas" so it
 *  can't be read as Canva (the sketches and the character are drawn on the browser's canvas). */
export const ORBIT_TOOLS = ["Claude Code", "JavaScript", "HTML Canvas"] as const;

/** Orbit, from the approved board (docs/prototypes/orbit-mockups.html, 5 Dec 2026); where it differs from the spec, the board wins. */
export const orbit: CaseStudy = {
  slug: "orbit",
  title: "Orbit",
  descriptor: "Mobile app · Product design",
  line: "Every class in Orbit is built on how people really learn.",
  liveUrl: ORBIT_PREVIEW_URL,
  liveLabel: "Try Orbit",
  atAGlance: {
    role: "Product design, character & motion",
    timeline: "Nov 2026 – ongoing",
    team: "Solo, with Claude Code",
    tools: ORBIT_TOOLS,
    type: "Personal project",
  },
  challengesIntro: "8 simulated testers tried the real build at phone size.",
  // Round 4 (Liam: told from the users' side, each a visual before and after with a short note; draft approved 6 Dec
  // 2026). The facts: the answer gone after 1.3 s, 8 of 8 unsure; the right answer in the middle in all five class
  // questions (the class file at ac77883), 3 of 8 noticed; in Practice, Next under the screen's edge, 8 of 8 looked for it.
  challenges: [
    {
      kind: "user",
      title: "Users didn't know if they were right.",
      before: "The answer vanished after 1.3 s. 8 of 8 weren't sure.",
      after: "Now it turns green and waits.",
    },
    {
      kind: "user",
      title: "Users could guess without reading.",
      before: "The right answer was always in the middle. 3 of 8 noticed.",
      after: "Now the order changes every time.",
    },
    {
      kind: "user",
      title: "Users couldn't find Next.",
      before: "Next sat under the screen's edge. 8 of 8 looked for it.",
      after: "Now Next comes on screen.",
    },
  ],
  outcome: {
    lines: [
      "A working app you can open today.",
      "8 of 8 simulated testers finished all 6 tasks without a hint. The three issues above were fixed the same day.",
    ],
    link: { href: ORBIT_PREVIEW_URL, label: "Try Orbit" },
  },
  // Placeholder until Task 10: the board's composed frame (the lean phone on Today, Orbit calm beside it), 2× of its 728 × 560 peek.
  peek: { src: "/case-studies/orbit/peek.jpg", alt: "Orbit beside a phone showing the app's Today screen", width: 1456, height: 1120 },
  screenCap: 14,
  // Measured at 1440 x 900 on the finished round 5 (6 Dec 2026): the page is 13.07 screens. Problem 1.0, Solution 3.04;
  // supporting is Character 2.55 (its board now shows the personalities and looks that were dropped), Personalization 1.10
  // and How it was built 0.99; Challenges 1.11, Impact 0.76.
  budget: { hero: 1.5, atAGlance: 0.3, problem: 1.0, signature: 3.1, supporting: 4.6, challenges: 1.1, outcome: 0.8, next: 0.7 },
};
