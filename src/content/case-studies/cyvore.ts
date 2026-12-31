import type { CaseStudy, Media } from "@/lib/case-studies/types";

/** The media keep the folder they went live in: browsers hold the older study's files (its peek.jpg) for a day. */
const BASE = "/case-studies/cyvore-new";
const film = (name: string, width: number, height: number, alt: string): Media & { poster: string } => ({ src: `${BASE}/${name}.mp4`, poster: `${BASE}/${name}.jpg`, width, height, alt });

/** Filmed from the real pages, without client logo rows or people's names and photos. */
export const FILMS = {
  oldSite: film("old-site", 1440, 900, "Cyvore’s website before the project: a detective under a street lamp in the rain, on a dark purple page"),
  versionA: film("playful", 960, 600, "The first version scrolling: the 3D pixel cat, the numbers, the three agents and the close"),
  lab: film("lab", 1600, 1000, "The mascot lab: the cat turns, then changes style, outfit and glasses as the controls are clicked"),
  versionB: film("bold", 960, 600, "The second version scrolling: a painted village gate, trolls around a map, the agents’ room and a fake caller in the mirror"),
  versionC: film("calm", 960, 600, "The third version scrolling: the gate, the channels, the three agents and a case"),
  whole: film("whole", 1600, 1000, "The approved homepage scrolled from top to bottom, stopping at each section while its animation plays, ending on the cat chasing villains away and going back to sleep"),
  console: film("console", 1440, 800, "Cyvore’s console inside a pixel-art monitor, its cases opened one by one"),
  rooms: film("rooms", 1440, 900, "The cat runs from room to room as the pages change"),
} as const;

/** The three working sites before the approved one, in the order they were made, each with why it made way for the next.
 *  Each film scrolls its whole site from the first moment, all three to the same length (Liam, 30 Dec 2026). */
export const VERSIONS = [
  { name: "Playful.", why: "The mascot needed more personality.", film: FILMS.versionA },
  { name: "Bold.", why: "Memorable, but everything moved at once.", film: FILMS.versionB },
  { name: "Calm.", why: "Easy to use, but not different enough.", film: FILMS.versionC },
] as const;

export const cyvore: CaseStudy = {
  slug: "cyvore",
  title: "Cyvore",
  descriptor: "Web and brand design",
  line: "A cybersecurity website made to be remembered.",
  atAGlance: {
    role: "Web and brand designer, design and build",
    timeline: "Nov – Dec 2026",
    team: "With Cyvore’s CTO, lead developer and business development manager",
    tools: ["Figma", "Claude Code", "three.js", "Pen", "Vercel"],
  },
  // Chosen by Liam (18 Dec 2026); the whole story is told here, and only here (30 Dec 2026, their account). Told so that
  // nobody at Cyvore looks bad.
  oneChallenge: true,
  challenges: [
    {
      kind: "stakeholder",
      title: "Two stakeholders were picturing two different visitors.",
      key: "Two stakeholders",
      story: "Every version came back with a lot of comments. Then I spoke with the lead developer for the first time, and learned that he had a say too. I asked him and the business development manager who the site was for, and got two answers. So I asked the CTO for a meeting of the four of us.",
      lesson: "We agreed to design for the technical people investors rely on. That’s why it’s pixel art.",
    },
  ],
  outcome: {
    title: "Outcome",
    lines: ["Approved, and handed over as code.", "Approved by Cyvore on 15 December 2026, with a guide for their developer.", "My work with Cyvore also helped them close a funding round."],
    quote: { text: "Looks good, everyone’s happy … it’s fire.", name: "Business development manager", title: "Cyvore" },
  },
  peek: { src: `${BASE}/peek.jpg`, alt: "The approved Cyvore homepage: a pixel-art cat at a desk, watching a caller on the screen", width: 1456, height: 1120 },
  // measured at 1440 × 900 (31 Dec 2026, 8.9 screens with the picture as the hero; it was 22.8): Scan My SMS counts as supporting. The first site, for investor meetings,
  // was cut (Liam: it breaks the climax); the funding round is one line in the Outcome, tied to the work, not to this site
  screenCap: 9,
  budget: { hero: 1.0, atAGlance: 0.2, problem: 0.9, signature: 2.1, supporting: 2.6, challenges: 0.9, outcome: 0.5, next: 0.7 },
};
