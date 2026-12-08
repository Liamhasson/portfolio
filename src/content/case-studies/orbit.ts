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
    timeline: "12 Nov to 5 Dec 2026",
    team: "Solo, with Claude Code",
    tools: ORBIT_TOOLS,
    type: "Personal project",
  },
  // Round 5 (Liam, 6 Dec 2026: the challenges are the build's and the ideation's, not UI fixes; copy approved that day):
  // two challenges. The studio: strong at research, slow and costly in the build, so he took design and build out of
  // it. Keeping AI on the plan, with three examples: the spheres glued in place by a fix in one screen (17 Nov, 2f65bb6,
  // the reason the lab became his source of truth); the first competitor grid saying Knowunity ignores the test date (it
  // has an exam-date plan; every claim checked against an official source since 26 Nov); and the answer gone after
  // 1.3 s, 8 of 8 testers unsure (fixed in the usability round, f3f87ea).
  challenges: [
    {
      kind: "engineering",
      title: "The AI studio stalled at the build.",
      story: "Its agents were strong at research. In the build they were slow and costly, and each screen took many rounds. I moved design and build out of the studio: one agent, with my review after every part.",
    },
    {
      kind: "design",
      title: "Keeping AI on the plan.",
      story: "With each new part, the AI made its own calls, even on things the plan had already settled. I let it decide what's objectively right and keep every decision in sight.",
      examples: [
        { id: "bounce", title: "Orbit lost his bounce.", happened: "A fix in one screen glued his spheres in place.", fix: "Every move is now tuned in his lab first." },
        { id: "facts", title: "Strong research, wrong facts.", happened: "The first comparison got Knowunity wrong.", fix: "Every claim now links to its source." },
        { id: "answer", title: "A basic answer state got skipped.", happened: "The answer vanished after 1.3 s, and 8 of 8 testers weren't sure if they were right.", fix: "Right answers now turn green and wait." },
      ],
    },
  ],
  outcome: {
    // Liam, 8 Dec 2026: "rephrase the last section, the impact section, to ... outcome ... because there was no impact"
    title: "Outcome",
    lines: [
      "A working app you can open today.",
      "8 of 8 simulated testers finished all 6 tasks without a hint. Testing turned up three issues, all fixed the same day.",
    ],
    link: { href: ORBIT_PREVIEW_URL, label: "Try Orbit" },
  },
  // Placeholder until Task 10: the board's composed frame (the lean phone on Today, Orbit calm beside it), 2× of its 728 × 560 peek.
  peek: { src: "/case-studies/orbit/peek.jpg", alt: "Orbit beside a phone showing the app's Today screen", width: 1456, height: 1120 },
  screenCap: 14,
  // Measured at 1440 x 900 on the finished round 5 (6 Dec 2026): the page is 13.07 screens. Problem 1.0, Solution 3.04;
  // supporting is Character 2.55 (its board now shows the personalities and looks that were dropped), Personalization 1.10
  // and How it was built 0.99; Challenges 1.11, Impact 0.76. 8 Dec 2026: the problem statement got a screen of its own
  // (1.0), then the two numbers and Competitor analysis (1.14), so problem 2.1.
  budget: { hero: 1.0, atAGlance: 0.3, problem: 2.1, signature: 3.1, supporting: 4.6, challenges: 1.1, outcome: 0.8, next: 0.7 },
};
