import type { Media } from "@/lib/case-studies/types";

/** Solution (Liam, 22 Dec 2026, second round): the four solutions of the live page, each the answer to a problem other study
 *  apps have (never one we made ourselves), with the research it rests on. Told in the layout they liked: one phone in the
 *  middle, problem and solution on its left, why and its source on its right. Each is a film of the app (bee070b; those named -v2 of 25 Dec 2026), in
 *  the app's own phone view at 402 x 874, 60 pictures a second on a stepped clock, with the learner's fingertip drawn in.
 *  `media.poster` is the film's first picture; `still` is the step's own point, for reduced motion. */
export type JourneyId = "guess" | "ask" | "practice" | "teach";
export type Research = { line: string; source: string; href: string };
export type JourneyStep = { id: JourneyId; k: string; decision: string; problem: string; why: string; research: Research; media: Media; still: string; voice?: Voice; bars: Bars };
/** The phone's clock and bars are in the film itself. While its screen rolls away they have to stay: `patch` covers the film's
 *  own, and `ink` is the same ones apart (the app's own drawing of them, js/device.js), on the film's own background, which thins
 *  out, so that nothing runs into the clock. `join`: where two dark films meet, the last one's background running on into this
 *  one's top, so that no line shows between them. */
export type Bars = { patch: string; ink: string; join?: string };
/** Orbit's own voice over a step's film: both begin together. */
export type Voice = { src: string; line: string };

const BASE = "/case-studies/orbit/journey";
/** The phone's whole glass, status bar and home bar drawn by the app's own phone view. */
export const JOURNEY_SCREEN = { width: 804, height: 1748 } as const;
const bars = (id: string, join = false): Bars => ({ patch: `${BASE}/bars/${id}.webp`, ink: `${BASE}/bars/${id}-ink.webp`, join: join ? `${BASE}/bars/${id}-join.webp` : undefined });
const clip = (id: string, alt: string): Media => ({ src: `${BASE}/${id}.mp4`, poster: `${BASE}/${id}-first.webp`, alt, ...JOURNEY_SCREEN });

export const ORBIT_JOURNEY: readonly JourneyStep[] = [
  {
    id: "guess", k: "Before the class",
    decision: "A guess before the class.",
    problem: "People learn the answers by heart.",
    why: "They guess the reason first. Then the class answers a question they already have.",
    // St. Hilaire, Chan & Ahn (2024), the prequestion effect: 97 effects
    research: { line: "Guessing first helps them remember: about 3× more than only reading the question.", source: "St. Hilaire, Chan & Ahn 2024 · meta-analysis, 97 effects", href: "https://doi.org/10.3758/s13423-023-02353-8" },
    media: clip("guess", "Before the class, Orbit asks why the Romans left. They pick Boudicca's revolt, Orbit says hold on to that, and the years start counting."),
    still: `${BASE}/guess.webp`, bars: bars("guess"),
  },
  {
    id: "ask", k: "In the class",
    decision: "A question, one step later.",
    problem: "Test day brings questions they haven't seen.",
    why: "Orbit draws the next moment, then asks about the one before. They have to remember it, not repeat it.",
    // Pan & Rickard (2018): being tested carries over to new questions (d = 0.40), 192 effects
    research: { line: "Practice helps on new questions too.", source: "Pan & Rickard 2018 · meta-analysis, 192 effects", href: "https://doi.org/10.1037/bul0000151" },
    media: clip("ask-v2", "The army leaves in AD 410: the drawing appears as one line is typed under it. Next brings a question about the moment before, how much of Britain Rome took, and the right answer turns green."),
    still: `${BASE}/ask-v2.webp`, bars: bars("ask-v2", true),
    // the recordings the app itself plays, put where the app said them while this film was made. Only this class has them.
    voice: { src: `${BASE}/ask-v2-voice.mp3`, line: "In the UK history class Orbit also says each moment out loud, as a full sentence, so it makes sense with your eyes closed." },
  },
  {
    id: "practice", k: "Practice",
    decision: "Finish the thought.",
    problem: "Apps explain the answer, and people move on.",
    why: "Orbit starts the sentence and they finish it with the reason. Choosing an ending keeps it to one thumb.",
    // Bisra et al. (2018): explaining it yourself beats being given the explanation (g = .35), and beats no explanation (g = .55 over all 69)
    research: { line: "Explaining it yourself helps more than having it explained.", source: "Bisra et al. 2018 · meta-analysis, 69 effects", href: "https://doi.org/10.1007/s10648-018-9434-x" },
    media: clip("practice-v2", "Finish the thought: Rome needed its soldiers to defend the rest of the empire, so. A wrong ending gets a hint, and the right one is typed into the sentence in green, with Orbit's reason beside it."),
    still: `${BASE}/practice-v2.webp`, bars: bars("practice-v2"),
  },
  {
    id: "teach", k: "After the class",
    decision: "Teach Orbit. They put him right.",
    problem: "In most study apps, the app does all the explaining.",
    why: "Orbit tells the story back and gets some of it wrong. To correct him, they need to know why it happened.",
    // Kobayashi (2019), 28 studies: teaching after preparing to teach (g = 0.56). Orbit's version is smaller, so "inspired by"
    research: { line: "Inspired by research on learning by teaching.", source: "Kobayashi 2019 · meta-analysis, 28 studies", href: "https://doi.org/10.1111/jpr.12221" },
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
