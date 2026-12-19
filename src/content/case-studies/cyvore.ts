import type { CaseStudy, Media } from "@/lib/case-studies/types";

/** The media keep the folder they went live in: browsers hold the older study's files (its peek.jpg) for a day. */
const BASE = "/case-studies/cyvore-new";
const still = (name: string, width: number, height: number, alt: string): Media => ({ src: `${BASE}/${name}.jpg`, width, height, alt });
const film = (name: string, width: number, height: number, alt: string): Media & { poster: string } => ({ src: `${BASE}/${name}.mp4`, poster: `${BASE}/${name}.jpg`, width, height, alt });

/** Filmed from the real pages, without client logo rows or people's names and photos. */
export const FILMS = {
  hero: film("hero", 1920, 1200, "The approved homepage: a pixel-art cat chases the cursor, then catches a fake caller on the screen"),
  oldSite: film("old-site", 1440, 900, "Cyvore's website before the project: a detective under a street lamp in the rain, on a dark purple page"),
  versionA: film("version-a", 1440, 900, "The first version: a 3D pixel cat on a cream page, walking on as the page changes"),
  agents: film("agents", 1920, 800, "Three identical pixel cats in kilts, until each takes his own equipment: a magnifying glass, a notepad and night-vision goggles"),
  lab: film("lab", 1600, 1000, "The mascot lab: the cat turns, then changes style, outfit and glasses as the controls are clicked"),
  versionB: film("version-b", 1280, 800, "The second version: a painted village gate, then trolls planning around a map"),
  versionC: film("version-c", 1280, 800, "The third version scrolling: channels, the three agents and a case"),
  versionBScroll: film("version-b-scroll", 1120, 700, "The second version scrolled from start to end, through all its scenes"),
  whole: film("whole", 1600, 1000, "The approved homepage scrolled from top to bottom, stopping at each section while its animation plays, ending on the cat chasing villains away and going back to sleep"),
  console: film("console", 1440, 800, "Cyvore's console inside a pixel-art monitor, its cases opened one by one"),
  rooms: film("rooms", 1440, 900, "The cat runs from room to room as the pages change"),
  sms: film("scan-my-sms", 1440, 900, "Scan My SMS: a message is pasted, scanned and found to be a scam"),
} as const;

export const STILLS = {
  wiz: still("wiz-home", 1600, 940, "The Wiz homepage, with a light drawing of a padlock in a cloud"),
  huskeys: still("huskeys-home", 1600, 940, "The Huskeys homepage, with its husky mascot as a detective on a television"),
  charm: still("charm", 1600, 848, "The Charm Security homepage: small hooded characters with lanterns on a path through a purple forest"),
  catSheet: still("cat-sheet", 1536, 1024, "The character sheet Cyvore gave me: an orange cat in a vest and a red kilt, from every side"),
  stillPicture: still("still-picture", 1600, 938, "The still picture from Cyvore's team: a homepage in pixel art, with an orange cat and a black cat on a video call"),
  assetsCharlie: { src: `${BASE}/assets-charlie.png`, width: 1520, height: 944, alt: "The orange cat as Cyvore's team sent him, frame by frame: running, jumping and grooming" },
  assetsVillains: { src: `${BASE}/assets-villains.png`, width: 1780, height: 902, alt: "The villain cats as Cyvore's team sent them: hacker, boss, scientist, business cat, ninja and bot cat, and one pouncing" },
} as const;

/** The problem statement (Orbit's five-part template), one entry per part: the words in front, its key words, the rest.
 *  Liam, 18 Dec 2026: measured by engagement; the demo requests are the whole team's. */
export const PROBLEM_STATEMENT = [
  { lead: "", key: "Investors and CISOs", rest: " are looking for a security company they can trust, " },
  { lead: "but Cyvore's website was ", key: "hard to remember", rest: ", " },
  { lead: "because the brand felt ", key: "serious and scary", rest: ". " },
  { lead: "This leads to visitors who ", key: "leave without seeing what makes Cyvore different", rest: ", " },
  { lead: "which we expect to measure by ", key: "how visitors engage with the site", rest: ", alongside the demo requests the whole team works for." },
] as const;

export const cyvore: CaseStudy = {
  slug: "cyvore",
  title: "Cyvore",
  descriptor: "Web and brand design",
  line: "A cybersecurity website made to be remembered.",
  atAGlance: {
    role: "Web and brand designer, design and build",
    timeline: "Nov – Dec 2026",
    team: "With Cyvore's team",
    tools: ["Figma", "Claude Code", "three.js", "Pen", "Vercel"],
  },
  // Chosen by Liam (18 Dec 2026). "Memorable, but easy to use" is told in the Process, between the second and third version.
  oneChallenge: true,
  challenges: [
    {
      kind: "stakeholder",
      title: "Two directions from one company.",
      key: "Two directions",
      story: "Two people at Cyvore were steering the site in different directions without realising it. I asked each of them who it was for.",
      lesson: "Then I brought everyone into one call to settle it.",
    },
  ],
  outcome: {
    title: "Outcome",
    lines: ["Approved by Cyvore on 15 December 2026.", "Handed over as code, with a guide for their developer."],
    quote: { text: "Looks good, everyone's happy … it's fire.", name: "Business development manager", title: "Cyvore" },
  },
  peek: { src: `${BASE}/peek.jpg`, alt: "The approved Cyvore homepage: a pixel-art cat at a desk, watching a caller on the screen", width: 1456, height: 1120 },
  // measured at 1440 × 900 (19 Dec 2026); the turning point counts with the solution, Scan My SMS with the outcome
  screenCap: 21.2,
  budget: { hero: 1.3, atAGlance: 0.2, problem: 2.1, signature: 4.5, supporting: 9.8, challenges: 0.9, outcome: 1.7, next: 0.7 },
};
