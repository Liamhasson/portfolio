import type { CaseStudy } from "@/lib/case-studies/types";
import { STANDARD_BUDGET } from "@/lib/case-studies/budget";

export const eventread: CaseStudy = {
  slug: "eventread",
  title: "Eventread",
  descriptor: "SaaS web app",
  line: "Checks what else is on that night, before a show is booked.",
  liveUrl: "https://eventread.vercel.app",
  liveLabel: "Try it",
  atAGlance: {
    role: "Research, design and build, end to end",
    timeline: "Mar 2026 – ongoing",
    team: "Solo",
    tools: ["Figma", "Figma MCP", "Claude Code", "Next.js", "Vercel", "Ticketmaster", "JamBase", "football-data.org", "Wikidata"],
  },
  challenges: [
    {
      kind: "design",
      title: "Missing data can look like good news.",
      story:
        "Some cities have no listings at all, and a blank calendar looks exactly like a free one. For someone about to pay for a room, a green light nobody checked is the most expensive mistake the product can make. A holiday looks empty too, because the venues are shut.",
      lesson: "So an empty night has three answers, and only one is green.",
    },
    {
      kind: "design",
      title: "A score out of 100 promised more than the formula knows.",
      story:
        "People read an exact number as an exact answer. So I ran the formula on real listings to see how exact it really is, and out of a hundred scores it only ever used 27. “Safe 18” on a tour date also read like a time.",
      lesson: "So I dropped the number for three words, and always name the show behind them.",
    },
  ],
  outcome: {
    lines: ["Live, and built solo.", "Check a city, a date and your room size, free."],
    link: { href: "https://eventread.vercel.app", label: "Try it" },
  },
  peek: { src: "/case-studies/eventread/peek.jpg", alt: "Eventread month view for Berlin, November 2026", width: 2400, height: 1500 },
  // SCREENS
  screenCap: 11,
  budget: { ...STANDARD_BUDGET, hero: 1.0, problem: 0.95, signature: 1.5, supporting: 3.2, challenges: 1.5, outcome: 1.7 },
};
