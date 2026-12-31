import type { CaseStudy } from "@/lib/case-studies/types";
import { STANDARD_BUDGET } from "@/lib/case-studies/budget";

const R = "/case-studies/marni-came";

/** Copy as approved on the board (docs/prototypes/marni-came-mockups.html, Part 2, Liam 2026-10-20); facts from Liam's BA
 *  ("Finding and Branding My Musical Persona", BIMM Berlin, May 2024) and the band's EPK
 *  (spec: docs/superpowers/specs/2026-10-20-marni-came-case-study-design.md). */
export const marniCame: CaseStudy = {
  slug: "marni-came",
  title: "Marni Came",
  descriptor: "Brand identity",
  line: "A Berlin grunge rock band that kept its mistakes, in sound and in brand.",
  atAGlance: {
    role: "Brand identity, art direction, video & web design",
    timeline: "2022 – 2024",
    team: "Band of four · Imri Agmon, co-director (Badehaus)",
    tools: ["Photoshop", "Premiere Pro", "Pro Tools", "Ableton (live shows: lights, playback, click)"],
    type: "Band project, alongside a BA at BIMM Berlin",
    impact: "Reach +74.5%",
  },
  challenges: [
    {
      kind: "user",
      title: "We had three finished songs, and money for one music video.",
      story: "So I posted a snippet of each and let our followers choose. It drew 176 likes and 37 comments, the band’s most-engaged post at the time.",
      lesson: "The debut single was theirs.",
    },
    {
      kind: "design",
      title: "We wanted a live video, and had no camera team.",
      story: "So we brought thirteen cameras to the show and handed a couple to friends in the crowd. Then I edited it.",
      lesson: "The Dopamine live video is filmed partly by its audience.",
    },
  ],
  outcome: {
    title: "Impact",   // the one study with numbers to report
    lines: [
      "Account reach up 74.5% to 4,913 in the three months after the vote post.",
      "386 accounts engaged; 1,043 followers.",
      "Three singles, a music video and a live video.",
      "Played Lido, Badehaus twice and the Emergenza semi-finals.",
    ],
  },
  // the Lido solo at its peak: the next-project peek and the share image (Liam, 2026-10-22)
  peek: { src: `${R}/peek-lido.jpg`, alt: "Liam with his arm up in the spotlight during the guitar solo at Lido, in black and white, film burn from the top left", width: 1440, height: 810 },
  // Brand-book middle (spec §3): 14.8 screens at 1440×900 since its type follows the other studies (31 Dec 2026); Liam let
  // the page grow past the old 14.5 cap (2026-10-21).
  screenCap: 16.5,
  budget: { ...STANDARD_BUDGET, signature: 1, supporting: 8.4, challenges: 1.7, outcome: 1.1 },
};
