import type { CaseStudy } from "@/lib/case-studies/types";

/** The public preview of the app (checked 5 Dec 2026: 200, no login). */
export const ORBIT_PREVIEW_URL = "https://orbit-git-studio-learning-app-liamhasson-2414s-projects.vercel.app";

/** Tools: only what the Orbit repo proves (ruling R2, 5 Dec 2026; the board named none). One line to change once Liam confirms. */
export const ORBIT_TOOLS = ["Claude Code", "JavaScript", "Canvas"] as const;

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
  // Trimmed for round 3 (Challenges at most 60 of Liam's words; the titles and labels aren't counted). The facts as the
  // board has them: the answer gone after 1.3 s, 8 of 8 unsure; the right answer in one place in all five questions, 3 of
  // 8 noticed; 8 of 8 looked for Next below the screen in Practice.
  challenges: [
    {
      kind: "user",
      title: "Was I right?",
      happened: "The answer vanished in 1.3 s. 8 of 8 weren't sure.",
      did: "It turns green and waits.",
      changed: "Every answer waits for them.",
    },
    {
      kind: "user",
      title: "The answer was always in one place",
      happened: "Same spot in all five questions. 3 of 8 noticed.",
      did: "Shuffled the answers.",
      changed: "Only the content to learn.",
    },
    {
      kind: "user",
      title: "Where's Next?",
      happened: "In Practice, 8 of 8 looked below the screen.",
      did: "Next stays on screen.",
      changed: "No more hunting for it.",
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
  // Measured at 1440 x 900 on the finished round 3 (6 Dec 2026): the page is 13.9 screens. Supporting is Character 1.86,
  // Business 0.94 and How it was built 0.89; Impact grew with its three classes.
  budget: { hero: 1.5, atAGlance: 0.3, problem: 1.45, signature: 3.7, supporting: 3.7, challenges: 1.25, outcome: 1.3, next: 0.7 },
};
