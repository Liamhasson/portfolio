// Records Orbit's moments for the case study from the PUBLIC PREVIEW (the same commit as the snapshot in
// public/case-studies/orbit/app), by playing the class like a student does: 390x844, DPR 2, the whole screen (no phone frame,
// no cropping: the phone mockup places it in its safe area). Headless Chrome on the GPU, CDP screencast (pattern:
// cyvore-new-clip.mjs). Each loop is one or two real stretches of one run, cut at marks; two stretches meet in a 0.25 s
// crossfade. The loop is closed at encode time: the last frame holds, then fades back into the FIRST frame, so the
// first and last frame are the same picture. Except `today` (tail 0): Orbit alone, idling, where any fade shows two of
// him; its take is searched for the closest start and end pair and closed with a hard cut (bestLoop).
//
// Usage: node scripts/capture/orbit-clip.mjs <today|swell|guess|board|ask|explain|teach|reel|date|path|sat|government|lab|challenge-1|challenge-2|challenge-3|before-1|before-2|before-3|drift-glued|drift-bounce|all>
// Writes public/case-studies/orbit/loops/<id>.{mp4,webm,jpg} (+ the other .rects.json; swell.rects.json is orbit-hero-pieces.mjs's), or
// public/case-studies/orbit/more/<id>.{mp4,webm,jpg}, or public/case-studies/orbit/built/lab.{mp4,webm,jpg}, or public/case-studies/orbit/challenges/<n>.{mp4,jpg}. Scratch frames go to test-results/orbit-clip/<id>/.
import { chromium } from "playwright";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { assertPinned } from "./orbit-pin.mjs";
import { bestLoop } from "./orbit-loop-match.mjs";

const PREVIEW = "https://orbit-git-studio-learning-app-liamhasson-2414s-projects.vercel.app";
const FPS = 30;
const XFADE = 0.25;   // between two stretches of one loop
const TAIL = 0.6;     // the end-to-first-frame fade that closes the loop
const LOOPS = "public/case-studies/orbit/loops";
const CHALLENGES = "public/case-studies/orbit/challenges";
// Challenges' before screens (round 4): the app as it was before the usability round's fixes (f3f87ea, 26 Nov), i.e. its
// parent ac77883, served locally from the Orbit repo: `git archive ac77883 | tar -x -C <dir>` then a static server on
// this address. Never the public preview (that is the fixed app).
const BEFORE = process.env.ORBIT_BEFORE_URL || "http://127.0.0.1:4188";
// Challenge 02's first drift (round 6, Liam, 8 Dec 2026): Orbit's spheres glued to him (2f65bb6, 17 Nov) and trailing and
// bouncing again (6364018, 27 Nov), from that commit's dive lab, whose Old spheres switch is the 17 Nov behaviour. Served
// locally: `git archive 6364018 | tar -x -C <dir>` then a static server on this address. The lab strip is hidden.
const DIVE = process.env.ORBIT_DIVE_URL || "http://127.0.0.1:4189";
const MORE = "public/case-studies/orbit/more";   // the two other classes (Impact)
const PERSONAL = "public/case-studies/orbit/personal";   // Personalization (round 4): onboarding, teaching, wrong twice, practice
const BUILT = "public/case-studies/orbit/built"; // the cutouts lab (How it was built)

// ---- the page, and how a student plays it -----------------------------------------------------------------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function player(page) {
  const bubbles = () => page.evaluate(() => [...document.querySelectorAll("button.bubble")].filter((b) => b.offsetParent && b.getAttribute("aria-disabled") !== "true").map((b) => b.innerText.trim()));
  const line = () => page.evaluate(() => (document.querySelector("#line")?.innerText || "").replace(/\s+/g, " "));
  const cut = () => page.evaluate(() => [...document.querySelectorAll(".cut")].map((e) => e.innerText).join("|"));
  async function waitFor(pred, ms = 12000, what = "condition") {
    const t = Date.now();
    while (Date.now() - t < ms) { const v = await pred(); if (v) return v; await sleep(30); }
    throw new Error(`timed out waiting for ${what}`);
  }
  const waitBubble = (re) => waitFor(async () => (await bubbles()).some((x) => re.test(x)), 12000, `bubble ${re}`);
  const waitLine = (re) => waitFor(async () => re.test(await line()), 12000, `line ${re}`);
  // a tap on a bubble by its text; a short settle first so the answer is really tappable
  async function tap(re, settle = 250) {
    await waitBubble(re);
    await sleep(settle);
    const loc = page.locator("button.bubble:visible:not([aria-disabled=true])").filter({ hasText: re }).first();
    await loc.click({ timeout: 2500 });
  }
  // press on through skips and Nexts, unrecorded, until a question with this answer is up
  async function toQuestion(opt) {
    for (let i = 0; i < 400; i++) {
      const t = await bubbles();
      if (t.some((x) => opt.test(x))) { await sleep(450); return; }
      if (t.some((x) => /Tap to skip|^Next$/.test(x))) await tap(/Tap to skip|^Next$/, 120).catch(() => {}); else await sleep(60);
    }
    throw new Error(`never reached the question with ${opt}`);
  }
  // press on until this line is fully up with Next waiting
  async function toLine(re) {
    for (let i = 0; i < 400; i++) {
      const t = await bubbles();
      const l = await line();
      if (re.test(l) && t.some((x) => /^Next$/.test(x))) {   // a Next left over from the screen before can still be up: make sure it stays
        await sleep(500);
        if (re.test(await line()) && (await bubbles()).some((x) => /^Next$/.test(x))) return;
        continue;
      }
      if (!re.test(l) && t.some((x) => /Tap to skip|^Next$/.test(x))) await tap(/Tap to skip|^Next$/, 120).catch(() => {}); else await sleep(60);
    }
    throw new Error(`never reached the line ${re}`);
  }
  return { bubbles, line, cut, waitFor, waitBubble, waitLine, tap, toQuestion, toLine };
}

async function openClass(page, base = PREVIEW) {
  await page.goto(`${base}/?screen=home`, { waitUntil: "networkidle" });
  await sleep(1800);
}
const start = (page) => page.getByRole("button", { name: "Start" }).first().click();
/** The app opened at one of its own screen links (js/links.js), once the link has finished opening it. */
async function openAt(page, screen) {
  await page.goto(`${PREVIEW}/?screen=${screen}`, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.dataset.link !== "opening", null, { timeout: 30000 }).catch(() => {});
  await sleep(1500);
}

// the strong run's right answers (the class shuffles the order, so each is found by its text)
const RIGHT = { q1: /Almost all of it/, q2: /Angles, Saxons and Jutes/, q3: /Unite under King Alfred/, q4: /He was killed, and William won/, q5: /His nobles/ };

// ---- the loops: each says what to play, and which marks make its stretches ---------------------------------------
// run(ctx) -> { segments: [[from, to], ...] (mark names), poster: seconds into the finished loop (or "end"), speed? (1 = the app's own pace; every loop uses 1), rects? }
const SPECS = {
  // Today at rest, nothing tapped (Problem's Orbit column, baked onto the hero's phone by orbit-problem-phone.mjs): Orbit
  // idles above "Your first class is ready.", the class card, the test chip and the path below. Start is never tapped, so
  // the class itself never shows.
  today: {
    dir: LOOPS,
    async run({ page, rec }) {
      await openClass(page);
      await rec.begin();
      rec.mark("a");
      await sleep(60000);
      rec.mark("b");
      // Orbit idles on and never repeats exactly (his spheres, head turns, hops and eye darts run on their own clocks), and
      // a fade between two poses shows two Orbits (doubled spheres, four eyes). So: a long take, the start and end pair (5 to
      // 8 s apart) whose pictures of him are closest, and a hard cut there, no fade (tail 0): a small jump, never a ghost
      return { segments: [["a", "b"]], poster: 0.5, tail: 0, matchLoop: { skip: 0.6, min: 5, max: 8, region: { x: 200, y: 40, w: 380, h: 300 }, face: { x: 330, y: 115, w: 120, h: 120 } } };
    },
  },

  swell: {
    dir: LOOPS,
    async run({ page, p, rec, files }) {
      await openClass(page);
      // the hero's pieces (swell.rects.json) are measured against this loop by orbit-hero-pieces.mjs: rerun it after this
      files.keepRects = true;
      // round 5 (Liam, 6 Dec 2026: "the hero's video should be longer and consistent in one flow. continue with the class.
      // show a mistake in the first question, and then a corrected answer following the explanation. and then loop back to
      // the beginning"): one take, no cuts, at the app's own pace: Today at rest, into the class, their guess, the whole
      // board drawn, the first question answered wrong, Orbit's explanation, the same question answered right, then Leave
      // the class and Today at rest again, so the loop closes on the screen it opened on. The cards land on Today at 0.5 s
      // (orbit-hero-pieces.mjs measures them there).
      await rec.begin();
      rec.mark("a");
      await sleep(1500);                       // Today, at rest
      await start(page);
      await p.waitBubble(/Boudicca/);          // the class is open on its first question
      await sleep(2400);                       // the question writes itself and its options settle
      await p.tap(/Boudicca/);
      await p.waitLine(/Hold on to that/);
      await p.waitLine(/In AD 43/);            // the board draws
      // on through the class as a student reads it: Next only once it's up and its line has been read, never "Tap to
      // skip", so nothing in the take jumps
      for (let i = 0; ; i++) {
        if (i > 600) throw new Error("never reached the first question");
        const b = await p.bubbles();
        if (b.some((x) => /small corner/.test(x))) break;
        if (b.some((x) => /^Next$/.test(x))) { await sleep(1200); await p.tap(/^Next$/); await sleep(300); } else await sleep(60);
      }
      await sleep(2000);                       // "Back to AD 43. How much of Britain did Rome take?", long enough to read
      await p.tap(/small corner/);             // the mistake
      await p.waitLine(/Not a corner/);        // Orbit explains why, on the sketch
      await p.waitBubble(/^Next$/);
      await sleep(2200);                       // long enough to read his explanation
      await p.tap(/^Next$/);                   // the same question again, the answers in a new order
      await p.waitBubble(RIGHT.q1);
      await sleep(1200);
      await p.tap(RIGHT.q1);                   // the corrected answer
      await p.waitLine(/There it is/);
      await sleep(2200);                       // the right answer is green
      await page.getByRole("button", { name: "Leave the class" }).click();
      await page.waitForFunction(() => document.querySelector("button.leave")?.hidden === true, null, { timeout: 12000 });
      await sleep(1500);                       // back on Today, at rest
      await page.screenshot({ path: "test-results/orbit-clip/swell-home.png" });
      rec.mark("home");
      return { segments: [["a", "home"]], poster: 0.9, tail: 0.4 };
    },
  },

  guess: {
    dir: LOOPS,
    async run({ page, p, rec }) {
      await openClass(page);
      await start(page);
      await sleep(900);                        // the swell into the class has played
      await rec.begin();
      rec.mark("a");                           // round 4: from the class opening, so the question writes itself and circles
      await p.waitBubble(/Boudicca/);
      await sleep(2600);                       // the question and their options, at rest, long enough to read
      await p.tap(/Boudicca/);
      await p.waitLine(/Hold on to that/);
      await sleep(1800);
      rec.mark("b");
      return { segments: [["a", "b"]], poster: 0.6 };
    },
  },

  board: {
    dir: LOOPS,
    async run({ page, p, rec }) {
      await openClass(page);
      await start(page);
      await p.tap(/Boudicca/, 500);
      await p.waitLine(/In AD 43/);            // the AD 43 board starts to draw
      await sleep(2200);                       // the guess screen has faded and the first lines are down: the cleanest stretch starts here
      await rec.begin();
      rec.mark("a");
      await p.waitBubble(/^Next$/);            // the drawing and its line are done
      await sleep(400);
      rec.mark("b");
      // the app's own pace (1.0x): about 7.2 s of drawing, so with the 0.6 s closing fade the loop is under 8 s
      return { segments: [["a", "b"]], poster: "end" };
    },
  },

  ask: {
    dir: LOOPS,
    async run({ page, p, rec }) {
      await openClass(page);
      await start(page);
      await p.tap(/Boudicca/, 500);
      await p.toQuestion(RIGHT.q1);
      await rec.begin();
      rec.mark("q1");
      await sleep(900);                        // "Back to AD 43. How much of Britain did Rome take?"
      await p.tap(RIGHT.q1);
      await p.waitLine(/^Yes\./);
      await sleep(1400);
      rec.mark("q1end");                       // the right answer is green
      await p.tap(/^Next$/);
      await p.toQuestion(RIGHT.q2);
      await p.tap(RIGHT.q2);
      await p.toQuestion(RIGHT.q3);
      rec.mark("q3");
      await sleep(600);
      await p.tap(RIGHT.q3);                   // the third right in a row
      await p.waitFor(async () => /Three in a row/.test(await p.cut()), 8000, "the Three in a row cutout");
      await sleep(2600);
      rec.mark("q3end");
      return { segments: [["q1", "q1end"], ["q3", "q3end"]], poster: 1.9 };
    },
  },

  explain: {
    dir: LOOPS,
    async run({ page, p, rec }) {
      await openClass(page);
      await start(page);
      await p.tap(/Boudicca/, 500);
      await p.toQuestion(/small corner/);
      await rec.begin();
      rec.mark("a");
      await sleep(700);
      await p.tap(/small corner/);             // a wrong answer
      await p.waitLine(/Not a corner/);
      await p.waitBubble(/^Next$/);
      await sleep(1100);
      rec.mark("b");
      await p.tap(/^Next$/);                   // the same question again, the answers in a new order
      await p.waitBubble(RIGHT.q1);
      await sleep(500);
      rec.mark("c");
      await p.tap(RIGHT.q1);
      await p.waitLine(/There it is/);
      await sleep(1700);
      rec.mark("d");
      return { segments: [["a", "b"], ["c", "d"]], poster: 3.5 };
    },
  },

  teach: {
    dir: LOOPS,
    async run({ page, p, rec }) {
      await openClass(page);
      await start(page);
      await p.tap(/Boudicca/, 500);
      await p.toQuestion(RIGHT.q1);
      const order = ["q1", "q2", "q3", "q4", "q5"];
      for (const [i, k] of order.entries()) {
        await p.tap(RIGHT[k]);
        if (i < order.length - 1) await p.toQuestion(RIGHT[order[i + 1]]);
      }
      // the class is over: the three cards. The "Class done!" cutout plays over them first; wait it out, then rest.
      const teach = page.locator("button, [role=button]", { hasText: "Teach Orbit" }).first();
      await teach.waitFor({ state: "visible", timeout: 12000 });
      await sleep(5500);
      await rec.begin();
      rec.mark("a");
      await sleep(900);                        // the end of the class, at rest
      await teach.click();
      await p.waitBubble(/^Go$/);
      await sleep(500);
      await p.tap(/^Go$/);
      await p.waitLine(/Boudicca beat its army/);
      await p.waitBubble(/No\. Rome needed its army elsewhere/);
      await sleep(900);                        // Orbit's wrong claim: "So in AD 410 Rome left because Boudicca beat its army. Right?"
      await p.tap(/No\. Rome needed its army elsewhere/);
      await p.waitLine(/Ah\. Boudicca fought/);
      await sleep(1800);
      rec.mark("d");
      return { segments: [["a", "d"]], poster: 4.3 };
    },
  },

  // The Solution's reel (spec 2026-12-06 §4): one strong run of the class, its six moments in order, 0.25 s fades
  // between them and at the seam (Today and the class end are different screens): Today and the swell into the class;
  // the guess, to "Hold on to that."; a short stretch of the board drawing; a right answer; three in a row; the last
  // right answer and the class end, recorded until the screen is at rest.
  reel: {
    dir: LOOPS, rects: false,
    async run({ page, p, rec }) {
      await openClass(page);
      await rec.begin();
      rec.mark("a");
      await sleep(1800);                       // Today, at rest
      await start(page);
      await p.waitBubble(/Boudicca/);
      await sleep(2600);                       // the question writes itself and its options settle
      await p.tap(/Boudicca/);
      await p.waitLine(/Hold on to that/);
      await sleep(1500);
      rec.mark("b");
      await p.waitLine(/In AD 43/);
      await sleep(2200);                       // the guess screen has faded and the first lines are down
      rec.mark("board");
      await sleep(2600);                       // a short stretch of the drawing
      rec.mark("boardEnd");
      await p.toQuestion(RIGHT.q1);
      rec.mark("q1");
      await sleep(700);
      await p.tap(RIGHT.q1);
      await p.waitLine(/^Yes\./);
      await sleep(2000);
      rec.mark("q1end");
      await p.tap(/^Next$/);
      await p.toQuestion(RIGHT.q2);
      await p.tap(RIGHT.q2);
      await p.toQuestion(RIGHT.q3);
      rec.mark("q3");
      await sleep(500);
      await p.tap(RIGHT.q3);
      await p.waitFor(async () => /Three in a row/.test(await p.cut()), 8000, "the Three in a row cutout");
      await sleep(3000);
      rec.mark("q3end");
      await p.toQuestion(RIGHT.q4);
      await p.tap(RIGHT.q4);
      await p.toQuestion(RIGHT.q5);
      rec.mark("q5");
      await sleep(500);
      await p.tap(RIGHT.q5);                   // the last answer: the class ends
      const teach = page.locator("button, [role=button]", { hasText: "Teach Orbit" }).first();
      await teach.waitFor({ state: "visible", timeout: 12000 });
      await sleep(8500);                       // the end plays out and the three cards are at rest
      rec.mark("end");
      return { segments: [["a", "b"], ["board", "boardEnd"], ["q1", "q1end"], ["q3", "q3end"], ["q5", "end"]], poster: 4.5, tail: 0.25 };
    },
  },

  // ---- more of the app (round 3, for Impact): the two other classes ----
  // The SAT's first class, "Where two lines meet", from the first screen: the university door, the SAT, Algebra still
  // tricky, straight in. Recorded from its guess: a guess, the two lines drawn, two questions answered right.
  sat: {
    dir: MORE, rects: false,
    async run({ page, p, rec }) {
      await openAt(page, "pick");
      await page.getByText("getting into university", { exact: false }).first().click();
      await sleep(1200);
      await page.getByText("SAT", { exact: true }).first().click();
      await sleep(1200);
      await page.locator("button", { hasText: "Still tricky" }).first().click();
      await sleep(600);
      await page.locator("button", { hasText: "Continue" }).first().click();
      await sleep(1200);
      await page.locator("button", { hasText: "Straight in" }).first().click();
      await p.waitBubble(/Exactly one/);
      await sleep(2000);                       // the question writes itself; its options settle
      await rec.begin();
      rec.mark("a");
      await sleep(1000);
      await p.tap(/Exactly one/);
      await p.waitLine(/Hold on to that/);
      await sleep(900);
      rec.mark("b");
      // the first part starts drawing on the board: its line replaces "Hold on to that."
      await p.waitFor(async () => { const l = await p.line(); return l && !/Hold on/.test(l); }, 12000, "the first part");
      await sleep(1200);
      rec.mark("draw");
      await sleep(2800);
      rec.mark("drawEnd");
      await p.toQuestion(/^\(2, 5\)$/);
      rec.mark("q1");
      await sleep(700);
      await p.tap(/^\(2, 5\)$/);
      await sleep(2200);
      rec.mark("q1end");
      await p.toQuestion(/The x and y that make both true/);
      rec.mark("q2");
      await sleep(700);
      await p.tap(/The x and y that make both true/);
      await sleep(2400);
      rec.mark("q2end");
      return { segments: [["a", "b"], ["draw", "drawEnd"], ["q1", "q1end"], ["q2", "q2end"]], poster: 1.0, tail: 0.25 };
    },
  },

  // Life in the UK's second class, "The UK government", from Today's Up next: Start, a guess, the first part drawn, two
  // questions answered right.
  government: {
    dir: MORE, rects: false,
    async run({ page, p, rec }) {
      await openAt(page, "home-next");
      await rec.begin();
      rec.mark("a");
      await sleep(1500);                       // "On to the next class." Up next: The UK government
      await page.getByRole("button", { name: "Start" }).first().click();
      await p.waitBubble(/The voters, at the election/);
      await sleep(2200);
      await p.tap(/The voters, at the election/);
      await p.waitLine(/Hold on to that/);
      await sleep(900);
      rec.mark("b");
      // the first part starts drawing on the board: its line replaces "Hold on to that."
      await p.waitFor(async () => { const l = await p.line(); return l && !/Hold on/.test(l); }, 12000, "the first part");
      await sleep(1200);
      rec.mark("draw");
      await sleep(2800);
      rec.mark("drawEnd");
      await p.toQuestion(/Across laws, court decisions and customs/);
      rec.mark("q1");
      await sleep(800);
      await p.tap(/Across laws, court decisions and customs/);
      await sleep(2200);
      rec.mark("q1end");
      await p.toQuestion(/The Prime Minister and the cabinet/);
      rec.mark("q2");
      await sleep(800);
      await p.tap(/The Prime Minister and the cabinet/);
      await sleep(2400);
      rec.mark("q2end");
      return { segments: [["a", "b"], ["draw", "drawEnd"], ["q1", "q1end"], ["q2", "q2end"]], poster: 4.0, tail: 0.25 };
    },
  },

  // How it was built: the cutouts lab, where every cutout was tuned before the app used it. Its page at phone size, at
  // rest, then "Three in a row" pressed (clicked in place, so the page never scrolls): the cutout the `ask` loop shows in
  // the class.
  // How it was built (round 4, Liam: the lab isn't the app, so no phone): Orbit's character lab, wide, the same shape as
  // the studio shot beside it (1210 x 800 ≈ 1600 x 1058). Calm, then a run through his moods from the lab's own buttons.
  lab: {
    // round 4 (Liam picked A, 6 Dec 2026): closer, so the lab fills the frame: Orbit large over every mood button, the
    // Everyday, Struggle and Moves rows (800 x 529 at 2x = 1600 x 1058, the studio shot's shape)
    dir: BUILT, rects: false, viewport: { width: 800, height: 529 }, encodeWidth: 1600,
    async run({ page, rec }) {
      await page.goto(`${PREVIEW}/character.html`, { waitUntil: "load" });
      await page.getByText("Ready when you are.").waitFor({ state: "visible", timeout: 20000 });
      await sleep(2000);
      await rec.begin();
      rec.mark("a");
      await sleep(1400);                       // calm
      for (const [mood, ms] of [["Searching", 2400], ["Thinking", 2000], ["Wrong", 2400], ["Got it", 2600], ["Proud", 2200], ["Calm", 1800]]) {
        await page.getByRole("button", { name: mood, exact: true }).first().click();
        await sleep(ms);
      }
      rec.mark("b");
      return { segments: [["a", "b"]], poster: 0.8, tail: 0.6 };
    },
  },

  "challenge-1": {
    dir: CHALLENGES, name: "1", webm: false,
    async run({ page, p, rec }) {
      await openClass(page);
      await start(page);
      await p.tap(/Boudicca/, 500);
      await p.toQuestion(RIGHT.q1);
      await rec.begin();
      rec.mark("a");
      await sleep(1000);
      await p.tap(RIGHT.q1);                   // a right answer turns green...
      await p.waitLine(/^Yes\./);
      await p.waitBubble(/^Next$/);
      await sleep(3300);                       // ...and waits for her Next, as long as she likes
      rec.mark("b");
      return { segments: [["a", "b"]], poster: 3.4 };
    },
  },

  "challenge-2": {
    dir: CHALLENGES, name: "2", webm: false,
    async run({ page, p, rec }) {
      await openClass(page);
      await start(page);
      await p.tap(/Boudicca/, 500);
      await p.toLine(/Rome stayed/);           // AD 410's line, finished, Next waiting
      await sleep(500);
      await rec.begin();
      rec.mark("a");
      await sleep(900);
      await p.tap(/^Next$/);                   // a class question, its answers in an order that changes
      await p.waitBubble(RIGHT.q1);
      await sleep(2400);
      rec.mark("b");
      return { segments: [["a", "b"]], poster: 3.0 };
    },
  },

  "challenge-3": {
    dir: CHALLENGES, name: "3", webm: false,
    async run({ page, rec }) {
      await page.goto(`${PREVIEW}/?screen=home-review`, { waitUntil: "networkidle" });
      await page.waitForFunction(() => document.documentElement.dataset.link !== "opening", null, { timeout: 30000 }).catch(() => {});
      await sleep(1500);
      await page.getByText("Practice", { exact: true }).last().click();
      await sleep(1500);
      await rec.begin();
      rec.mark("a");
      await sleep(1100);                       // the Practice tab, at rest
      await page.getByRole("button", { name: "Start" }).first().click();
      await page.getByText("Almost all of it", { exact: true }).first().waitFor({ state: "visible" });
      await sleep(1300);
      await page.getByText("Almost all of it", { exact: true }).first().click();
      await page.getByRole("button", { name: "Next" }).first().waitFor({ state: "visible" });
      await sleep(2800);                       // the answer explained, Next on screen
      rec.mark("b");
      return { segments: [["a", "b"]], poster: 4.0 };
    },
  },

  // ---- Personalization (round 4, Liam's approved draft of 6 Dec 2026): four moments, each its own loop ----
  // 1: the first run for Life in the UK: their goal, the country and its test, English as a second language (a word tapped
  // to show what that turns on), where they are with each of the Guide's four parts, and straight into the first class.
  onboard: {
    dir: PERSONAL, rects: false,
    async run({ page, p, rec }) {
      // Liam (round 4): the recording shows the app as finished, so what isn't built yet isn't marked: the subjects'
      // "Soon" and "1 ready" pills, "Ready now:" and "2 coming soon" are hidden on the page while it records. The app
      // itself is untouched (its snapshot stays read-only); only this recording's page changes.
      await page.addInitScript(() => {
        const hide = () => {
          for (const e of document.querySelectorAll(".level-row .pill, p.lede, .more-row span")) {
            if (/soon|ready/i.test(e.textContent || "") && e.style.visibility !== "hidden") e.style.visibility = "hidden";
          }
        };
        new MutationObserver(hide).observe(document, { subtree: true, childList: true, characterData: true });
        document.addEventListener("DOMContentLoaded", hide);
      });
      await openAt(page, "pick");
      await rec.begin();
      rec.mark("a");
      await sleep(1600);                       // "Hi, I'm Orbit. What brings you here?"
      await page.locator("button", { hasText: "moving to a new country" }).first().click();
      await sleep(1500);
      await page.locator("button", { hasText: "Life in the UK Test" }).first().click();
      await sleep(1700);                       // "Is English your first language?"
      await page.locator("button.word", { hasText: "invaded" }).first().click();
      await sleep(1800);                       // the word's plain meaning
      await page.locator("button", { hasText: "No, it's my second language" }).first().click();
      await page.locator(".level-row").first().waitFor({ state: "visible" });
      await sleep(1300);                       // "Let's find where to start."
      for (const [i, v] of [[0, 0], [1, 1], [2, 2], [3, 3]]) {
        await page.locator(".level-row").nth(i).locator(`[data-level="${v}"]`).click();
        await sleep(650);
      }
      await sleep(1100);                       // "We start with History."
      await page.locator("button", { hasText: "Continue" }).first().click();
      await p.waitBubble(/Boudicca/);
      await sleep(1600);                       // their first class opens on its guess
      rec.mark("b");
      return { segments: [["a", "b"]], poster: 9.0, tail: 0.4 };
    },
  },
  // 2: he teaches by drawing: a guess, the AD 43 board drawn, and the guess answered later in the class, never marked.
  drawn: {
    dir: PERSONAL, rects: false,
    async run({ page, p, rec }) {
      await openClass(page);
      await start(page);
      await p.waitBubble(/Boudicca/);
      await sleep(1600);
      await rec.begin();
      rec.mark("a");
      await sleep(900);
      await p.tap(/Boudicca/);
      await p.waitLine(/In AD 43/);
      await p.waitBubble(/^Next$/);            // the board is drawn
      await sleep(900);
      rec.mark("b");
      await p.tap(/^Next$/);
      await p.waitLine(/You said/);
      await sleep(300);
      rec.mark("c");
      await sleep(3600);                       // "You said "Boudicca's revolt". She fought, but Rome stayed." as the next board starts
      rec.mark("d");
      return { segments: [["a", "b"], ["c", "d"]], poster: 6.0, tail: 0.4 };
    },
  },
  // 3: wrong twice: back to the sketch with why, then another way in (an example), then right.
  twice: {
    dir: PERSONAL, rects: false,
    async run({ page, p, rec }) {
      await openClass(page);
      await start(page);
      await p.tap(/Boudicca/, 500);
      await p.toQuestion(/None: the invasion failed/);
      await rec.begin();
      rec.mark("a");
      await sleep(900);
      await p.tap(/A small corner/);
      await p.waitLine(/Not a corner/);
      await p.waitBubble(/^Next$/);
      await sleep(1700);
      await p.tap(/^Next$/);
      await p.waitBubble(/None: the invasion failed/);
      await sleep(900);
      await p.tap(/None: the invasion failed/);
      await p.waitLine(/Another way in/);
      await p.waitBubble(/^Next$/);
      await sleep(2200);                       // the other way in: Caesar's try failed, Claudius's worked
      await p.tap(/^Next$/);
      await p.waitBubble(RIGHT.q1);
      await sleep(700);
      await p.tap(RIGHT.q1);
      await sleep(1900);
      rec.mark("b");
      return { segments: [["a", "b"]], poster: 7.5, tail: 0.4 };
    },
  },
  // 4: Practice for you: five from their trickiest skills; a wrong pick moves that skill to the next question ("The
  // trickiest one right now"); the last two off camera; then what moved.
  practice: {
    dir: PERSONAL, rects: false,
    async run({ page, p, rec }) {
      await openAt(page, "home-review");
      await page.getByText("Practice", { exact: true }).last().click();
      await sleep(1500);
      const choice = (re) => page.locator("button.choice:visible").filter({ hasText: re }).first();
      const next = (re = /^(Next|See what moved)$/) => page.locator("button:visible").filter({ hasText: re }).first();
      await rec.begin();
      rec.mark("a");
      await sleep(1300);                       // Practice for you: 5 questions from where you are now
      await page.getByRole("button", { name: "Start" }).first().click();
      await choice(/Almost all of it/).waitFor({ state: "visible" });
      await sleep(1300);
      await choice(/Almost all of it/).click();
      await sleep(1300);
      await next().click();
      await choice(/The Normans/).waitFor({ state: "visible" });
      await sleep(1200);
      await choice(/The Normans/).click();      // wrong: the skill drops
      await sleep(1800);
      await choice(/Angles, Saxons and Jutes/).click();
      await sleep(1100);
      await next().click();
      await page.getByText("The trickiest one right now").first().waitFor({ state: "visible" });
      await sleep(2000);                       // the next question is on that skill
      rec.mark("b");
      for (let i = 0; i < 3; i++) {
        const right = page.locator("button.choice:visible").filter({ hasText: /^(AD 410|Unite under King Alfred|He was killed, and William won|Almost all of it|Angles, Saxons and Jutes|His nobles)$/ }).first();
        await right.click();
        await sleep(700);
        await next().click();
        await sleep(900);
      }
      await page.getByText("What moved").first().waitFor({ state: "visible" });
      await sleep(300);
      rec.mark("c");
      await sleep(3000);                       // what moved, skill by skill
      rec.mark("d");
      return { segments: [["a", "b"], ["c", "d"]], poster: 3.6, tail: 0.4 };
    },
  },

  // ---- Challenge 02's bounce: the same dive in the 27 Nov lab, spheres glued (Old spheres) and spheres free ----
  "drift-glued": { dir: CHALLENGES, name: "drift-glued", webm: false, before: true, run: (a) => dive(a, true) },
  "drift-bounce": { dir: CHALLENGES, name: "drift-bounce", webm: false, before: true, run: (a) => dive(a, false) },

  // ---- the befores: the same three moments in the app before the fixes (BEFORE above) ----
  // 1: a right answer showed for 1.3 s, then the class moved on by itself.
  "before-1": {
    dir: CHALLENGES, name: "before-1", webm: false, before: true,
    async run({ page, p, rec }) {
      await openClass(page, BEFORE);
      await start(page);
      await p.tap(/Boudicca/, 500);
      await p.toQuestion(RIGHT.q1);
      await rec.begin();
      rec.mark("a");
      await sleep(1000);
      await p.tap(RIGHT.q1);
      await p.waitLine(/^Yes\./);
      await p.waitFor(async () => !/^Yes\./.test(await p.line()), 6000, "the class moving on");
      await sleep(1600);                       // already the next part
      rec.mark("b");
      return { segments: [["a", "b"]], poster: 1.4 };
    },
  },
  // 2: the right answer sat in the middle every time: three questions, each as it comes up.
  "before-2": {
    dir: CHALLENGES, name: "before-2", webm: false, before: true,
    async run({ page, p, rec }) {
      await openClass(page, BEFORE);
      await start(page);
      await p.tap(/Boudicca/, 500);
      await rec.begin();
      for (const [k, q] of [["1", RIGHT.q1], ["2", RIGHT.q2], ["3", RIGHT.q3]]) {
        await p.toQuestion(q);
        await sleep(300);
        rec.mark(`q${k}`);
        await sleep(2000);
        rec.mark(`e${k}`);
        await p.tap(q);
      }
      return { segments: [["q1", "e1"], ["q2", "e2"], ["q3", "e3"]], poster: 1.0 };
    },
  },
  // 3: Practice for you, a right answer: its Next sat under the screen's edge, only the grey "Next: ..." line in view.
  "before-3": {
    dir: CHALLENGES, name: "before-3", webm: false, before: true,
    async run({ page, rec }) {
      await page.goto(`${BEFORE}/?screen=home-review`, { waitUntil: "networkidle" });
      await page.waitForFunction(() => document.documentElement.dataset.link !== "opening", null, { timeout: 30000 }).catch(() => {});
      await sleep(1500);
      await page.getByRole("button", { name: "Start" }).first().click();
      await page.getByText("Almost all of it", { exact: true }).first().waitFor({ state: "visible" });
      await sleep(1500);
      await rec.begin();
      rec.mark("a");
      await sleep(1100);
      await page.getByText("Almost all of it", { exact: true }).first().click();
      await sleep(3400);                       // explained, and no Next in view
      rec.mark("b");
      return { segments: [["a", "b"]], poster: 3.6 };
    },
  },
};

// ---- recording ----------------------------------------------------------------------------------------------------
/** The dive lab at 6364018: Today's card swells into the class board and Orbit travels down to his spot on it. `glued`:
 *  the Old spheres switch on, so his spheres are carried with him (the 17 Nov app). One dive, then a hard cut. */
async function dive({ page, rec }, glued) {
  await page.goto(`${DIVE}/dive.html`, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: ".lab { display: none !important; }" });
  if (glued) await page.evaluate(() => document.getElementById("old").click());
  await sleep(1800);
  await rec.begin();
  rec.mark("a");
  await sleep(900);
  await page.locator("#card").click();
  await page.waitForFunction(() => window.diveLab && window.diveLab.onBoard && !window.diveLab.active, null, { timeout: 8000 });
  await sleep(1600);                       // he lands and his spheres settle
  rec.mark("b");
  // the dive is a fifth of a second, too quick to see the spheres trail or not, so both play at 0.4x (the page says so)
  return { segments: [["a", "b"]], poster: 0.5, tail: 0, speed: 0.4 };
}

async function recordOne(browser, id) {
  const spec = SPECS[id];
  const scratch = `test-results/orbit-clip/${id}`;
  fs.rmSync(scratch, { recursive: true, force: true });
  fs.mkdirSync(scratch, { recursive: true });
  const vp = spec.viewport ?? { width: 390, height: 844 };   // the phone, or a spec's own (the wide lab)
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, locale: "en-GB" });
  const frames = [];   // { t (browser clock, s), file }
  let lag = Infinity;  // smallest (arrival - browser stamp): how late the browser clock runs behind ours
  const marks = {};
  let result, endAt;
  const files = {};
  try {
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    let recording = false;
    cdp.on("Page.screencastFrame", async (f) => {
      if (recording) {
        const arrived = Date.now() / 1000;
        lag = Math.min(lag, arrived - f.metadata.timestamp);
        const file = `f${String(frames.length + 1).padStart(5, "0")}.jpg`;
        frames.push({ t: f.metadata.timestamp, file });
        fs.writeFileSync(`${scratch}/${file}`, Buffer.from(f.data, "base64"));
      }
      await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
    });
    const rec = {
      async begin() { recording = true; await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: vp.width * 2, maxHeight: vp.height * 2, everyNthFrame: 1 }); },
      mark(name) { marks[name] = Date.now() / 1000; },
    };
    result = await spec.run({ page, p: player(page), rec, files });
    await sleep(150);
    await cdp.send("Page.stopScreencast").catch(() => {});
    recording = false;
    endAt = Date.now() / 1000;
  } finally {
    await ctx.close().catch(() => {});
  }
  if (frames.length < 10) throw new Error(`${id}: only ${frames.length} frames`);

  // the screencast only sends a frame when something changes: give each frame its real duration
  const t0 = frames[0].t;
  const stamps = frames.map((f) => f.t - t0);
  const total = endAt - lag - t0;
  const list = frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(1 / 120, (stamps[i + 1] ?? total) - stamps[i]).toFixed(4)}`);
  list.push(`file '${frames.at(-1).file}'`);
  fs.writeFileSync(`${scratch}/list.txt`, list.join("\n") + "\n");
  const rel = (m) => marks[m] - lag - t0;
  fs.writeFileSync(`${scratch}/marks.json`, JSON.stringify({ lag, total, marks: Object.fromEntries(Object.keys(marks).map((m) => [m, +rel(m).toFixed(3)])) }, null, 1));
  console.log(id, "frames", frames.length, "seconds", total.toFixed(1), "marks", JSON.stringify(Object.fromEntries(Object.keys(marks).map((m) => [m, +rel(m).toFixed(2)]))));
  return { scratch, segs: result.segments.map(([a, b]) => [rel(a), rel(b)]), poster: result.poster, speed: result.speed ?? 1, files, matchLoop: result.matchLoop, tail: result.tail ?? TAIL };
}

// ---- assembling and closing the loop, then the site's encodes -----------------------------------------------------
function ff(args) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
}

function assemble(scratch, segs, speed = 1, tail = TAIL) {
  // a constant 30 fps master of the whole run
  ff(["-f", "concat", "-safe", "0", "-i", `${scratch}/list.txt`, "-vf", `fps=${FPS},format=yuv420p`, "-c:v", "libx264", "-crf", "8", "-preset", "veryfast", `${scratch}/master.mp4`]);
  const q = (s) => Math.round(s * FPS) / FPS;
  const parts = [];
  const lens = [];
  segs.forEach(([a, b], i) => {
    const A = q(a), B = q(b);
    parts.push(`[0:v]trim=start=${A}:end=${B},setpts=(PTS-STARTPTS)/${speed},fps=${FPS},settb=1/${FPS}[s${i}]`);
    lens.push((B - A) / speed);
  });
  let last = "s0", len = lens[0];
  for (let i = 1; i < segs.length; i++) {
    parts.push(`[${last}][s${i}]xfade=transition=fade:duration=${XFADE}:offset=${(len - XFADE).toFixed(4)}[x${i}]`);
    len = len + lens[i] - XFADE; last = `x${i}`;
  }
  // tail 0: no closing fade, the loop's end meets its start in a hard cut (bestLoop picked the pair so the cut is small)
  if (!tail) {
    parts.push(`[${last}]null[out]`);
    ff(["-i", `${scratch}/master.mp4`, "-filter_complex", parts.join(";"), "-map", "[out]", "-c:v", "libx264", "-crf", "8", "-preset", "veryfast", "-pix_fmt", "yuv420p", `${scratch}/loop.mp4`]);
    return len;
  }
  // close the loop: the last frame holds, then fades into the first frame (a still of frame 0). The fade is one frame
  // shorter than the still so its final frame is the first picture exactly (xfade never quite reaches 100% on its last frame).
  const n = Math.round(tail * FPS);
  const fade = ((n - 1) / FPS).toFixed(4);
  parts.push(`[${last}]split[m1][m2]`);
  parts.push(`[m1]tpad=stop_mode=clone:stop_duration=${tail},fps=${FPS},settb=1/${FPS}[mh]`);
  parts.push(`[m2]trim=end_frame=1,setpts=PTS-STARTPTS,loop=loop=${n}:size=1,trim=end_frame=${n},setpts=PTS-STARTPTS,fps=${FPS},settb=1/${FPS}[f0]`);
  parts.push(`[mh][f0]xfade=transition=fade:duration=${fade}:offset=${len.toFixed(4)}[out]`);
  ff(["-i", `${scratch}/master.mp4`, "-filter_complex", parts.join(";"), "-map", "[out]", "-c:v", "libx264", "-crf", "8", "-preset", "veryfast", "-pix_fmt", "yuv420p", `${scratch}/loop.mp4`]);
  return len + tail;
}

async function main() {
  const arg = process.argv[2];
  if (!arg || (arg !== "all" && !SPECS[arg])) { console.error(`usage: node scripts/capture/orbit-clip.mjs <${Object.keys(SPECS).join("|")}|all>`); process.exit(1); }
  if (arg === "all") {
    // one process per loop: one Chrome each, so a failed loop cannot leave a hung browser for the next
    for (const id of Object.keys(SPECS)) {
      const r = spawnSync(process.execPath, [process.argv[1], id], { stdio: "inherit" });
      if (r.status !== 0) { console.error(`${id} failed`); process.exit(1); }
    }
    return;
  }
  const spec = SPECS[arg];
  if (!spec.before) await assertPinned(PREVIEW);
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist", "--force-device-scale-factor=2"] });
  try {
    const { scratch, segs, poster, speed, files, matchLoop, tail } = await recordOne(browser, arg);
    if (matchLoop) {
      // the master is built by assemble(); build it once here to search it, then cut the one stretch at the best pair
      ff(["-f", "concat", "-safe", "0", "-i", `${scratch}/list.txt`, "-vf", `fps=${FPS},format=yuv420p`, "-c:v", "libx264", "-crf", "8", "-preset", "veryfast", `${scratch}/master.mp4`]);
      segs[0] = bestLoop(`${scratch}/master.mp4`, segs[0][0], segs[0][1], matchLoop);
    }
    const dur = assemble(scratch, segs, speed, tail);
    const posterAt = poster === "end" ? +(dur - tail - 0.2).toFixed(2) : poster;   // "end": the last still moment before the closing fade
    const name = spec.name ?? arg;
    fs.mkdirSync(spec.dir, { recursive: true });
    const out = `${spec.dir}/${name}`;
    const r = spawnSync("bash", ["scripts/encode-video.sh", `${scratch}/loop.mp4`, out, String(spec.encodeWidth ?? 780), String(posterAt), "0"], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(r.stderr);
    if (spec.webm === false) fs.rmSync(`${out}.webm`, { force: true });
    if (spec.dir === LOOPS && spec.rects !== false && !files.keepRects) fs.writeFileSync(`${out}.rects.json`, JSON.stringify(files.rects ?? [], null, 2) + "\n");
    console.log(arg, "loop", dur.toFixed(2), "s ->", out);
    process.stdout.write(r.stdout);
  } finally {
    await browser.close().catch(() => {});
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
