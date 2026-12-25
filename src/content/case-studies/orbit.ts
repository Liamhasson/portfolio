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
  line: "Every class in Orbit is built on how people really learn.",
  liveUrl: ORBIT_TRY_URL,
  liveLabel: "Try Orbit",
  atAGlance: {
    role: "Product design, character & motion",
    timeline: "12 Nov to 25 Dec 2026",
    team: "Solo, with Claude Code",
    tools: ORBIT_TOOLS,
    type: "Personal project",
  },
  // 22 Dec 2026, second round (Liam: "present challenges that a recruiter could identify with ... not just things that were
  // solved that we created in our work"): three that any team teaching on a phone, planning weeks of study or building
  // with AI has too. Each has its visual (challenge-visuals.tsx). 25 Dec 2026 (Liam: "build the case study changes"): a fourth,
  // the help that stops before the answer, and the long plan's story shorter.
  challengeCap: 4,
  challenges: [
    {
      kind: "design",
      title: "Fitting a real lesson on a phone screen.",
      story: "Too much text and nobody reads it. Too little and nobody learns. So each picture carries one idea, one line and one Next. When there's more to say, I draw another picture. The longer explanation waits in Notes. It works the same way for all three tests.",
    },
    {
      kind: "design",
      title: "Helping without giving the answer.",
      story: "Give someone the answer and they learn very little. So the help in Orbit stops one step before it. The formula comes without the numbers. The calculator only does the sum they choose. The last step is always theirs.",
    },
    {
      kind: "design",
      title: "Showing a long plan without overwhelming people.",
      story: "A month of classes is a long list, and a long list makes people feel behind. So the path turns like a wheel. The next step is always the closest and the biggest, within reach of the thumb.",
    },
    {
      kind: "engineering",
      title: "Keeping AI on the design system.",
      story: "Claude wrote the code while I directed and reviewed it. It's fast, and it drifts. It drew the same kind of choice six different ways, and one fix took the life out of how Orbit moves. I kept reminding it, and that wasn't enough. So the rules went into the code: one set of components, one lab where Orbit's movement is decided, and tests that fail when either one slips. The app then grew from 5 classes to 46 on the same design system.",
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
  // Measured at 1440 x 900 on the second round (22 Dec 2026); challenges again on 25 Dec 2026, with the fourth.
  budget: { hero: 1.0, atAGlance: 0.3, problem: 2.1, signature: 3.95, supporting: 2.9, challenges: 3.65, outcome: 1.0, next: 0.7 },
};
