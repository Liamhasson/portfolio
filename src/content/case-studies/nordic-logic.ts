import type { CaseStudy } from "@/lib/case-studies/types";
import { STANDARD_BUDGET } from "@/lib/case-studies/budget";

/** Rebuilt from the storyboard (Liam, 31 Dec 2026). Facts checked on the live site and on LateShipment's own pages on
 *  2026-10-13 (spec: docs/superpowers/specs/2026-10-13-nordic-logic-case-study-design.md). */
export const nordicLogic: CaseStudy = {
  slug: "nordic-logic",
  title: "Nordic Logic",
  descriptor: "B2B website & client portal",
  line: "The launch of a startup that wins back what parcel carriers overcharge.",
  liveUrl: "https://nordic-logic.vercel.app",
  atAGlance: {
    role: "Brand, product and web design, and build",
    timeline: "Aug – Dec 2026, 30\u00a0days\u00a0of\u00a0work",
    team: "Solo, with the founder",
    tools: ["Figma", "Figma MCP", "Claude Code", "Next.js", "three.js", "Vercel", "PostHog"],
  },
  // Told once each, here and not above as well (Liam, 30 Dec 2026). Every other challenge became a line where it belongs.
  challenges: [
    {
      kind: "stakeholder",
      title: "A buyer could disprove the comparison in ten minutes.",
      story:
        "I showed the founder what the closest competitor’s own pages say, and we agreed the two fees are the same. The next idea was to compare only against firms that charge more. I pushed back, because a buyer could find the missing one in ten minutes, and then doubt everything else on the site.",
      lesson: "So the price claim went, and we sold what’s really different.",
    },
    {
      kind: "design",
      title: "There was no real rate to show, so the site shows a range.",
      story:
        "The savings calculator needed a recovery rate, and a new company has no finished recovery to take one from. The AI gave me one. I asked where it came from, and it had made it up. Published rates run from 1% to 20%, and they come from companies selling the service.",
      lesson: "The site uses a low range, 1–3%, and calls it an estimate.",
    },
  ],
  outcome: {
    lines: ["Live about three weeks after the brief.", "A buyer can check everything it sells: a free first audit, a stated fee, and one person on every dispute."],
    link: { href: "https://nordic-logic.vercel.app", label: "Visit site" },
  },
  peek: { src: "/case-studies/nordic-logic/peek-home.jpg", alt: "Nordic Logic’s home page: Your carriers owe you, No setup fee, over the client portal’s overview", width: 1200, height: 922 },
  // SCREENS
  screenCap: 12.6,
  budget: { ...STANDARD_BUDGET, hero: 1.65, atAGlance: 0.3, problem: 0.9, signature: 2.2, supporting: 3.6, challenges: 1.7, outcome: 1.4 },
};
