import type { Media } from "@/lib/case-studies/types";

/** The case study told as one learner's way through the app (Liam, 22 Dec 2026: "the best designed parts ... and also my
 *  reasonings. Why did I do that?"; approved as a journey on a phone). Each step is a filmed screen of the live app
 *  (bee070b), in the app's own phone view at 402 x 874, 60 pictures a second on a stepped clock, with the learner's
 *  fingertip drawn in. `media.poster` is the film's first picture; `still` is the step's own point, for reduced motion. Words: the problem, the
 *  decision, why. Every "first version" here is a real one from the app's history. */
export type JourneyId = "start" | "class" | "wrong" | "practice" | "path";
export type JourneyStep = { id: JourneyId; k: string; decision: string; problem: string; why: string; media: Media; still: string };

const BASE = "/case-studies/orbit/journey";
/** The phone's whole glass, status bar and home bar drawn by the app's own phone view. */
export const JOURNEY_SCREEN = { width: 804, height: 1748 } as const;
const clip = (id: JourneyId, alt: string): Media => ({ src: `${BASE}/${id}.mp4`, poster: `${BASE}/${id}-first.webp`, alt, ...JOURNEY_SCREEN });

export const ORBIT_JOURNEY: readonly JourneyStep[] = [
  {
    id: "start", k: "Getting started",
    decision: "A few taps, then one clear plan.",
    problem: "Learners arrive with a test and a date, not a subject.",
    why: "I only ask what changes the plan. The date sets the pace, and anything they already know becomes a quick check. Here, that takes 22 classes down to 16.",
    media: clip("start", "Setting up Orbit: moving to a new country, the United Kingdom, a test on 21 January, government already known. Orbit answers with a plan of 16 classes in 30 days."),
    still: `${BASE}/start.webp`,
  },
  {
    id: "class", k: "The class",
    decision: "One picture, one line, one Next.",
    problem: "My first version split every picture into several lines, each with its own Next.",
    why: "That was a lot of pressing and not much learning. Now each picture carries one idea, and when there's more to say, I draw another picture.",
    media: clip("class", "A class: the years count up to 1066, the battle of Hastings draws itself in ink while one line is typed under it, King Harold's crown falls, and Next brings a question."),
    still: `${BASE}/class.webp`,
  },
  {
    id: "wrong", k: "A wrong answer",
    decision: "A hint, never the answer.",
    problem: "Showing the right answer feels kind, but it gives away the question they'll meet again later.",
    why: "So a wrong pick stays on the screen with a hint, and they think again. What they miss comes back in a short warm-up before the next class.",
    media: clip("wrong", "A wrong answer about King Harold stays on the screen with a hint: did he come out of it as king? The next pick is right and turns green."),
    still: `${BASE}/wrong.webp`,
  },
  {
    id: "practice", k: "Practice",
    decision: "Finish the thought.",
    problem: "My first practice asked what each sketch was. That's memorising, the thing Orbit is against.",
    why: "Now Orbit starts a sentence and they finish it with the reason. Someone who knows why it happened can handle a question worded another way.",
    media: clip("practice", "Finish the thought: Rome needed its soldiers to defend the rest of the empire, so. A wrong ending gets a hint, and the right one is typed into the sentence in green."),
    still: `${BASE}/practice.webp`,
  },
  {
    id: "path", k: "The way to test day",
    decision: "The next step is always the closest.",
    problem: "A full plan is long, and a long list makes people feel behind.",
    why: "So the path turns like a wheel. What's next sits in the middle, biggest and within reach of the thumb. It stays orange while they look ahead, and one tap brings them back.",
    media: clip("path", "Today: scrolling ahead along the path, with Orbit floating beside it. The next step stays orange, and Back to your step brings it to the middle again."),
    still: `${BASE}/path.webp`,
  },
];

/** The finished drawing, cut from the class. */
export const ORBIT_DRAWN = { src: `${BASE}/drawn.webp`, alt: "The battle of Hastings, fully drawn: a line of soldiers on a hill, and a crown on the ground.", width: 804, height: 604 } as const;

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
