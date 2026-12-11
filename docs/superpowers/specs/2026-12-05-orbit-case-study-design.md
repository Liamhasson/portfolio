# Case study: Orbit (design)

**Date:** 2026-12-05. **Status:** awaiting Liam's review. **Extends:** `2026-10-09-case-studies-design.md` (the frame,
rules §3, building blocks §8) and follows the pattern of the Marni Came and Nordic Logic designs. This document adds the
sixth finished study.

**Round 3 (6 Dec):** Liam's feedback on the first full preview changes the hero, Problem, Solution and Character.
See `2026-12-06-orbit-round-3-design.md`; where the two differ, that one wins.

Every line is either **Liam's** (said in the planning chats of 22 Nov – 5 Dec 2026) or **my call** (proposed, open to
correction). Lines marked **Open** need Liam's answer before the board (plan Task 1) is drawn.

**Source of truth:**
- the Orbit app repo (studio/learning-app) (GitHub `Liamhasson/orbit`, branch `studio/learning-app`), public preview
  `https://orbit-git-studio-learning-app-liamhasson-2414s-projects.vercel.app` (checked 5 Dec: 200, no login);
- checked competitor facts: `products/orbit/work/researcher/competitors-2026-11-26.md` ("What's safe to say" and
  "Don't say" lists) and `products/orbit/work/researcher/evidence.md` (store reviews, Apple App Store feed, 17 Nov 2026);
- the simulated usability round: its findings report (26 Nov 2026) and the fix commits
  `f3f87ea` and `16b6bf4` (26 Nov);
- the code-built 3D phone: Cyvore Website repo, branch `review/sms`, `site-sms/scripts/inner/devices3d.js`
  (live at `scanmysms-preview.vercel.app/3d/`).

**Quality bar (standing):** moto-card.com / oryzo.ai / lusion.co. Real 3D where it's better than video. No shortcuts,
no glow, no serif, no italic. Every visual is the final result; the journey is told in words.

---

## 1. Intent

Orbit is a test-prep app for adults with a fixed test date (Life in the UK first, SAT classes later). An orange
character, Orbit, teaches each class by drawing it on a board, and grades the question, never the learner.

Why it's in the portfolio:
- **The strongest proof of product craft so far:** a working mobile product with a character, motion and flows, built
  in about three weeks (12 Nov → 29 Nov 2026, from the repo).
- **Product thinking, not only polish:** it's designed around one test date, so it can't borrow streaks. Retention and
  pay-per-test are designed for that.
- **How Liam works now:** he directed, Claude coded; every move was tuned in a lab before it reached the app.

**Who reads it:** the same hiring manager as every study (frame spec §1). Two to three minutes, skimming for what Liam
did, how he thinks, what happened, and whether the evidence is honest.

### Goals
- The hero alone makes someone stop: the real app on a 3D phone, its pieces flying in, Orbit stepping out of the screen.
- The page shows the app's best moments **moving**: the board drawing itself, the swell into a class, the cutouts,
  and Orbit himself, live.
- It still makes sense with the text removed (Liam: "as light on text as possible").

### Non-goals
- A tour of every screen (47 screen links exist; we show four moments).
- Claims about real users: there have been no real user tests yet.
- Showing unbuilt features as if they shipped (real-format mock, "How did it go?", day-two look-back).

### Anti-goals: a failure even if it works
- Any number without a source on the page, or a modelled tester quote in quote marks.
- Any line from the "Don't say" list, any price, "always ready / no come back tomorrow"
  as a selling point (Liam: "an ai slop moment").
- The AI studio leading the story. It appears once, briefly, in How it was built.
- Glow, particles or decorative motion. Orbit's own wave is the one signature motif.
- A page so heavy that it stutters on a mid-range phone.

---

## 2. Decisions taken with Liam

| # | Decision | Who |
|---|---|---|
| 1 | Shared frame, own middle, as every study. | Liam (frame) |
| 2 | Story order Liam asked for: context (story) → problem → solution → challenges → how they were overcome. In the frame: Problem opens with the story; Challenges carries "what happened → what I did → what it changed". | Liam, mapped by me |
| 3 | Lead moments: the class board drawing itself, Orbit's character, the cutouts, the swell into a class. | Liam |
| 4 | Hero: the ScanMySMS 3D phone, tilted, as the frame. The app's pieces start outside it as glassy cards floating in the air, fly in and snap into place on the screen. Orbit breaks out of the screen and travels into the page. | Liam (references: glassy UI cards in 3D; a character breaking out of a tilted screen) |
| 5 | The phone is the code-built one from `devices3d.js` (no model file exists). On its screen: **recorded loops** of the real app, not the live app. | Liam, 5 Dec |
| 6 | Character section in the spirit of the DITTR case on Behance: a short comic-strip origin, a grid of the 12 moods on one bold colour, the live Orbit visitors tap to switch states. | Liam |
| 7 | Competitors (Knowunity and Duolingo) open the story, short, from the checked facts only. Text now; Liam's K and D clips are added later. | Liam, 5 Dec |
| 8 | The persona round is "8 simulated testers on the real build": what they did and how often, never their words in quote marks. Real voices come from store reviews only. | Liam, 5 Dec |
| 9 | Business design is shown: one test date, no streaks, pay per test, "How did it go?", the next test. It's design, not built, and the copy says so. | Liam, 26 Nov |
| 10 | How it was built: Claude coded, Liam directed. The AI studio appears for the kill phase only, and briefly: Liam let it design and build through subagents, it needed too much guidance and overran its budget, so he directed the work himself. | Liam, 22 Nov |
| 11 | The Knowunity origin is told in Liam's own words only: a remake of its whiteboard that he took further and made his own (the Knowie persona with it). Nothing more about where it began. | Liam, 22 and 26 Nov; 5 Dec |
| 12 | **The learning research is on the page, all of it:** (a) a committed guess before the class, (b) questions one or two steps after each part is taught, not only at the end, (c) Teach Orbit: he gets some of it wrong and she puts him right. Source: from his learning research (the reports "Puzzle openings and misconceptions" and "Evidence for Orbit design choices"). | Liam, 5 Dec |
| 13 | **Guess first is framed as attention, not completion.** The research shows a committed guess helps her remember that answer (≈3× the effect of only reading the question) and points to attention as the reason; it doesn't measure finishing classes, so the page claims no completion effect. | Liam, 5 Dec |
| 14 | **"Knowunity's whiteboard asks only at the end"** goes on the page only once Liam's own recording shows it (added to the K list). Until then the page shows Orbit's side only. | Liam, 5 Dec |
| 15 | **Teach Orbit is "inspired by explain-back research"** (Bisra et al. 2018), with no number: in the tested form students explain in their own words; here she corrects his mistakes. | Liam, 5 Dec |
| 16 | **The research lives inside the pinned phone,** one chip per step of the class, not as its own text section. **The page stays balanced, visuals and text** (§3.1 text budget). | Liam, 5 Dec |

### Open (Liam, before the board)

| # | Question | Answer |
|---|---|---|
| O1 | **"The design moving from sketch to final"** (from the DITTR idea) clashes with the standing rule "case-study visuals show the final result only" (2026-10-09). | **Decided (Liam, 5 Dec): keep the rule.** No sketch-to-final strip; the journey goes in one line of text. The comic strip is new art, so it stays. |
| O2 | **The home grid** has 6 cards in 3 rows of 2. Orbit makes 7. | **Decided (Liam, 5 Dec): Orbit second.** The Cyvore teaser stays at 01, Orbit is 02, the rest shift down one, and the "Coming soon" card returns at 08 (4 rows of 2). The laptop screen in the home story is re-captured. |
| O3 | **Where Orbit sits in the next-project chain.** | **Decided (Liam, 5 Dec): first.** Orbit → Nordic Logic → Eventread → Cyvore → Marni Came → Pulse → Orbit. The teaser's footer leads to Orbit (`liveProjects[0]`). |
| O4 | **Length.** Nordic Logic is 14.9 screens, Marni Came 16.5. | **Decided (Liam, 5 Dec): cap 14** (budget in §3). |
| O5 | **The 12-mood grid's "one bold colour".** Orbit is orange, so an orange ground hides him. | **Decided (Liam approved the board, 5 Dec): his ink `#171a2e`**, as shown in the page frame. |
| O6 | **At a glance: Tools.** | Board approved without naming them, so only what the Orbit repo proves: "Claude Code · JavaScript · Canvas" (one constant; Liam to confirm before merge). |

---

## 3. The page, block by block

World: **Orbit's night** — ground `#0d1020`, panels `#151a30`, lines `#262c48`, text `#eef0f8`, muted `#9aa1bd`, his
orange `#ff8a4c` (from the app's `styles.css`). Liam's words in Geist and Geist Mono like every study; Bricolage
Grotesque, Inter and Caveat appear **only inside the product** (screens, the live embed, the comic's lettering).

Copy below is draft, **light**: one line per idea, captions ≤ 6 words. **The approved board (`docs/prototypes/orbit-mockups.html`, 5 Dec) is the final wording where it differs.**

| # | Block | Screens | What's in it |
|---|---|---|---|
| 1 | **Hero** | 1.5 | Descriptor "Mobile app · Product design", title "Orbit", line (Liam, 5 Dec, round 3): *"Every class in Orbit is built on how people really learn."* Link: **Try Orbit ↗** (the public preview). The 3D hero, §4. |
| 2 | **At a glance** | 0.3 | Role: Product design, character and motion · Timeline: Nov 2026 – ongoing · Team: Solo, with Claude Code · Tools: O6 · Type: Personal project. No impact chip (Liam, 5 Dec, round 3: nothing measured on Orbit itself proves impact yet). |
| 3 | **Problem** | 1.5 | Opens with the story, then the gap. (a) Story lines (Liam's words, 5 Dec, round 2, used as they are; the board now carries them too): *"It began as a remake of Knowunity's whiteboard."* + *"I took the idea further and made it my own."* (b) The gap, as a three-column strip — Knowunity · Duolingo · a test date — with checked facts only, e.g. "Asks your exam date, builds a plan" / "Streak built on loss aversion" (verbatim from the safe list). (c) Two real voices from store reviews, with stars, name and date as recorded: the UK test app review ("Went through over 400 questions…") and the Knowunity "I'd rather it explain…" review. Slots for Liam's K/D clips sit empty and hidden until they exist. |
| 4 | **Solution** (signature) | 4 | The 3D phone stays pinned and plays one class in order while the page scrolls. Each step swaps the loop on its glass, with a caption (≤ 6 words) and, where research backs it, one **research chip** (one line + source, §3.2). The Up next card **swells** into the class as the pin starts. **1 Guess first** — "Why did the Romans leave?", her guess, "Hold on to that." · **2 Draws the class** — the board drawing itself (AD 43, the eagle, the ships), her guess called back. · **3 Asks one step later** — "Back to AD 43. How much of Britain did Rome take?"; a right streak plays the cutout. · **4 Grades the question, not her** — "Not a corner… I'd have picked that one too.", then "There it is." · **5 Teach Orbit** — "He gets some of it wrong. Put him right." Opening line (draft): *"Built for one date in her calendar."* |
| 5 | **Character** (supporting) | 2.5 | (a) Comic strip, 3–4 panels, his origin, drawn with Orbit's own engine in real poses, lettered in Caveat (§5). (b) The 12 moods in a 4×3 grid on one ground (O5), each tile his real render with its name: Calm, Searching, Thinking, Combo, Explain, Proud, Sleeping, Wrong, Again, Stuck, Still stuck, Got it. (c) **Live Orbit:** the app's own `character.html` in a frame: tap a mood, watch him blend into it. Opening line (draft): *"An older sibling, not a mascot."* |
| 6 | **Business** (supporting) | 0.8 | Designed, not built, and labelled so. One flow strip: **Test date** → **Classes until then** → **Test day: "How did it go?"** → Passed: *one* offer of the next test · Didn't pass: no guilt, back to work. Lines: *"No streaks. The test date is the pull."* *"Pay per test, not forever."* |
| 7 | **How it was built** (supporting) | 0.8 | *"I directed. Claude coded."* Lab first: two short loops of the labs (the spheres lab, the cutouts lab) beside the same moment in the app. One line on the AI studio (decision 10). Repo counts as a quiet strip, re-counted at build time (commits, test files). |
| 8 | **Challenges** | 1.2 | Three items, all `user`, each from the simulated round (§6). |
| 9 | **Impact** | 0.5 | Only what happened: *"A working app you can open today."* · *"8 of 8 simulated testers finished all 6 tasks without a hint."* · *"The three issues below were fixed the same day."* (f3f87ea, 26 Nov; the round's other findings are not claimed) Link: Try Orbit ↗. |
| 10 | **Next project** | 0.7 | Per O3. Orbit's peek image (for the study before it): the hero's composed frame. |
| | **Total** | **13.8** | Cap 14 (O4). |

### 3.1 Text budget (Liam, 5 Dec: balanced, never packed with text)

- Per block, Liam's own words stay at **≤ 40 words** (titles, captions and chip sources not counted); Problem and
  Character get ≤ 60.
- Every screen at 1440×900 shows at least one visual (loop, phone, Orbit, still) taking ≥ 50% of its area.
- Captions ≤ 6 words. Research chips: one line ≤ 14 words + a mono source line.
- The board is checked against this: a word count per block is printed in its caption bar.

### 3.2 The research chips (verbatim sources: `Orbit research/reports/`)

| Step | Chip line (draft) | Source line | What the source says |
|---|---|---|---|
| 1 Guess first | "A committed guess points her attention: about 3× the effect of just reading." | St. Hilaire, Chan & Ahn 2024 · meta-analysis, 97 effects | Prequestions help the questioned content, g = 0.54; guessing g = 0.65 vs reading g = 0.22; best-supported mechanism: attention. Other content in the lesson: g = 0.04 (so no claim about the whole class). |
| 3 Asks one step later | "Quizzing with feedback beats re-reading." | Rowland 2014 · meta-analysis | Testing beats restudy g = 0.50; 0.73 with feedback, 0.39 without. |
| 4 Grades the question | "Feedback that explains works. Right or wrong alone barely does." | Van der Kleij, Feskens & Eggen 2015 | Elaborated feedback 0.49; correct answer 0.32; right/wrong only 0.05. |
| 5 Teach Orbit | "Inspired by explain-back research. Here, she corrects him." | Bisra et al. 2018 | Self-explanation prompts g = 0.55 (69 effects). No number on the page (decision 15). |

All four are learning research, not measurements of Orbit; the section's small print says so once: *"Research on
learning, not a test of Orbit."* Step 2 and the swell carry no chip.

Mobile (below 1100 px, the studies' breakpoint): every block stacks; the Solution pin becomes four stacked phones,
each playing its loop when on screen; the hero is §4's phone version.

---

## 4. The hero

**Reference:** Liam's two images (glassy UI cards in 3D snapping into a phone; a character breaking out of a tilted
screen). **Feel:** one continuous move, about 4 s, then a slow idle float. No glow, no particles.

**The beats (desktop):**
1. **Load (0–0.6 s):** the phone sits tilted (about 18° yaw, 8° pitch — my call, tuned on the board), screen dark.
   Five glassy cards float around it at different depths, each a real piece of the app's UI, rendered as HTML so it
   stays sharp: the test chip ("Life in the UK · 14 Mar" — a demo date), two answer pills, the "What tripped you up"
   card, the cutout line "Three in a row!".
2. **Snap (0.6–2.2 s):** the cards fly in one after another, each landing exactly where that piece sits on the
   recorded screen; on landing the screen's loop starts and the card fades into it. Easing: Orbit's own spring
   feel (fast in, soft settle).
3. **Break-out (2.2–4 s):** Orbit, live, starts inside the screen (clipped to the glass), then his "Jump in" / "Come
   closer" move carries him over the bezel and out beside the phone, where he settles in Calm and looks at the
   visitor's pointer.
4. **Idle:** the phone floats; hover leans it toward the pointer (from `devices3d.js`); Orbit follows the pointer with
   his eyes. A click on the phone brings it closer (as in /3d); Escape returns it.

**Phones (< 1100 px):** the same scene smaller and straighter; three cards, not five; Orbit steps out above the phone.
**Reduced motion or no WebGL2:** a still of the composed final frame (phone, screen, Orbit outside), no animation.
**Scroll:** as the visitor scrolls into Problem, Orbit walks off the top edge; the phone continues into Solution's
pin, so the hero's phone *is* the Solution phone (one object through the page, Liam's Oryzo preference).

**How it's built (my call):**
- **Phone:** port `buildPhone()` and its materials from `devices3d.js` into a TypeScript module; three.js 0.186 is
  already a dependency. One renderer, one canvas, renders only while on screen.
- **Screen:** a `<video>` laid onto the glass with CSS `perspective` + one `matrix3d`, the same maths `devices3d.js`
  uses, so the screen stays crisp and the loops are plain MP4.
- **Cards:** HTML in the same 3D layer; their landing positions are measured from the recorded frame (a JSON of
  rectangles per loop, made by the capture script).
- **Orbit:** the real engine, `createOrbit` from the app's `orbit.js`, on a transparent canvas above the phone,
  loaded from the snapshot (§7). His moves come from the app's move runner, so he moves exactly like in the app.
- **Budget:** hero JS ≤ 250 KB gzipped beyond the shared bundle; first loop ≤ 1.5 MB; 60 fps on a 2020 MacBook Air,
  and no long tasks over 50 ms while scrolling.

## 5. The character section

- **Comic strip (origin):** 3–4 panels, Orbit in real poses rendered by his engine (a capture script sets mood and
  pose and saves a transparent PNG), panel borders and Caveat lettering. Draft panels: (1) a phone with a whiteboard
  drawing: *"A remake of a whiteboard."* (2) Orbit, Thinking: *"Then he got a mind of his own."* (3) Orbit, Proud, drawing a
  board: *"So I gave him a class to teach."* (Lettering: Liam's words, 5 Dec, round 2, used as they are; the board now carries them too.) Final art only; nothing shown is an earlier version.
- **12 moods:** one tile each, same size, same light, his name label in Geist Mono.
- **Live Orbit:** `character.html` from the snapshot in an iframe (it already has an embedded mode: a vertical swipe
  scrolls the portfolio, taps and flicks are his, "Open full screen" link). Loaded only when near the viewport.
  Reduced motion: his own still mode.

## 6. Challenges (from the simulated round)

Intro line under the title (once): *"8 simulated testers used the real build at phone size."* Never quotes.

| # | What happened | What I did | What it changed |
|---|---|---|---|
| 1 | In a class, 8 of 8 weren't sure whether they'd answered right: the answer vanished after 1.3 seconds. | A right answer turns green and waits for her Next. | Every class answer now waits for her. |
| 2 | The right answer sat in the same place in all five class questions; 3 of 8 noticed. | Shuffled the answers. | No pattern to learn instead of the content. |
| 3 | In Practice, 8 of 8 looked for a Next button below the screen. | Next stays on screen. | Practice no longer hides its next step. |

Each item's chips (ChallengeExtras): the final screen of that moment, recorded from the app — never the old version.

## 7. Assets and scripts

- **Snapshot:** `scripts/orbit-snapshot.mjs` copies from a **named commit** of the Orbit repo (`git archive`), never
  the working folder, into `public/case-studies/orbit/app/`: `character.html`, `js/`, `styles.css`, `icons/` (what
  the character page and engine need, nothing of the app's state or service worker). It records the commit in
  `public/case-studies/orbit/app/SNAPSHOT.txt`. The snapshot is `noindex`.
- **Loops:** `scripts/capture/orbit-clip.mjs` records headless (Liam's rule: no visible windows) at 390×844 from the
  public preview at the snapshot's commit, using its own links (`?screen=`, `?class=`, `?cutout=`). Encoded with
  `scripts/encode-video.sh` like the other studies (`.mp4` + `.jpg` poster) into `public/case-studies/orbit/loops/`:
  `swell`, `guess`, `board`, `ask`, `explain`, `teach`, plus the hero's composite. The `?screen=` links open on the
  class's first question in a fresh browser (their state lives in memory), so the recorder **plays the class** from
  `?screen=home` (Start → a guess → Next…), as tested on 5 Dec. Each loop gets `<name>.rects.json` (where the
  hero's cards land).
- **Poses:** `scripts/capture/orbit-poses.mjs` renders the 12 moods and the comic poses to transparent PNGs.
- **Peek and home card:** the hero's composed frame (`peek.jpg`); a home loop `public/work/orbit.mp4` + `.jpg`.

## 8. Data model

- `CaseSlug` gains `"orbit"`; `projects.ts` gets `{ slug: "orbit", name: "Orbit", status: "live", tags: ["Mobile app",
  "Character & motion", "Product design"] }` after the Cyvore teaser and before Nordic Logic (O2, O3): grid order cyvore-new, orbit, nordic-logic, eventread,
  cyvore, marni-came, pulse, then the Coming soon card; `liveProjects` = orbit, nordic-logic, eventread, cyvore,
  marni-came, pulse.
- `src/content/case-studies/orbit.ts` (the `CaseStudy`), `orbit.entry.ts`, `orbit.mdx` (the middle), route
  `src/app/(case-studies)/orbit/page.tsx`, world `[data-world="orbit"]` in `worlds.css`, peek prefix `or-` in
  `next-project.tsx`, `PAGES` and the sitemap.
- The content test's `studies` list and every chain test update with the new order.

## 9. Accessibility and motion

- Every loop has a text alternative (`aria-label` on its figure) and pauses when off screen.
- All motion respects `prefers-reduced-motion`; the live embed has its own still mode.
- Text contrast ≥ 4.5:1 on the night ground; focus rings on every control; the hero's click-to-zoom works with
  Enter/Space and Escape.
- No flashing above 3 per second.

## 10. Left to the builder

- Exact tilt angles, card order and timings (tuned on the board with Liam first).
- Whether the hero and Solution share one renderer instance or hand the phone over.
- The capture scripts' wait logic per loop.

## 11. Not on the page

- Any claim that guessing first (or Orbit) raises class completion, engagement or retention: the research doesn't
  measure it (decision 13).
- What Knowunity's whiteboard asks, until Liam's recording shows it (decision 14).

The real-format mock, "How did it go?", the day-two look-back and Germany/France tests are not shown as built.
No prices, no token budgets, no Duolingo conversion estimate, no "20M users in 15 countries".
