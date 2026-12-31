import type { CaseStudy } from "@/lib/case-studies/types";

/** The app's own address (Liam, 23 Dec 2026): the live app's branch, studio/learning-app, on Vercel. Open to anyone, no login. */
export const ORBIT_PREVIEW_URL = "https://orbit.liamhasson.com";
/** Try Orbit opens the app's first screen every time, also for someone who has used Orbit before (Liam, 23 Dec 2026; it was the
 *  history class's first question). The app keeps nothing from a ?screen= link, so a visitor's own progress is untouched. */
export const ORBIT_TRY_URL = `${ORBIT_PREVIEW_URL}/?screen=welcome`;

/** Tools: only what the Orbit repo proves (ruling R2, 5 Dec 2026). Liam confirmed 6 Dec 2026: no Figma; "HTML Canvas" so it
 *  can't be read as Canva (the sketches and the character are drawn on the browser's canvas). */
export const ORBIT_TOOLS = ["Claude Code", "JavaScript", "HTML Canvas"] as const;

/** Orbit, from the approved board (docs/prototypes/orbit-mockups.html, 5 Dec 2026); where it differs from the spec, the board wins. */
export const orbit: CaseStudy = {
  slug: "orbit",
  title: "Orbit",
  descriptor: "Mobile app · Product design",
  line: "A study app that helps you understand the answers, not memorize them.",
  liveUrl: ORBIT_TRY_URL,
  liveLabel: "Try Orbit",
  atAGlance: {
    role: "Product design, character, motion and build",
    timeline: "Nov – Dec 2026, 20\u00a0days\u00a0of\u00a0work",
    team: "Solo, with Claude Code",
    tools: ORBIT_TOOLS,
    type: "Personal project",
  },
  // Three that any team teaching on a phone has too (Liam, 22 Dec 2026). The storyboard of 31 Dec 2026: what was "the hardest
  // decision" is told here, once, beside its screens, and keeping AI on the design system moved to Design system.
  // "could": the app has no AI of its own (Liam's words, 30 Dec 2026).
  challenges: [
    {
      kind: "design",
      title: "A real lesson had to fit on a phone.",
      story: "Too much text and nobody reads it. Too little and nobody learns. So each picture carries one idea, one line and one Next. When there’s more to say, I draw another picture.",
    },
    {
      kind: "design",
      title: "Help had to stop before the answer.",
      story: "Seeing the answer isn’t the same as understanding it. So the hint stops one step before it. If that isn’t enough, every question in a class has a different one behind it. I stopped at one each, because three or four would have been too much work.",
      lesson: "With its own AI, Orbit could keep finding new ways until you understand.",
    },
    {
      kind: "design",
      title: "A long plan makes people feel behind.",
      story: "A month of classes is a long list. So the path turns like a wheel. It opens on the next step, the closest and the biggest, and one tap brings you back to it.",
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
  peek: { src: "/case-studies/orbit/peek-ad.jpg", alt: "Orbit smiling among a dragon, a seal and a crown, under the words Ohh, now it makes sense", width: 1456, height: 1120 },
  screenCap: 16,
  // Measured at 1440 x 900 on 31 Dec 2026 (the opening counts with the hero and At a glance).
  budget: { hero: 1.0, atAGlance: 1.05, problem: 1.9, signature: 4.1, supporting: 2.5, challenges: 3.2, outcome: 1.2, next: 0.7 },
};
