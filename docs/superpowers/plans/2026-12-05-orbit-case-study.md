# Orbit Case Study Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Orbit as the sixth finished case study at `/orbit`: a 3D-phone hero with Orbit breaking out, the app's
best moments as recorded loops in a pinned phone, a live character section, and the shared frame.

**Architecture:** Same frame as every study (`CaseStudyPage`: hero · at a glance · own middle · challenges · impact ·
next). The middle is `orbit.mdx` with Orbit's own components in `src/components/case-study/orbit/`. The phone is a
TypeScript port of `buildPhone()` from the Cyvore repo's `devices3d.js` (three.js); its screen is a `<video>` placed
on the glass with CSS `matrix3d`. Orbit himself is the app's real engine, loaded from a snapshot of the Orbit repo in
`public/case-studies/orbit/app/`.

**Tech Stack:** Next.js 16.3.8 (read `node_modules/next/dist/docs/` before writing route code — AGENTS.md), React
19.2, three 0.186.1, GSAP 3.15, Lenis 1.3, Vitest, Playwright (headless only).

**Spec:** `docs/superpowers/specs/2026-12-05-orbit-case-study-design.md`

## Global Constraints

- Task 1 (the board) gates everything else: nothing past Task 1 starts before Liam approves the board, picks the mood
  grid's ground (O5) and names the Tools (O6). O1–O4 are decided (spec §2).
- Quality bar: moto-card.com / oryzo.ai / lusion.co; highest-quality option, no shortcuts.
- No glow, no particles, no serif, no italic. Liam's words in Geist / Geist Mono only; Bricolage Grotesque, Inter and
  Caveat only inside product pieces.
- Visuals show the final result only.
- Every fact on the page traces to a source listed in the spec header; nothing from the "Don't say" list; no prices;
  never "always ready" as a selling point.
- Research chips only as spec §3.2; no completion, engagement or retention claim; no Knowunity whiteboard claim until
  Liam's recording exists. Text budget per spec §3.1 (≤ 40 words of Liam's text per block).
- Simulated testers: "8 simulated testers on the real build"; counts ("8 of 8"), never percentages, never quote marks
  around their words.
- Unbuilt features (business flow) are labelled as design, not shipped.
- All browser runs headless; never open a visible window.
- Reduced motion and no-WebGL2 get a still of the final composed frame.
- Screen budget per spec §3: total 13.8, `screenCap: 14` (Liam, 5 Dec).
- Commit on branch `feat/orbit-case-study` from `origin/main` (local main may be behind). Never push or merge
  without Liam's OK.

## Review Focus

1. A phone or tab that loses its WebGL context mid-scroll (iOS does this) — the flat still must take over with no
   blank box (Task 4 test `falls back to the still when the context is lost`).
2. A slow network where a loop hasn't loaded when its Solution chapter arrives — the poster shows, never an empty
   glass (Task 7 test `shows the poster until the loop can play`).
3. Visitor scrolls fast through the hero before the 4 s break-out ends — Orbit must land in his outside spot, not stay
   clipped inside the screen (Task 5 test `jumps to the end state when scrolled past`).
4. The live embed swallowing scroll on a phone — a vertical swipe on it must scroll the portfolio (Task 8 e2e
   `a vertical swipe over Orbit scrolls the page`).
5. The snapshot's engine failing to load (404, CSP) — the hero still shows phone + cards, with Orbit's still PNG
   (Task 5 test `uses Orbit's still when the engine fails`).

---

### Task 1: The board (Liam approves before any build)

**Files:**
- Create: `docs/prototypes/orbit-mockups.html` (+ `docs/prototypes/orbit-mockups/` for its images)

**Interfaces:** Produces the approved copy, angles, timings and O1–O6 answers that every later task uses.

- [ ] **Step 1:** Draw frames at 1440×900 and 390×844 for every block in spec §3, in Orbit's night world, with the
  draft copy from the spec. The hero as a 5-frame storyboard (load, snap, break-out start, break-out end, idle) using a
  still of the /3d phone and real app screenshots from the preview.
- [ ] **Step 2:** For O5 draw the mood grid twice (ink `#171a2e`, pale warm ground). Draw the home grid as decided
  (O2): Cyvore teaser 01, Orbit 02, the rest down one, the Coming soon card at 08. No sketch-to-final strip (O1).
- [ ] **Step 3:** Check the board headless at both widths: no overflow, every image loads.
- [ ] **Step 4:** Commit (`docs(orbit): the case study board for Liam`), send Liam the board, record his answers in the
  spec's §2 table. **Stop until approved.**

### Task 2: The study exists (data, route, world, snapshot)

**Files:**
- Modify: `src/lib/case-studies/types.ts` (`CaseSlug` + `"orbit"`), `src/lib/projects.ts`, `src/lib/projects.test.ts`,
  `src/lib/site.ts`, `src/lib/site.test.ts`, `src/components/case-study/next-project.tsx` (`or-` peek),
  `src/components/case-study/worlds.css`, `src/content/case-studies/content.test.ts`, `e2e/case-studies.spec.ts`
- Create: `src/content/case-studies/orbit.ts`, `orbit.entry.ts`, `orbit.mdx`, `src/app/(case-studies)/orbit/page.tsx`,
  `src/components/case-study/orbit/orbit.css`, `scripts/orbit-snapshot.mjs`, `public/case-studies/orbit/app/**`

**Interfaces:**
- Produces: `orbit: CaseStudy` (copy from the approved board, `screenCap: 14`, budget `{ hero: 1.5, atAGlance: 0.3,
  problem: 1.5, signature: 4, supporting: 4.1, challenges: 1.2, outcome: 0.5, next: 0.7 }`), `orbitEntry:
  CaseStudyEntry`, the world `[data-world="orbit"]` with tokens `--night #0d1020 --panel #151a30 --line #262c48
  --ink #eef0f8 --muted #9aa1bd --being #ff8a4c`, and `/case-studies/orbit/app/` serving `character.html` + `js/`.
- `scripts/orbit-snapshot.mjs [ref=HEAD]`: `git archive <ref>` of `character.html js styles.css icons` from the Orbit
  repo into `public/case-studies/orbit/app/`, writes `SNAPSHOT.txt` with the full commit hash.

- [ ] **Step 1: Failing tests.** In `content.test.ts` add `orbit` first in `studies`. In `projects.test.ts`:
  `liveProjects` slugs equal `["orbit", "nordic-logic", "eventread", "cyvore", "marni-came", "pulse"]`;
  `nextProject("orbit").slug` is `"nordic-logic"`; `nextProject("pulse").slug` and `nextProject("cyvore-new").slug`
  are `"orbit"`. In `site.test.ts`: `PAGES` contains `"/orbit"`; the sitemap excludes `/case-studies/orbit/app`. In
  `e2e/case-studies.spec.ts` add `["orbit", "Nordic Logic", "nordic-logic", "Built for one date in her
  calendar."]` to `loop`, and change Pulse's row to lead to `["Orbit", "orbit", …]`.
- [ ] **Step 2:** Run `npx vitest run src/content src/lib` — expect FAIL (`orbit` not found).
- [ ] **Step 3:** Implement the files above; `orbit.mdx` holds placeholder `MiddleBlock`s titled Problem, Solution,
  Character, Business, How it was built; run `node scripts/orbit-snapshot.mjs <commit Liam approves>`.
- [ ] **Step 4:** `npx vitest run` — expect PASS; `npx playwright test -c playwright.case-studies.config.ts -g orbit`
  — expect PASS (full frame, next project link).
- [ ] **Step 5:** Commit `feat(orbit): the study's frame, world and app snapshot`.

### Task 3: Loops and poses

**Files:**
- Create: `scripts/capture/orbit-clip.mjs`, `scripts/capture/orbit-poses.mjs`, `src/content/case-studies/orbit-media.ts`,
  `public/case-studies/orbit/loops/{swell,guess,board,ask,explain,teach}.{mp4,webm,jpg,rects.json}`,
  `public/case-studies/orbit/poses/{calm,search,think,combo,explain,proud,sleep,wrong,focus,stuck,shelter,recovered}.png`,
  `public/case-studies/orbit/comic/panel-{1,2,3}.png`, `public/case-studies/orbit/challenges/{1,2,3}.mp4`

**Interfaces:**
- Produces: `type LoopId = "swell" | "guess" | "board" | "ask" | "explain" | "teach"`; `ORBIT_LOOPS: Record<LoopId, Media & { rects:
  string }>`; `type Mood` (the 12 ids from the app's `MOODS`); `ORBIT_POSES: Record<Mood, Media & { label: string }>`
  with labels Calm, Searching, Thinking, Combo, Explain, Proud, Sleeping, Wrong, Again, Stuck, Still stuck, Got it.
- `orbit-clip.mjs <loop>` records the preview at the snapshot's commit at 390×844, DPR 2, CDP screencast (pattern:
  `cyvore-new-clip.mjs`), by **playing the class** from `?screen=home` (the `?screen=` links open on the first question in a fresh browser):
  swell = tap Start; guess = the guess and "Hold on to that."; board = AD 43 drawing with the guess called back;
  ask = "Back to AD 43…" answered right, with the cutout; explain = a wrong answer, "I'd have picked that one too.",
  then "There it is."; teach = a strong class's end → Teach Orbit. It writes `rects.json`: `{ id: string; x: number; y: number; w: number; h: number }[]` in
  screen px for the hero cards' landing spots (`test-chip`, `answer-a`, `answer-b`, `tripped-card`, `cut-line`).
- Encode with `scripts/encode-video.sh <in> public/case-studies/orbit/loops/<id> 780 <poster-s> 1`.

- [ ] **Step 1: Failing test** `src/content/case-studies/orbit-media.test.ts`: every `ORBIT_LOOPS[id].src` and
  `.poster` and `.rects` file exists under `public/`; every `ORBIT_POSES` file exists; there are exactly 12 poses with
  the labels above in that order; every `alt` is longer than 10 characters.
- [ ] **Step 2:** `npx vitest run src/content/case-studies/orbit-media.test.ts` — expect FAIL.
- [ ] **Step 3:** Write both capture scripts, record, encode, write `orbit-media.ts`. Each loop's first and last frames
  match (no visible jump); no loop longer than 8 s; each loop ≤ 1.5 MB as MP4.
- [ ] **Step 4:** Re-run the test — expect PASS. Look at every loop and pose yourself (frames extracted to the
  scratchpad): right answers green, no eye shine, nothing cut off.
- [ ] **Step 5:** Commit `feat(orbit): the app's loops, moods and comic poses, recorded from the preview`.

### Task 4: The 3D phone

**Files:**
- Create: `src/components/case-study/orbit/phone3d.ts`, `src/components/case-study/orbit/phone3d.test.ts`,
  `src/components/case-study/orbit/phone-stage.tsx`, `src/components/case-study/orbit/phone-stage.test.tsx`

**Interfaces:**
- Produces:
  - `type PhonePose = { yaw: number; pitch: number; roll: number; x: number; y: number; scale: number }` (degrees, CSS px).
  - `screenMatrix(pose: PhonePose, view: { width: number; height: number; distance: number }): string` — the CSS
    `matrix3d(...)` that lays a 390×844 element onto the phone's glass; pure, same maths as `devices3d.js`
    (`DIST = 1100`, screen inset from `buildPhone()`).
  - `createPhone(canvas: HTMLCanvasElement, opts: { reduceMotion: boolean }): { setPose(p: PhonePose): void;
    render(): void; onContextLost(cb: () => void): void; dispose(): void }`.
  - `<PhoneStage pose={PhonePose} screen={ReactNode} still={Media} onReady?={() => void} />` — canvas + the 3D screen
    layer; shows `still` (an `<img>`) when reduced motion, no WebGL2, or context lost.

- [ ] **Step 1: Failing tests.** `phone3d.test.ts`: `screenMatrix` at the rest pose `{0,0,0,0,0,1}` returns a matrix
  whose 2D projection of the screen's four corners matches the glass rectangle of `buildPhone()` within 0.5 px;
  at `yaw: 18` the left edge is taller than the right. `phone-stage.test.tsx`: `shows the still under reduced motion`;
  `falls back to the still when the context is lost` (fire the lost callback → `<img>` visible, canvas hidden).
- [ ] **Step 2:** `npx vitest run src/components/case-study/orbit` — expect FAIL.
- [ ] **Step 3:** Port `rrShape`, `slab`, `plate`, `buildPhone` and the materials/RoomEnvironment set-up from
  `devices3d.js` (Cyvore repo, `review/sms`) into `phone3d.ts`; one renderer, renders only while intersecting.
- [ ] **Step 4:** Tests PASS; headless screenshot of a test page at 1440×900 compared by eye with
  `scanmysms-preview.vercel.app/3d/`'s phone (same body, bevel, light).
- [ ] **Step 5:** Commit `feat(orbit): the code-built phone, from the ScanMySMS study`.

### Task 5: The hero

**Files:**
- Create: `src/components/case-study/orbit/hero-visual.tsx`, `hero-timeline.ts`, `hero-timeline.test.ts`,
  `orbit-engine.ts`, `hero-visual.test.tsx`

**Interfaces:**
- Consumes: `PhoneStage`, `screenMatrix` (Task 4); `ORBIT_LOOPS`, `ORBIT_POSES` (Task 3).
- Produces:
  - `type HeroCard = { id: "test-chip" | "answer-a" | "answer-b" | "tripped-card" | "cut-line"; from: { x: number; y:
    number; z: number; rotY: number }; delay: number }` and `HERO_CARDS_DESKTOP` (5) / `HERO_CARDS_PHONE` (3: test-chip,
    answer-a, cut-line), values from the approved board.
  - `heroFrame(t: number, cards: HeroCard[], rects: Rect[]): { cards: { id: string; transform: string; opacity: number
    }[]; screenOn: boolean; orbit: "inside" | "leaving" | "outside" }` — pure; t in seconds; snap 0.6–2.2 s,
    break-out 2.2–4 s.
  - `loadOrbitEngine(base = "/case-studies/orbit/app"): Promise<{ createOrbit: Function; MOODS: string[] }>` via
    `import(/* webpackIgnore: true */ \`${base}/js/orbit.js\`)`.
  - `OrbitHeroVisual` (the entry's `HeroVisual`).

- [ ] **Step 1: Failing tests.** `hero-timeline.test.ts`: at t=0 every card is off its rect and the screen is off; at
  t=2.2 every card's transform equals its rect and `screenOn` is true; at t=4 `orbit` is `"outside"`; cards land in
  `delay` order. `hero-visual.test.tsx`: `jumps to the end state when scrolled past` (scroll event before 4 s →
  final frame); `uses Orbit's still when the engine fails` (mock `loadOrbitEngine` reject → `calm.png` visible);
  `shows the composed still under reduced motion`.
- [ ] **Step 2:** Run — expect FAIL.
- [ ] **Step 3:** Implement. Orbit's canvas sits above the phone, clipped to the glass until t=2.2, then unclipped;
  his travel uses the app's move runner ("Jump in" / "Come closer") so the motion is his own. Pointer: phone leans,
  Orbit's eyes follow. Enter/Space on the phone brings it closer, Escape returns it.
- [ ] **Step 4:** Tests PASS. Headless capture at 1440×900 and 390×844, frames at 0, 0.8, 1.6, 2.4, 3.2, 4 s,
  side by side with the board's storyboard; performance trace on scroll: no long task over 50 ms; hero JS ≤ 250 KB
  gzipped (check `next build` output).
- [ ] **Step 5:** Commit `feat(orbit): the hero, cards snap in and Orbit steps out`.

### Task 6: Problem

**Files:**
- Create: `src/components/case-study/orbit/problem.tsx`, `problem.test.tsx`

**Interfaces:** Produces `OrbitProblem({ kind, title })` used by `orbit.mdx` as `<OrbitProblem kind="problem" title="Problem" />`.

- [ ] **Step 1: Failing test** `problem.test.tsx`: renders the two story lines; the competitor strip's cells equal the
  approved board's text exactly (each must be a line from the safe list in
  `products/orbit/work/researcher/competitors-2026-11-26.md`); each review shows stars, name and date as recorded in
  `evidence.md`; no element contains "%", "£" or "$"; the K/D clip slots render nothing while their
  `src` is empty.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** PASS, plus a headless look at both widths.
- [ ] **Step 5:** Commit `feat(orbit): Problem, the story and the gap`.

### Task 7: Solution (the pinned phone)

**Files:**
- Create: `src/components/case-study/orbit/solution.tsx`, `solution.test.tsx`; Modify: `hero-visual.tsx` (hand the
  phone over)

**Interfaces:** Consumes `PhoneStage`, `ORBIT_LOOPS`. Produces `OrbitSolution({ kind, title })`; chapters in order
the swell as the pin starts, then `guess → board → ask → explain → teach` with captions "Guess first", "Draws the
class", "Asks one step later", "Grades the question, not her", "Teach Orbit" (or the board's approved wording), and
`ORBIT_RESEARCH: Record<"guess" | "ask" | "explain" | "teach", { line: string; source: string }>` with the spec §3.2
lines.

- [ ] **Step 1: Failing tests:** the five chapters render in order with their captions; chapters guess, ask, explain
  and teach show their research chip (line + source) and board shows none; the small print "Research on learning, not a
  test of Orbit." appears once; no chip contains "complet", "retention" or "engag"; each chapter's video has
  `aria-label`, `muted`, `playsInline`, `loop`, and its poster; `shows the poster until the loop can play`; below
  1100 px the pin is replaced by four stacked phones; reduced motion shows posters only.
- [ ] **Step 2:** FAIL. **Step 3:** Implement with GSAP ScrollTrigger + Lenis as the other studies do (pin 4
  screens; the phone keeps the hero's pose family; loops cross-fade 300 ms). **Step 4:** PASS; headless scroll
  capture at both widths; e2e `-g orbit` still passes.
- [ ] **Step 5:** Commit `feat(orbit): Solution, four moments in one pinned phone`.

### Task 8: Character

**Files:**
- Create: `src/components/case-study/orbit/character.tsx`, `character.test.tsx`; Modify: `e2e/case-studies.spec.ts`

**Interfaces:** Consumes `ORBIT_POSES`, comic panels. Produces `OrbitCharacter({ kind, title })`.

- [ ] **Step 1: Failing tests:** 3 comic panels with alt text and the board's lettering; 12 mood tiles in the
  `ORBIT_POSES` order with their labels; the iframe's `src` is `/case-studies/orbit/app/character.html`, it has a
  `title`, `loading="lazy"`, and isn't mounted until near the viewport. E2E (390×844, touch): `a vertical swipe over
  Orbit scrolls the page`; tapping the "Proud" pill inside the frame sets `aria-pressed="true"` on it.
- [ ] **Step 2:** FAIL. **Step 3:** Implement on the ground O5 picked. **Step 4:** PASS; headless look.
- [ ] **Step 5:** Commit `feat(orbit): Character, the origin, 12 moods and live Orbit`.

### Task 9: Business and How it was built

**Files:**
- Create: `src/components/case-study/orbit/business.tsx`, `built.tsx`, `business.test.tsx`; lab loops
  `public/case-studies/orbit/labs/{spheres,cutouts}.{mp4,webm,jpg}` (recorded with `orbit-clip.mjs` from
  `/spheres.html` and `/cutouts.html`)

**Interfaces:** Produces `OrbitBusiness({ kind, title })`, `OrbitBuilt({ kind, title })`.

- [ ] **Step 1: Failing tests:** the business strip carries a visible "Designed, not built yet" label (or the board's
  wording) and the four steps in order; no price anywhere; `OrbitBuilt` shows "I directed. Claude coded.", the two lab
  loops with alt text, and the repo counts from a constant `ORBIT_REPO_COUNTS` with the commit they were counted at.
- [ ] **Step 2:** FAIL. **Step 3:** Implement; count commits and test files at the snapshot's commit
  (`git rev-list --count`, `git ls-files tests | wc -l`) into `ORBIT_REPO_COUNTS`. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(orbit): Business and How it was built`.

### Task 10: Challenges, Impact, peek

**Files:**
- Create: `src/components/case-study/orbit/challenge-extras.tsx`, `public/case-studies/orbit/peek.jpg`;
  Modify: `src/content/case-studies/orbit.ts`

**Interfaces:** Produces `OrbitChallengeExtras({ index })` (each item's recorded final screen).

- [ ] **Step 1: Failing tests:** `validateCaseStudy(orbit)` is empty; the three challenges are `kind: "user"` with the
  spec §6 copy (as approved); the intro line names "simulated"; no challenge or outcome text contains a quote mark
  around a tester's words; `orbit.peek` exists.
- [ ] **Step 2:** FAIL. **Step 3:** Implement; peek = the hero's final composed frame, 1440×810. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(orbit): Challenges, Impact and the peek`.

### Task 11: The home card and laptop screen (Liam approves separately)

**Files:**
- Modify: `src/components/home/work-index.tsx` (or wherever the grid lives), `docs/prototypes/work-index.html`,
  laptop screen via `blender/lookdev/capture_index.mjs` (`screen.jpg`, `screen-reveal.json`)
- Create: `public/work/orbit.{mp4,jpg}`

- [ ] **Step 1:** Show Liam the grid with Orbit at 02 and the Coming soon card at 08 (board frame); wait for his OK.
- [ ] **Step 2: Failing test:** the grid test expects the approved card order and count.
- [ ] **Step 3:** Implement; record the card loop from the hero (same recorder as Task 5's capture); re-capture the
  laptop screen. Name new `/work/` files fresh (the 1-day cache, `headers.ts`).
- [ ] **Step 4:** PASS; headless look at the home grid and the laptop screen.
- [ ] **Step 5:** Commit `feat(work): Orbit on the home grid and the laptop screen`.

### Task 12: Whole-page check and review

- [ ] **Step 1:** `npx vitest run` and `npm run lint` — all pass.
- [ ] **Step 2:** `npm run build` — passes; note the `/orbit` route size.
- [ ] **Step 3:** `npx playwright test -c playwright.case-studies.config.ts` — all pass (note pre-existing failures
  separately, as earlier studies did).
- [ ] **Step 4:** Measure the page height at 1440×900 / 900 and confirm ≤ `screenCap`.
- [ ] **Step 5:** Fact check: every sentence on the page against the spec's sources; print the list for Liam.
- [ ] **Step 6:** One final review of the whole branch by a fresh reviewer on the most capable model; fix what it
  finds; commit; show Liam the preview. Push/merge only on his OK.
