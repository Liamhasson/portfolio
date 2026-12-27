import type { Media } from "@/lib/case-studies/types";

/** Solution (Liam, 22 Dec 2026, second round): the four solutions of the live page, each the answer to a problem other study
 *  apps have (never one we made ourselves), with the research it rests on. The two stronger ones, the exercise and the help
 *  after two wrong answers, took the places of the guess and of Finish the thought (Liam, 27 Dec 2026). Told in the layout they liked: one phone in the
 *  middle, problem and solution on its left, why and its source on its right. Each is a film of the app (bee070b; -v2 of 25 Dec 2026; benches and another at c8bf6e6), in
 *  the app's own phone view at 402 x 874, 60 pictures a second on a stepped clock, with the learner's fingertip drawn in.
 *  `media.poster` is the film's first picture; `still` is the step's own point, for reduced motion. */
export type JourneyId = "ask" | "benches" | "another" | "teach";
export type Research = { line: string; source: string; href: string };
export type JourneyStep = { id: JourneyId; k: string; decision: string; problem: string; why: string; research: Research; media: Media; still: string; voice?: Voice; bars: Bars };
/** The phone's clock and bars are in the film itself. While its screen slides they have to stay: `patch` covers the film's own,
 *  and `ink` is the same ones apart (the app's own drawing of them, js/device.js; light, as all four films are of dark screens). */
export type Bars = { patch: string; ink: string };
/** Orbit's own voice over a step's film: both begin together. */
export type Voice = { src: string; line: string };

const BASE = "/case-studies/orbit/journey";
/** The phone's whole glass, status bar and home bar drawn by the app's own phone view. */
export const JOURNEY_SCREEN = { width: 804, height: 1748 } as const;
const bars = (id: string): Bars => ({ patch: `${BASE}/bars/${id}.webp`, ink: `${BASE}/bars/light.webp` });
const clip = (id: string, alt: string): Media => ({ src: `${BASE}/${id}.mp4`, poster: `${BASE}/${id}-first.webp`, alt, ...JOURNEY_SCREEN });

export const ORBIT_JOURNEY: readonly JourneyStep[] = [
  {
    id: "ask", k: "In the class",
    decision: "A question, one step later.",
    problem: "Test day brings questions they haven't seen.",
    why: "Orbit draws the next moment, then asks about the one before. They have to remember it, not repeat it.",
    // Pan & Rickard (2018): being tested carries over to new questions (d = 0.40), 192 effects
    research: { line: "Practice helps on new questions too.", source: "Pan & Rickard 2018 · meta-analysis, 192\u00a0effects", href: "https://doi.org/10.1037/bul0000151" },
    media: clip("ask-v2", "The army leaves in AD 410: the drawing appears as one line is typed under it. Next brings a question about the moment before, how much of Britain Rome took, and the right answer turns green."),
    still: `${BASE}/ask-v2.webp`, bars: bars("ask-v2"),
    // the recordings the app itself plays, put where the app said them while this film was made. Only this class has them.
    voice: { src: `${BASE}/ask-v2-voice.mp3`, line: "In the UK history class Orbit also says each moment out loud, as a full sentence, so it makes sense with your eyes closed." },
  },
  {
    id: "benches", k: "The exercise",
    decision: "They work it out by hand.",
    problem: "Most practice is tapping an answer.",
    why: "They drag the parties onto their benches. That means using the rule, not spotting it in a list.",
    // Freeman et al. (2014), 225 studies: exam scores rise by 0.47 SD with active learning. University courses, so "inspired by"
    research: { line: "Inspired by research on active learning.", source: "Freeman et al. 2014 · meta-analysis, 225\u00a0studies", href: "https://doi.org/10.1073/pnas.1319030111" },
    media: clip("benches", "Under a drawing of the House of Commons, Orbit asks them to put the parties on their benches. They drag Party A, with most seats, to Government and Party B, the next largest, to Opposition. Both turn green."),
    still: `${BASE}/benches.webp`, bars: bars("benches"),
  },
  {
    id: "another", k: "When they're stuck",
    decision: "Wrong twice? Orbit tries another way.",
    problem: "Get it wrong, and most apps show the answer.",
    why: "Orbit has four ways to help: do it by hand, compare the two, try a smaller question, or see the picture. He picks one from what the question is about, and whether they're guessing.",
    // Van der Kleij, Feskens & Eggen (2015), 40 studies: feedback that explains 0.49, only right or wrong 0.05
    research: { line: "Explaining helps far more than only saying right or wrong.", source: "Van der Kleij et al. 2015 · meta-analysis, 40\u00a0studies", href: "https://doi.org/10.3102/0034654314564881" },
    media: clip("another", "An SAT question: a plumber charges C = 50 + 30h, what is the $50? After two wrong answers Orbit's spheres solve themselves around him like a cube, and he offers another way. They add the hours one by one and see that the $50 was there before the first. Then a different question, about a bike, and they get it right."),
    still: `${BASE}/another.webp`, bars: bars("another"),
  },
  {
    id: "teach", k: "After the class",
    decision: "Teach Orbit. They put him right.",
    problem: "In most study apps, the app does all the explaining.",
    why: "Orbit tells the story back and gets some of it wrong. To correct him, they need to know why it happened.",
    // Kobayashi (2019), 28 studies: teaching after preparing to teach (g = 0.56). Orbit's version is smaller, so "inspired by"
    research: { line: "Inspired by research on learning by teaching.", source: "Kobayashi 2019 · meta-analysis, 28\u00a0studies", href: "https://doi.org/10.1111/jpr.12221" },
    media: clip("teach", "Teach Orbit: he says Rome left because Boudicca beat its army. They answer no, Rome needed its army elsewhere, it turns green, and he thanks them."),
    still: `${BASE}/teach.webp`, bars: bars("teach"),
  },
];
export const RESEARCH_NOTE = "Research on learning, not a test of Orbit.";

/** Challenge 01: whole screens of the app, one from each test round the film in the middle (Liam, 25 Dec 2026: only UK history
 *  showed), and a moment of the class in Notes. */
export const ORBIT_CLASS_FILM = { media: clip("class", "A class: the years count up to 1066, the battle of Hastings draws itself in ink while one line is typed under it, King Harold's crown falls, and Next brings a question."), still: `${BASE}/class.webp` } as const;
export const ORBIT_CLASS_PICTURES = [
  { id: "h03", src: `${BASE}/m-h03.webp`, alt: "789: a Viking ship with an orange dragon head. One line: Vikings start raiding the separate kingdoms." },
  { id: "us", src: `${BASE}/m-us-congress.webp`, alt: "The US citizenship test. Congress: the Capitol over two groups of people and one orange page of law. One line: it has two halves, the Senate and the House. Both must agree." },
  { id: "sat", src: `${BASE}/m-sat-curve.webp`, alt: "The SAT: a rocket's height drawn as a curve, with an orange point where it turns. One line: it climbs for 1 more second. Then it turns." },
  { id: "notes", src: `${BASE}/m-notes-ink.webp`, alt: "Notes, on the light page: the AD 410 card with the same picture as the class and the longer explanation." },
] as const;
/** Challenge 02: the help that stops one step before the answer. */
export const ORBIT_HELP = { media: clip("help", "An SAT question: how high is the kite now? They open the formula, sine = height ÷ string. On the calculator they use 20 and 0.6 from the drawing, it shows 12, and they answer 12 m, which turns green."), still: `${BASE}/help.webp` } as const;
/** Challenge 03: the path. */
export const ORBIT_PATH = { media: clip("path-v2", "Today: scrolling ahead along the path, with Orbit floating beside it. The next step stays orange, and Back to your step brings it to the middle again."), still: `${BASE}/path-v2.webp` } as const;
/** Challenge 04 (Liam, 22 Dec 2026: "AI breaking the design system ... making Orbit's movement not natural"): one row on
 *  two screens that used to be drawn differently (the design system's audit, 21 Dec), and Orbit moving by his lab's rules
 *  (docs/ORBIT.md rule 3, held by tests/sphere-follow.test.js), filmed from the app's own engine
 *  (the rings he rests in turn at nearly their own speed, so that the 11 seconds loop without a seam). */
export const ORBIT_ROWS = [
  { id: "goal", src: `${BASE}/row-pick.webp`, alt: "What are you preparing for? Three rows, each with an icon, a title and a line under it." },
  { id: "country", src: `${BASE}/row-country.webp`, alt: "Which country? The same rows, with the United Kingdom picked in orange." },
] as const;
export const ORBIT_GLIDE = {
  src: `${BASE}/glide.mp4`, poster: `${BASE}/glide.webp`, width: 960, height: 1056,
  alt: "Orbit floats from place to place. His spheres trail behind him, swing a little past and settle.",
} as const;
export const ORBIT_KEPT = { rows: "One row, for every list.", glide: "Orbit's spheres trail behind, then settle. A test checks it." } as const;

/** The small-screen shots: one question on three phones, whole screens at 3x, scaled to 720 px wide. */
export const ORBIT_SIZES = [
  { w: 320, h: 568, src: `${BASE}/guess-320.webp`, width: 720, height: 1278 },
  { w: 375, h: 667, src: `${BASE}/guess-375.webp`, width: 720, height: 1281 },
  { w: 402, h: 874, src: `${BASE}/guess-402.webp`, width: 720, height: 1565 },
] as const;
/** What was measured on those three screens in the app (22 Dec 2026): every answer is 48 px tall, its text 16 px. */
export const ORBIT_ANSWER_PX = { height: 48, text: 16 } as const;

/** An answer's states, cut from the practice screen. */
export const ORBIT_ANSWERS = [
  { k: "Ready", src: `${BASE}/ans-ready.webp`, alt: "An answer waiting: it called its army home from Britain." },
  { k: "Wrong, with a hint", src: `${BASE}/ans-wrong.webp`, alt: "A wrong answer with a cross and a hint in it: It was short of soldiers. Would it send more away?" },
  { k: "Right", src: `${BASE}/ans-right.webp`, alt: "The right answer, green with a tick." },
] as const;

/** The same blocks on the app's two grounds, photographed from its own system page (system.html). */
export const ORBIT_BLOCKS = [
  { id: "light", src: `${BASE}/blocks-light.webp`, alt: "The blocks on the light pages: rows, badges and buttons in cream and orange." },
  { id: "dark", src: `${BASE}/blocks-dark.webp`, alt: "The same blocks in the class: rows, badges and buttons on dark brown." },
] as const;

/** The app's own tokens (theme.css and ds.css at bee070b). */
export const ORBIT_TOKENS = {
  grounds: { light: "#f7cf9e", dark: "#1d0c05" },
  colours: [
    { name: "Text", light: "#2b1608", dark: "#fff2e6" },
    { name: "Quiet text", light: "#684b34", dark: "#c39f84" },
    { name: "Next step", light: "#f26b12", dark: "#ff8a3c" },
    { name: "Right", light: "#2b5b3a", dark: "#86d9a8" },
    { name: "Wrong", light: "#b3402b", dark: "#ff8f78" },
  ],
  type: [
    { name: "Page", size: 30, line: 36, weight: 800, say: "Your plan" },
    { name: "Title", size: 22, line: 28, weight: 700, say: "The UK government" },
    { name: "Row", size: 17, line: 22, weight: 600, say: "Life in the UK Test" },
    { name: "Body", size: 16, line: 24, weight: 400, say: "Your first class is ready." },
  ],
} as const;
