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
    impact: "8 of 8 simulated testers finished all 6 tasks",
  },
  challengesIntro: "8 simulated testers used the real build at phone size.",
  challenges: [
    {
      kind: "user",
      title: "Was I right?",
      happened: "8 of 8 weren't sure. The answer vanished after 1.3 seconds.",
      did: "A right answer turns green and waits for her Next.",
      changed: "Every class answer waits for her.",
    },
    {
      kind: "user",
      title: "The answer was always in one place",
      happened: "The right answer sat in the same place in all five questions. 3 of 8 noticed.",
      did: "Shuffled the answers.",
      changed: "No pattern to learn instead of the content.",
    },
    {
      kind: "user",
      title: "Where's Next?",
      happened: "In Practice, 8 of 8 looked for Next below the screen.",
      did: "Next stays on screen.",
      changed: "Practice no longer hides its next step.",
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
  budget: { hero: 1.5, atAGlance: 0.3, problem: 1.5, signature: 4, supporting: 4.1, challenges: 1.2, outcome: 0.5, next: 0.7 },
};
