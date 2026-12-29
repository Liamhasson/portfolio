import type { Media } from "@/lib/case-studies/types";
import duolingoCues from "../../../public/case-studies/orbit/problem/duolingo.cues.json";
import knowunityCues from "../../../public/case-studies/orbit/problem/knowunity.cues.json";

/** Orbit's recorded moments, from the public preview at the snapshot's commit (scripts/capture/orbit-clip.mjs), the ones the
 *  page shows: the hero's swell, the board (Impact), and the Solution's four steps, each its own loop (round 4): guess, ask,
 *  explain, teach. */
export type LoopId = "swell" | "board" | "guess" | "ask" | "explain" | "teach";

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
  swell: loop("swell", "Orbit's Today screen, then the class in one take: their guess, Orbit sketching the board, the first question answered wrong, his explanation, the same question answered right, and back to Today."),
  board: loop("board", "The AD 43 board draws itself, line by line, as Orbit says Rome took almost all of Britain."),
  guess: loop("guess", "Before the class, Orbit asks why the Romans left. They pick Boudicca's revolt, a guess, and Orbit says Hold on to that."),
  ask: loop("ask", "A right answer turns green. Three right in a row, and Orbit's Three in a row cutout plays."),
  explain: loop("explain", "A wrong answer: Orbit explains why it isn't a corner, then asks again with the answers in a new order, and they get it."),
  teach: loop("teach", "Teach Orbit: Orbit says Rome left because Boudicca beat its army, and they put him right."),
};

/** The hero's film (Liam, 29 Dec 2026): The interview, Orbit's job interview as their tutor, with its voices and music,
 *  made in Blender outside this repo (Orbit-ad/night/interview). The rough cut stands in for now: 32 seconds, 1280 x 720,
 *  its 30 pictures a second doubled to 60 (a film under 60 can hold Chrome at 30). The full-quality export takes its place
 *  under a new name, so no browser keeps this one. */
const HERO = `${BASE}/hero-film/ad-interview-rough`;
export const ORBIT_HERO_FILM = {
  alt: "Orbit's film, a job interview. Orbit, a round orange character with small ears and spheres circling him, sits across the desk and wants to be your tutor. What does he do? He draws, and a Viking ship sails across the wall. If you still don't get it, he draws it again, differently, and he brings back the things you get wrong. His weakness is long texts: he pushes a thick study guide off the desk. He asks when your test is, and he's hired. It ends on Orbit beside his name and the app: Stop memorizing answers. Orbit helps you understand.",
  mp4: `${HERO}.mp4`, webm: `${HERO}.webm`, type: 'video/webm; codecs="av01.0.08M.08,opus"',
  start: `${HERO}-start.webp`, end: `${HERO}-end.webp`, width: 1280, height: 720,
} as const;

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
/** The app loops (780 x 1688): level 4.0 (seq_level_idx 8). Problem's baked phone (1476 x 1668): level 5.0 (12). The mood
 *  loops (462 x 438): 2.1 (1). The journey's films (804 x 1748, 60 a second): 4.1 (9). The
 *  Titanic's phone film after the hero (1170 x 1680, 60 a second): 4.1 (9). */
export const AV1_LEVEL = { loops: 8, problem: 12, moods: 1, journey: 9, shownPhone: 9 } as const;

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

/** The Solution's phone, still (reduced motion, no WebGL2): the phone in the hero's phone layout's lean on the reel's
 *  poster (scripts/capture/orbit-solution-stills.mjs), on a clear ground. */
export const ORBIT_SOLUTION_STILL: Media = {
  src: `${BASE}/solution/reel.webp`, width: 780, height: 1122,
  alt: "A phone in Orbit's class: Orbit asks why the Romans left, and their guesses wait as bubbles.",
};

/** Orbit's twelve moods: transparent PNGs (the hero's cards, all cut to one shared box so they line up), and each one
 *  moving: a seamless loop of that mood from his engine on the tile's ground, in the same box (orbit-mood-loops.mjs). */
const POSE = { width: 463, height: 439 } as const;
type Pose = Media & { label: string; video: string; poster: string; av1Level: number };
const pose = (id: Mood, label: string, alt: string): Pose => ({
  src: `${BASE}/poses/${id}.png`, video: `${BASE}/poses/${id}.mp4`, poster: `${BASE}/poses/${id}.jpg`, av1Level: AV1_LEVEL.moods,
  alt, label, ...POSE,
});

export const ORBIT_POSES: Record<Mood, Pose> = {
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

/** The final screen of each fix (the after), as a short loop with a poster. */
const challenge = (n: 1 | 2 | 3, alt: string): Media => ({ src: `${BASE}/challenges/${n}.mp4`, poster: `${BASE}/challenges/${n}.jpg`, alt, ...SCREEN });

export const ORBIT_CHALLENGE_MEDIA: readonly Media[] = [
  challenge(1, "A right answer turns green, and the screen waits for them to press Next."),
  challenge(2, "A class question with its three answers in a shuffled order."),
  challenge(3, "Practice: the right answer is green and explained, with Next on the screen."),
];

/** Challenge 02's first drift, after (orbit-clip.mjs drift-bounce; 8 Dec 2026): the dive into the class board in the
 *  27 Nov dive lab (6364018), his spheres trailing and bouncing again. The dive is a fifth of a second, so it plays at
 *  0.4x and the page says so. Its before is a still of the 17 Nov app (drift-glued) under my pencil (redline.tsx). */
export const ORBIT_DRIFT_BOUNCE = {
  after: { src: `${BASE}/challenges/drift-bounce.mp4`, poster: `${BASE}/challenges/drift-bounce.jpg`,
    alt: "After, slowed down: Orbit dives into the class board and his spheres trail behind him and bounce as he lands.", ...SCREEN } as Media,
} as const;

/** More of the app (orbit-clip.mjs government, sat; round 3): the two other classes for Impact, each the whole screen
 *  (780 x 1688) with an AV1 twin and a poster. */
export type MoreId = "government" | "sat";
const more = (id: MoreId, alt: string): Media => ({ src: `${BASE}/more/${id}.mp4`, poster: `${BASE}/more/${id}.jpg`, alt, ...SCREEN });
export const ORBIT_MORE: Record<MoreId, Media> = {
  government: more("government", "The UK government class: a guess on who chooses the government, the first part drawn, then two right answers."),
  sat: more("sat", "The SAT class Where two lines meet: a guess on how many answers two equations share, the lines drawn, then two right answers."),
};

/** Personalization (round 4, replacing Business; orbit-clip.mjs onboard, drawn, twice, practice): four moments of the app
 *  as it is, each the whole screen with an AV1 twin and a poster. */
export type PersonalId = "onboard" | "drawn" | "twice" | "practice";
const personal = (id: PersonalId, alt: string): Media => ({ src: `${BASE}/personal/${id}.mp4`, poster: `${BASE}/personal/${id}.jpg`, alt, ...SCREEN });
export const ORBIT_PERSONAL: Record<PersonalId, Media> = {
  onboard: personal("onboard", "The first run: moving to a new country, the Life in the UK Test, English as a second language with a word tapped for its meaning, a level for each of the Guide's four parts, and the first class opens."),
  drawn: personal("drawn", "A guess before the class, the AD 43 board drawn as Orbit explains, then the guess answered: Boudicca fought, but Rome stayed."),
  twice: personal("twice", "Wrong once: why it isn't a corner, on the sketch. Wrong twice: Orbit explains it another way. Then the right answer."),
  practice: personal("practice", "Practice for you: five questions from the trickiest skills. A wrong pick makes that skill the next question, then what moved."),
};

