import type { CaseStudy } from "@/lib/case-studies/types";
import { STANDARD_BUDGET } from "@/lib/case-studies/budget";

export const pulse: CaseStudy = {
  slug: "pulse",
  title: "Pulse",
  descriptor: "Fitness app",
  line: "A fitness app prototype that starts with your goal, tested twice with people.",
  atAGlance: {
    role: "UX design, research and branding",
    timeline: "Dec 2025 – Feb 2026",
    team: "Solo, with a CareerFoundry mentor",
    tools: ["Figma", "Figma MCP", "Claude Code"],
    type: "CareerFoundry final project · prototype",
  },
  challengesIntro: "Six people tested the first version, and three things changed.",
  challenges: [
    {
      kind: "user",
      title: "People took the Injury Log as medical advice.",
      story: "I designed a place to track injuries. In the first test, 4 of 6 people read its results as medical advice, and a fitness app can’t carry that.",
      lesson: "So it became the Training Log: your progress, never a diagnosis.",
    },
    {
      kind: "user",
      title: "People wanted to start with their goal.",
      story: "5 of 6 testers expected onboarding to ask what they were training for.",
      lesson: "So the goal comes first now, and the weekly plan is designed around it.",
    },
    {
      kind: "user",
      title: "People thought their fitness challenges were public.",
      story: "Testers thought other people could see their challenges. They’re private.",
      lesson: "So each feature now introduces itself in one screen.",
    },
  ],
  outcome: {
    lines: [
      "In round two, 6 of 6 finished every task.",
      "A tested prototype. Round two mixed people who had seen it before and people who hadn’t.",
    ],
  },
  peek: { src: "/case-studies/pulse/peek.jpg", alt: "Pulse’s first onboarding screen", width: 600, height: 1300 },
  budget: STANDARD_BUDGET,
};
