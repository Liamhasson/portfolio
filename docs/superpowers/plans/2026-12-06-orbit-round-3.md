# Orbit round 3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Orbit's Problem around the Duolingo and Knowunity loops, give the Solution one floating phone with
one reel, and make Character's comic and moods move.

**Architecture:** Same components, reworked in place: `problem.tsx`, `solution.tsx` + `solution-pin.ts` (pure motion
maths), `character.tsx`. New recordings come from the existing capture scripts (`orbit-clip.mjs`, `orbit-poses.mjs`),
with the seamless-loop finder shared. Every task ends with a preview Liam sees and his go before the next.

**Tech Stack:** Next.js 16, React 19, three.js (PhoneStage), Vitest + jsdom, Playwright (capture and e2e), ffmpeg.

**Spec:** `docs/superpowers/specs/2026-12-06-orbit-round-3-design.md` (amends
`docs/superpowers/specs/2026-12-05-orbit-case-study-design.md`).

**Execution:** native (Liam, standing: no subagent team; I build each task, do one own review round, then preview).

## Global Constraints

- Work in the `orbit` worktree, branch
  `feat/orbit-case-study`. Never push or merge without Liam's OK.
- Copy: no "X, not Y" contrasts and no comma-stacked triplets (exception Liam kept: "Grades the question, not them.").
  The learner is **they**, never she or her; Orbit is he.
- Never invent facts. On-page claims come from checked sources or Liam's recordings. Sources are clickable links.
- No glow, particles, serif or italic. Liam's words in Geist / Geist Mono; Caveat, Inter, Bricolage only inside product
  pieces. No prices.
- Device screens show the whole screen, never cropped.
- The Orbit app repo, the lab and `public/case-studies/orbit/app/` (the snapshot) are read-only.
- No personal data or `/Users`/`~/` paths in committed files. Raw recordings stay on Liam's Mac.
- Videos: 780 × 1688 app screens at 30 fps; H.264 High L4.0 `-crf 30 -preset slow -movflags +faststart` + AV1 webm
  `libsvtav1 -crf 48 -preset 5`, typed with `av1Type(level)` from the webm's own av1C level; `.jpg` poster.
- Captures run headless: `chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal",
  "--ignore-gpu-blocklist"] })`. Capture scratch lives in `test-results/` (gitignored; e2e runs wipe it).
- Every loop pauses off screen; reduced motion shows posters and stills, nothing moves.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A fast trackpad flick through the Solution:** the phone sweeps smoothly to the new pose and lands softly; no
   jump, no overshoot past the target. Pinned by `springStep` tests in Task 3.
2. **A long frame gap** (tab hidden, then back; a slow device): the spring must not explode or teleport. `springStep`
   clamps `dt` to 1/20 s. Test in Task 3.
3. **Resizing across 1100 px while in the Solution:** pin and stacked layouts swap cleanly, nothing stuck mid-pose,
   the reel keeps playing. Test in Task 3.
4. **Reduced motion switched on while on the page:** the drift stops, the phone settles still, the reel and every
   loop pause on their posters. Tests in Tasks 3 and 5.
5. **Many videos at once on an iPhone** (12 moods, 3 panels, the reel): only what is on screen plays. Tested in Task 5
   (off screen → paused) and checked by hand on Liam's phone over the LAN link.

---

### Task 1: Problem

**Files:**
- Modify: `src/components/case-study/orbit/problem.tsx`, `src/components/case-study/orbit/orbit.css` (Problem rules),
  `src/content/case-studies/orbit-media.ts`, `src/components/case-study/lazy-video.tsx`
- Test: `src/components/case-study/orbit/problem.test.tsx` (rewritten), `src/content/case-studies/orbit-media.test.ts`

**Interfaces:**
- Produces: `ORBIT_PROBLEM_CLIPS: Record<"duolingo" | "knowunity", Media>` (src `/case-studies/orbit/problem/<id>.mp4`,
  poster `.jpg`, alt, 780 × 1688) in `orbit-media.ts`; `PROBLEM_LINE`, `PROBLEM_APPS` in `problem.tsx`.
- `LazyVideo` gains optional `webm?: string; webmType?: string`: when given, the video gets a `<source type={webmType}>`
  for the webm before the mp4 (load logic unchanged: sources are set on load, as `src` is today).
- `ProblemLoop` / `ORBIT_PROBLEM_LOOP` leave the page; their files stay (Business, Task 9, decides).

- [ ] **Step 1: Measure the Duolingo caption's number.** From the raw recording (Liam's Downloads, not committed), find
  the first frame of "Lesson complete!" and the first frame of the home screen after it; the whole seconds between
  them is N. Caption: `"N seconds of rewards after one lesson."`
- [ ] **Step 2: Check the Duolingo App Store link.** `https://apps.apple.com/app/id570060128` must answer 200 and be
  Duolingo; if not, find its real App Store page.
- [ ] **Step 3: Write the failing tests** (replace the old Problem tests):
  - `"a Problem section, titled, with the problem line"`: `h2` is "Problem"; `.display` is
    `"Most study apps are designed to keep you coming back."`.
  - `"two apps in order, Duolingo then Knowunity: label, caption, source link"`: captions are N's line and
    `"One free board. Next one in 5 days."`; sources `"Duolingo, recorded 5 Dec 2026"` and
    `"Knowunity, recorded 5 Dec 2026"`, each an `<a target="_blank" rel="noopener noreferrer">` to its store page.
  - `"each app's loop is a muted, looping, inline video with its poster, webm before mp4, and the files exist"`.
  - `"no story lines, no fact strip, no Orbit phone"`: no `.story`, `.gap3`, `.us`, no text "remake".
  - Keep as they are: the two reviews test, the prices test, the text budget (≤ 60 words).
  - `orbit-media.test.ts`: both problem webms carry `av1Type(AV1_LEVEL.loops)`.
- [ ] **Step 4: Run them, expect FAIL.** `npx vitest run src/components/case-study/orbit/problem.test.tsx`
- [ ] **Step 5: Build it.** Layout per spec §3: line; `.apps` grid of two figures (flat rounded screen with a 1u
  `--line` ring, the whole 780 × 1688 frame, `LazyVideo` with webm); label, caption, source under each; the reviews
  below. Below 1100 px the two screens stay side by side, the reviews stack.
- [ ] **Step 6: Run the tests, expect PASS.** Then all Orbit tests: `npx vitest run src/components/case-study/orbit src/content/case-studies`
- [ ] **Step 7: Own review round** against spec §3 and the Global Constraints; fix what it finds.
- [ ] **Step 8: Commit** `feat(orbit): Problem shows Duolingo and Knowunity, with the problem line`
- [ ] **Step 9: Preview.** Screenshots at 1440 × 900 and 390 × 844 (headless), plus the dev link; Liam's go.

### Task 2: The reel

**Files:**
- Modify: `scripts/capture/orbit-clip.mjs` (a new `end` take and a `reel` assembly), `src/content/case-studies/orbit-media.ts`
- Create: `public/case-studies/orbit/loops/end.*` (scratch only if the reel uses it), `public/case-studies/orbit/loops/reel.{mp4,webm,jpg}`
- Test: `src/content/case-studies/orbit-media.test.ts`

**Interfaces:**
- Produces: `ORBIT_REEL: Media` (src `/case-studies/orbit/loops/reel.mp4`, poster `reel.jpg`, 780 × 1688, alt naming the
  moments in order).

- [ ] **Step 1: Record the class end.** A new `end` spec in `orbit-clip.mjs`: play the class to its last question
  (or open it with the app's own `?class=` / `?cutout=` link if the recorder's notes say that's equivalent), answer
  right, and record through the class-end distortion wave until the screen is at rest.
- [ ] **Step 2: Assemble the reel**, about 25–30 s, from the snapshot-commit takes in this order: swell (Today and the
  swell in), guess (to "Hold on to that."), board (a short stretch of the drawing), ask (a right answer and the three
  in a row cutout), end (the wave). 0.25 s fades between moments, none at the loop's own seam if the last frame and
  the first are both at rest on calm screens; otherwise a 0.25 s fade there too. Encode per Global Constraints.
- [ ] **Step 3: Test**: `ORBIT_REEL`'s files exist, its webm's codec is `av1Type(AV1_LEVEL.loops)`, its duration is
  24–31 s (ffprobe in the test helper already used for codecs, or read the mp4's `mvhd`).
- [ ] **Step 4: Check frames** (a contact sheet every 2 s): every moment present, nothing cropped, no personal data.
- [ ] **Step 5: Commit** `feat(orbit): the Solution reel`
- [ ] **Step 6: Preview**: send Liam the reel mp4; his go.

### Task 3: Solution, one floating phone

**Files:**
- Modify: `src/components/case-study/orbit/solution-pin.ts`, `src/components/case-study/orbit/solution.tsx`,
  `src/components/case-study/orbit/orbit.css` (Solution rules)
- Delete: `src/app/lab/solution-feel/` (never committed)
- Test: `src/components/case-study/orbit/solution.test.tsx` (reworked)

**Interfaces:**
- Consumes: `ORBIT_REEL` (Task 2); `PhoneStage` (`pose`, `screen`, `still`, ref `setPose`); `HANDOFF`, `phoneScale`,
  `stackPose`, `pinProgress` (kept).
- Produces, in `solution-pin.ts` (pure):
  - `scrollPose(p: number, box: { width: number; height: number }): PhonePose` — yaw from `HANDOFF.yaw` to `+8` and
    pitch from `HANDOFF.pitch` to `3` along `easeInOut(p)`; scale from `phoneScale(box)` to `1.15 × phoneScale(box)`.
  - `drift(t: number): { y: number; yaw: number; roll: number }` — `6·sin(2πt/5.3)` px, `1.5·sin(2πt/6.1 + 1)`°,
    `0.8·sin(2πt/7.3 + 2)`°.
  - `springStep(x: number, v: number, target: number, dt: number): [x: number, v: number]` — critically damped,
    ω = 9 (settles within 2% in about 0.6 s); `dt` clamped to 1/20 s.
  - `SOLUTION_CHAPTERS` becomes the four steps; `SWAP_NUDGE`, `SWAP_SETTLE_S`, `swapNudge`, `pinPose`, `PIN_END` go.
- `SOLUTION_STEPS` becomes guess, ask, explain, teach, numbered 01–04, captions unchanged.

- [ ] **Step 1: Write the failing tests:**
  - `"four steps in order: guess, ask, explain, teach, numbered 01–04"`; chips on all four.
  - `"one reel on the phone: muted, inline, looping, webm before mp4, its poster"`; no other video in the section.
  - `"the screen never changes with the steps"`: scroll the steps past the line; the reel element is the same node,
    `currentTime` is never set, `src` unchanged.
  - `"scrollPose: the hero's pose at 0, yaw 8 and 1.15× at 1, |yaw| ≤ 35 and no step over 1° per 0.01 of p"`.
  - `"springStep: reaches 98% of a jump in 0.6 ± 0.1 s at 60 fps and never passes the target"`.
  - `"springStep: a 2 s frame gap moves no further than a 1/20 s step"`.
  - `"drift stays within ±6 px, ±1.5°, ±0.8° and doesn't repeat inside 30 s"` (sample 0–30 s at 1/30 s; no two
    samples ≥ 1 s apart within 0.05 of each other on all three).
  - `"on screen the reel plays and the loop runs; off screen both stop"`.
  - `"reduced motion, even switched on while here: no drift, no loop, the reel paused on its poster"`.
  - `"below 1100 px: one phone above the steps, drifting, playing the reel; crossing 1100 swaps layouts cleanly"`.
  - `"no WebGL2: the phone shows the reel's poster as its still"`.
  - Keep: the chip wording, links and small-print tests.
- [ ] **Step 2: Run, expect FAIL.** `npx vitest run src/components/case-study/orbit/solution.test.tsx`
- [ ] **Step 3: Build it.** One rAF loop, started by an IntersectionObserver on the section and stopped off it: each
  frame target = `scrollPose(pinProgress(...))`, each of yaw/pitch/scale follows via `springStep`, `drift(now)` is
  added, `setPose`. Steps scroll on the left; the step at the reading line brightens its caption (text only). Below
  1100 px: one phone at the section's top with `stackPose` + drift. Delete `src/app/lab/solution-feel/`.
- [ ] **Step 4: Run, expect PASS**, then all Orbit tests.
- [ ] **Step 5: Own review round** against spec §4; fix what it finds.
- [ ] **Step 6: Commit** `feat(orbit): the Solution phone floats and follows the scroll, one reel`
- [ ] **Step 7: Preview** on the production build (`npm run build`, `npx next start -p 3195`): desktop link and the LAN
  link for Liam's phone; tune the pose numbers with him; his go.

### Task 4: Character, comic

**Files:**
- Modify: `scripts/capture/orbit-poses.mjs` (comic loops), `src/content/case-studies/orbit-media.ts`,
  `src/components/case-study/orbit/character.tsx`, `src/components/case-study/orbit/orbit.css`,
  `docs/prototypes/orbit-mockups.html` (the line)
- Create: `scripts/capture/orbit-loop-match.mjs` (moved from `orbit-clip.mjs`: `bestLoop`), used by both scripts
- Create: `public/case-studies/orbit/comic/panel-{1,2,3}.{mp4,webm,jpg}`
- Test: `src/components/case-study/orbit/character.test.tsx`

**Interfaces:**
- Produces: `ORBIT_COMIC_MEDIA` entries gain `poster` and point `src` at the mp4 (900 × 1125); `CHARACTER_LINE =
  "Orbit is their older sibling."`.

- [ ] **Step 1: Move `bestLoop`** into `orbit-loop-match.mjs`, import it back in `orbit-clip.mjs`; re-run nothing yet.
- [ ] **Step 2: Record the panels.** Each panel's Orbit is screencast from the preview's `character.html` in today's
  pose, on the panel's own ground colour (read from `orbit.css`), at today's size and place; a long take (≥ 12 s),
  then `bestLoop` picks a 3.5–5 s seamless stretch (hard cut). The phone layers are composited with ffmpeg exactly as
  today's stills place them; panel 1's phone screen plays the board loop inside its screen. Encode per Global
  Constraints; posters are the frame today's PNG shows.
- [ ] **Step 3: Write the failing tests:** `"three panels, each a muted, looping, inline video with its poster, the
  lettering in order"`; `"no ring on the panels"` (the `.panel::after` rule is gone: read `orbit.css`);
  `"the opening line is Orbit is their older sibling."`; `"panels play only on screen; reduced motion: posters"`.
- [ ] **Step 4: Run, expect FAIL**; build: `LazyVideo` (with webm) in each panel, the ring rule removed, the line
  changed here and on the board; run, expect PASS.
- [ ] **Step 5: Own review round**; **commit** `feat(orbit): the comic moves, no ring, the new line`
- [ ] **Step 6: Preview**; Liam's go.

### Task 5: Character, moving moods

**Files:**
- Modify: `scripts/capture/orbit-poses.mjs` (mood loops), `src/content/case-studies/orbit-media.ts`,
  `src/components/case-study/orbit/character.tsx`, `src/components/case-study/orbit/orbit.css`
- Create: `public/case-studies/orbit/poses/<mood>.{mp4,webm,jpg}` × 12
- Test: `src/components/case-study/orbit/character.test.tsx`

**Interfaces:**
- Produces: `ORBIT_POSES` entries gain `video: string` and `poster: string` (the PNGs stay for the hero and the alt).

- [ ] **Step 1: Record the moods.** For each mood: click its pill, settle 2.4 s, screencast ≥ 12 s on the tile's ink
  ground `#171a2e`, cropped to the shared pose box; `bestLoop` picks a 2.5–4 s seamless stretch. Encode; poster = the
  frame matching today's PNG.
- [ ] **Step 2: Write the failing tests:** `"twelve tiles, each a muted, looping, inline video with its poster and its
  name, in the app's order"`; `"a tile's video plays only while the tile is on screen"`; `"reduced motion: every tile
  on its poster"`.
- [ ] **Step 3: Run, expect FAIL**; build with `LazyVideo` per tile; run, expect PASS.
- [ ] **Step 4: Check the seam:** at 100% zoom on desktop and phone, no visible box edge around a tile's video; if
  there is one, soften the video's edges with a CSS `mask-image` radial fade.
- [ ] **Step 5: Phone check** on Liam's iPhone over the LAN link: all on-screen tiles play smoothly. If not, switch to
  one grid video per layout (4 × 3 and 3 × 4) with the names as HTML, and re-test.
- [ ] **Step 6: Own review round**; **commit** `feat(orbit): the twelve moods move`
- [ ] **Step 7: Preview**; Liam's go.

### Task 6: Clean-up and whole-page check

**Files:**
- Delete (only if nothing else imports them): `ORBIT_LOOPS` entries guess/board/ask/explain/teach and their files,
  `ORBIT_SOLUTION_STILLS` and `public/case-studies/orbit/solution/` (the swell loop stays: the hero uses it and its
  rects). Keep the challenge loops.
- Modify: `src/content/case-studies/orbit-media.test.ts`

- [ ] **Step 1:** `grep` for each removed name and file across `src`, `scripts`, `e2e`; delete only what's unused.
- [ ] **Step 2:** `npx vitest run` (all), `npm run build`, `npx playwright test e2e/case-studies.spec.ts` (the known
  "orbit sits in its world" failure is pre-existing for every study; report it, don't chase it).
- [ ] **Step 3:** Headless scroll-through at 1440 × 900 and 390 × 844 with screenshots per block; console clean.
- [ ] **Step 4: Commit** `chore(orbit): remove the unused step loops`; final preview link for Liam.

**Not in this plan:** the phone back camera (`phone3d.ts`, built, uncommitted) waits for Liam's own OK; its lab page
`src/app/lab/phone-back` is deleted before that commit.
