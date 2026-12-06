import type { Media } from "@/lib/case-studies/types";
import duolingoCues from "../../../public/case-studies/orbit/problem/duolingo.cues.json";
import knowunityCues from "../../../public/case-studies/orbit/problem/knowunity.cues.json";

/** Orbit's recorded moments, from the public preview at the snapshot's commit (scripts/capture/orbit-clip.mjs). */
export type LoopId = "swell" | "guess" | "board" | "ask" | "explain" | "teach";

/** The app's MOODS, in the app's order. */
export type Mood = "calm" | "search" | "think" | "combo" | "explain" | "proud" | "sleep" | "wrong" | "focus" | "stuck" | "shelter" | "recovered";

const BASE = "/case-studies/orbit";
/** The raw app screen, 390x844 at 2x: no phone frame, never cropped (the phone mockup places it in its safe area). */
const SCREEN = { width: 780, height: 1688 } as const;

const loop = (id: LoopId, alt: string): Media & { rects: string } => ({
  src: `${BASE}/loops/${id}.mp4`,
  poster: `${BASE}/loops/${id}.jpg`,
  rects: `${BASE}/loops/${id}.rects.json`,
  alt,
  ...SCREEN,
});

export const ORBIT_LOOPS: Record<LoopId, Media & { rects: string }> = {
  swell: loop("swell", "Orbit's Today screen: the first class is ready. A tap on Start opens the class."),
  guess: loop("guess", "Orbit asks why the Romans left. They pick a guess and Orbit says: Hold on to that."),
  board: loop("board", "The AD 43 board draws itself, line by line, as Orbit says Rome took almost all of Britain."),
  ask: loop("ask", "A right answer turns green. Three right in a row, and Orbit's Three in a row cutout plays."),
  explain: loop("explain", "A wrong answer: Orbit says he'd have picked that one too. Next try, the right answer turns green."),
  teach: loop("teach", "Teach Orbit: Orbit says Rome left because Boudicca beat its army. They put him right."),
};

/** The Solution's reel (orbit-clip.mjs reel): one strong run of the class, its moments in order with 0.25 s fades,
 *  played on its own clock while the Solution is on screen. */
export const ORBIT_REEL: Media = {
  src: `${BASE}/loops/reel.mp4`, poster: `${BASE}/loops/reel.jpg`,
  alt: "One class in Orbit: Today and the swell into the class, their guess and Hold on to that, the AD 43 board drawing, a right answer, three in a row, and the class end.",
  ...SCREEN,
};

/** The hero's composed final frame (the phone on Today, Orbit calm in front of its left edge; on phones on its top edge, by the upper-left corner): the reduced-motion and
 *  no-WebGL2 hero, photographed from the live hero's idle (scripts/capture/orbit-hero-still.mjs) on a clear ground. */
export const ORBIT_HERO_STILL = {
  alt: "Orbit, calm, in front of a phone showing the app's Today screen: your first class is ready.",
  desktop: { src: `${BASE}/hero.webp`, width: 2160, height: 2380 },
  phone: { src: `${BASE}/hero-phone.webp`, width: 780, height: 1740 },
} as const;

/** An AV1 twin's type with its codec, as its webm's own av1C record says (profile 0, this level, Main tier, 8 bit), so a
 *  browser that can't play it skips it and takes the mp4. The level follows the picture's size (scripts/encode-video.sh). */
export const av1Type = (level: number) => `video/webm; codecs="av01.0.${String(level).padStart(2, "0")}M.08"`;
/** The app loops (780 x 1688): level 4.0 (seq_level_idx 8). Problem's baked phone (1476 x 1668): level 5.0 (12). */
export const AV1_LEVEL = { loops: 8, problem: 12 } as const;

/** Problem's two competitor loops (round 3, merged), re-cut from Liam's own screen recordings of 5 Dec 2026 by
 *  scripts/capture/orbit-competitor-cuts.mjs (the raw files stay on his Mac): fast between moments, slower on each; the
 *  status bar cropped off, the rest the app's whole screen. Their cues say when each line's moment plays. */
const clip = (id: "duolingo" | "knowunity", alt: string): Media => ({
  src: `${BASE}/problem/${id}.mp4`, poster: `${BASE}/problem/${id}.jpg`, alt, ...SCREEN,
});
export const ORBIT_PROBLEM_CLIPS: Record<"duolingo" | "knowunity", Media> = {
  duolingo: clip("duolingo", "One Duolingo lesson, sped up between moments: matching word pairs, Lesson complete, a pitch for Super with a free trial, a streak goal with gem prizes, a widget, a chest and a promo, then home."),
  knowunity: clip("knowunity", "One Knowunity class, sped up between moments: a notice of 1 free whiteboard question every 5 days, the board drawing England's history, a follow-up asking for a test, then a paywall with Upgrade to Pro and a countdown."),
};
export const ORBIT_PROBLEM_CUES = { duolingo: duolingoCues, knowunity: knowunityCues };

/** Today at rest, nothing tapped (orbit-clip.mjs today): the source of Problem's loop, not shown on its own. */
export const ORBIT_TODAY_LOOP: Media = {
  src: `${BASE}/loops/today.mp4`, poster: `${BASE}/loops/today.jpg`,
  alt: "Orbit's Today screen at rest: Orbit idles above Your first class is ready, the class card, the test and its date.",
  ...SCREEN,
};

/** Problem's Orbit column: the hero's own phone (PhoneStage, its phone layout's lean) playing the today loop, baked into
 *  a plain video on the panel's ground (scripts/capture/orbit-problem-phone.mjs): no renderer in the block. The panel's
 *  shape; the page frames it and moves closer as the block scrolls by. */
export const ORBIT_PROBLEM_LOOP: Media = {
  src: `${BASE}/problem-today.mp4`, poster: `${BASE}/problem-today.jpg`,
  alt: "A phone on Orbit's Today screen: Orbit idles above Your first class is ready, the class card, the Life in the UK Test on Mon 4 Jan, and the path to it, on time.",
  width: 1476, height: 1668,
};

/** The Solution's steps without a pin (below 1100 px, reduced motion, no WebGL2): each step's phone, in the hero's phone
 *  layout's lean, on its loop's opening frame (scripts/capture/orbit-solution-stills.mjs), on a clear ground. */
const SOL_STILL = { width: 780, height: 1122 } as const;
const solStill = (id: Exclude<LoopId, "swell">, alt: string): Media => ({ src: `${BASE}/solution/${id}.webp`, alt, ...SOL_STILL });
export const ORBIT_SOLUTION_STILLS: Record<Exclude<LoopId, "swell">, Media> = {
  guess: solStill("guess", "A phone in Orbit's class: Orbit asks why the Romans left, and their guesses wait as bubbles."),
  board: solStill("board", "A phone in Orbit's class: the AD 43 board, drawn, and Orbit says Rome took almost all of Britain."),
  ask: solStill("ask", "A phone in Orbit's class: back on the timeline, their answer, almost all of it, turns green."),
  explain: solStill("explain", "A phone in Orbit's class: after a wrong try, the right answer in green, and Orbit says: There it is."),
  teach: solStill("teach", "A phone in Orbit's class: they have put Orbit right, and he says Boudicca fought the invasion and Rome stayed."),
};

/** Orbit's twelve moods as transparent PNGs, all cut to one shared box so they line up in a grid. */
const POSE = { width: 463, height: 439 } as const;
const pose = (id: Mood, label: string, alt: string): Media & { label: string } => ({ src: `${BASE}/poses/${id}.png`, alt, label, ...POSE });

export const ORBIT_POSES: Record<Mood, Media & { label: string }> = {
  calm: pose("calm", "Calm", "Orbit, calm: an orange ball with two dark eyes and a few loose orbs."),
  search: pose("search", "Searching", "Orbit searching: a ring of small orbs spread out around him."),
  think: pose("think", "Thinking", "Orbit thinking: a plain round face with two orbs beside him."),
  combo: pose("combo", "Combo", "Orbit on a combo: happy closed eyes and orbs bouncing around him."),
  explain: pose("explain", "Explain", "Orbit explaining: orbs joined by thin lines, like a drawn diagram."),
  proud: pose("proud", "Proud", "Orbit proud: a crown of orbs on top and eyes closed in a smile."),
  sleep: pose("sleep", "Sleeping", "Orbit sleeping: eyes shut in thin lines, an orb at each side."),
  wrong: pose("wrong", "Wrong", "Orbit, wrong: eyes wide and glancing aside, orbs scattered around him."),
  focus: pose("focus", "Again", "Orbit trying again: eyes closed in calm lines, one orb at each side."),
  stuck: pose("stuck", "Stuck", "Orbit stuck: a cloud of small orbs all round him."),
  shelter: pose("shelter", "Still stuck", "Orbit still stuck: low eyes and orbs gathered close at his sides."),
  recovered: pose("recovered", "Got it", "Orbit, got it: a wink and a big smile, orbs bouncing away."),
};

/** The comic's art only (the lettering is HTML on the page). */
const PANEL = { width: 900, height: 1125 } as const;
export const ORBIT_COMIC_MEDIA: readonly Media[] = [
  { src: `${BASE}/comic/panel-1.png`, alt: "A phone showing the AD 43 board that Orbit draws.", ...PANEL },
  { src: `${BASE}/comic/panel-2.png`, alt: "Orbit thinking, an orange ball with two orbs.", ...PANEL },
  { src: `${BASE}/comic/panel-3.png`, alt: "Orbit explaining, next to a phone showing the board.", ...PANEL },
];

/** The final screen of each fix, as a short loop with a poster. */
const challenge = (n: 1 | 2 | 3, alt: string): Media => ({ src: `${BASE}/challenges/${n}.mp4`, poster: `${BASE}/challenges/${n}.jpg`, alt, ...SCREEN });

export const ORBIT_CHALLENGE_MEDIA: readonly Media[] = [
  challenge(1, "A right answer turns green, and the screen waits for them to press Next."),
  challenge(2, "A class question with its three answers in a shuffled order."),
  challenge(3, "Practice: the right answer is green and explained, with Next on the screen."),
];
