# Orbit case study, round 3 (design)

**Date:** 2026-12-06. **Status:** §3 and the Live Orbit line revised 6 Dec after Liam's second look, awaiting his OK; the rest approved by Liam, 6 Dec 2026 ("Approve, go with yours": all my calls and proposals stand, and A–C below are decided as proposed). **Amends:** `2026-12-05-orbit-case-study-design.md` (the
main spec). Where the two differ, this one wins. Everything the main spec says and this one doesn't touch still holds.

Every line is either **Liam's** (his feedback of 5–6 Dec 2026 on the first full preview) or **my call** (open to
correction). Lines marked **Open** need his answer before the plan.

---

## 1. Why this round

Liam scrolled the whole page on 5 Dec. His verdict, in short:

- **Problem** fails the 5-second test. It shows two store reviews and the story of how Orbit began, but it never says
  what the problem is. Its visuals should be Duolingo and Knowunity, not Orbit.
- **Solution**: the pinned phone is right, but a fast scroll skips steps, and the phone doesn't feel like it moves with
  the page. "The board draws itself" is a UI decision, not a solution, so it goes.
- **Character**: the white stroke on the comic panels goes. The panels and the 12 moods are frozen; they should move.
- **Hero**: the line was about the drawing, and the app is much more. The intro snapped to its end on scroll. The
  impact chip proved nothing.

**What the app is about (Liam, 5 Dec, his words condensed):** most study apps are built to keep people coming back,
with streaks, paywalls and the rush social media uses. Orbit is built to help someone learn for one specific test, as
well and as fast as possible, with proven learning methods and a beautiful, immersive UI.

**Copy rule for this round (Liam, 5 Dec):** no "X, not Y" contrasts and no comma-stacked triplets. One plain sentence
that says what it is and what makes it special.

**The learner is "they" (Liam, 6 Dec):** the page speaks of the people who use Orbit as they, never she or her
("it's a bit weird that we are speaking of a specific woman all the time"). Orbit himself stays he. Done in copy, alt
text, the board and tests on 6 Dec; anything new follows it.

### Anti-goals
- A section that still needs reading to get the point. The problem line plus two loops must land in 5 seconds.
- Any scroll trick that takes control from the visitor: no snapping, no step-by-step pull, no scroll speed limits.
- Claims about Duolingo or Knowunity beyond what the recordings show. Liam's opinions (Duolingo doesn't teach;
  Knowunity's board isn't educational) stay off the page; the loops show it.
- Anything from the main spec's anti-goals (glow, particles, quotes from simulated testers, prices).

---

## 2. Hero (done, commits 710a7da and 0dbea2c)

- Line: **"Every class in Orbit is built on how people really learn."** (Liam, 5 Dec, option 1).
- The intro plays at its own pace however the page scrolls; it finishes only when the hero leaves the view.
  Orbit stays in the hero. (Liam, 5 Dec.)
- No impact chip under the hero. (Liam, 5 Dec.)

## 3. Problem, and a new Competitors section (revised 6 Dec, after Liam saw the first build)

**Liam's (6 Dec):** the first build (commit 7001e37) mixed the problem with the competitor analysis. Split them.
**Problem** shows insights from the research (the App Store reviews) and what they mean Orbit has to do.
**Competitors** shows the Duolingo and Knowunity recordings, slowed down at each problem, with a bubble naming it. The
sped-up loops alone show "a lot of screens" and little else. He chose format **A: time-led, all visible** (below):
nothing can be skipped by scrolling, and everything can be read at once.

### 3.1 Problem

```
Problem
Most study apps are designed to keep you coming back.              <- the display line (kept)

  4 apps, one complaint: it won't tell me why.     ->  So Orbit explains every answer.
  5 reviewers: the real UK test didn't match         ->  So Orbit teaches whole classes for understanding.
  their app's questions.
  117 of 264 low Knowunity reviews are about         ->  So every class is whole, with nothing locked.
  paying or limits.
  App Store reviews read 17 Nov 2026: Knowunity, Duolingo, Life in the UK, Leben in DE, Brilliant   <- source, links

"Went through over 400…"          "when we get a question wrong…"  <- the two store reviews, unchanged
```

- **The insights (my proposal, wording is draft):** three rows, each a finding with its number and the design rule it
  sets. Every number is from the researcher's `evidence.md` (App Store review feed, read 17 Nov 2026), word for word
  in meaning:
  1. "The complaint that actually repeats across all three users is 'it won't tell me why'": Knowunity (Dory0366),
     Brilliant (hmachell), Leben in DE (Neil by Jesus), Duolingo (evilhammy). → *So Orbit explains every answer.*
  2. "Five separate reviewers say the real Life in the UK test did not match the app's questions" (of 313 reviews for
     that app). → *So Orbit teaches whole classes for understanding.* (A claim about the whole handbook would
     overstate what's built.)
  3. "117 of 264 reviews rated 3 stars or less mention pro, paying, price or energy" (Knowunity, 1,500 reviews read).
     → *So every class is whole, with nothing locked.* (The Business design's rule: pay per test, never
     inside a class. Business says it's designed, not built.)
- **Sources:** one mono line under the rows saying what was read and when; each app's name links to its App Store page.
  The quotes keep their own links.
- **Honest limits (my call):** the small print says once that store reviewers aren't a random sample (the research's
  own caveat).
- No loops in Problem any more. The Duolingo and Knowunity loops move to Competitors.

### 3.2 Competitors (new, between Problem and Solution)

```
Competitors
One class in each app, recorded on my phone.                        <- display line (draft)

 1 90 seconds of matching word pairs.     [Duolingo ]  [Knowunity]     1 One free board every 5 days.
 2 It says: “I really missed you!”        [ phone   ]  [ phone   ]     2 It draws for 100 seconds and asks nothing.
 3 Four screens selling Super.         (bubble)           (bubble)     3 A follow-up question meets the paywall.
 4 A streak goal with gems as the prize.
 5 Then a widget, a chest and a promo.
 Duolingo · one lesson, recorded 5 Dec 2026          Knowunity · one class, recorded 5 Dec 2026
```

- **How it plays (format A, Liam's pick):** each loop is re-cut from the raw recording so it fast-forwards between
  moments (8–12×, with a small "▶▶ 8×" tag on the screen while it does) and plays each moment at real speed for about
  3 s. As a moment plays, a speech bubble rises from the phone's edge with its line, then fades as the video moves on.
  Beside each phone, the same lines sit as a numbered list that is always readable; the current one lights up. The
  video runs on its own clock; scrolling never moves it. Loops are about 20–25 s.
- **The moments (from Liam's recordings, checked on a 4-second frame sheet; the builder confirms each against the raw
  file):**
  - Duolingo (one lesson, 0–202 s): matching word pairs 4–92 s; "You're back at it! … I really missed you!" ~132 s;
    the Super screens 136–152 s; the streak goal with gem prizes 156–172 s; the widget, a chest and the Pokémon promo
    176–198 s; home.
  - Knowunity (one class, 0–179 s): "You get 1 free whiteboard question every 5 days" ~36 s; the board drawing
    England's history 56–156 s, with no question put to the learner; a follow-up typed ~160 s, then "You've used your
    free whiteboard questions", Upgrade to Pro and the 4-day countdown ~168 s.
- **The lines (draft, plain, each ≤ 9 words):** as in the sketch. Each must be exactly what the screen shows (the
  builder re-counts "Four screens" and "100 seconds" from the raw file). No opinion on the page.
- **Sync (my call):** a cue list per loop in `orbit-media.ts` (`{ from, to }` seconds into the loop for each line); a
  rAF reads `currentTime` while the video plays, so the bubble and the lit list item follow the video exactly, through
  every loop.
- **Phones (< 1100 px, my call):** each app is a row: its phone on the left (about 45% wide), its numbered list on the
  right; the bubble sits over the bottom of the phone.
- **Reduced motion:** posters, the full list, no bubbles.
- **Frames:** as before: flat rounded screens with a thin `--line`, the whole screen, the status bar cropped off; no
  personal details (his Mathematik prompt and typed text are cut or out of frame).
- The 10 s and 12.7 s loops of commit f870d2d are replaced by these re-cuts.
- Text budget: ≤ 60 of Liam's words (the lines count).

## 4. Solution

**Liam's (5 Dec):**
- Four steps: **guess, ask, explain, teach.** "The board draws itself" is out. Captions and research chips as now.
- The phone is pinned on the right; the steps scroll by on the left.
- It always shows its screen, never its back. It turns slightly so it reads as 3D.
- As the page scrolls, it comes a little closer and tilts, continuously and seamlessly. When the scroll stops, it
  holds that pose but floats gently in place; it is never fully still.
- No snapping of any kind, and the screen is never tied to the steps: it plays **one continuous reel** of strong class
  moments on its own clock.

**The motion (my call, as numbers the builder tunes with Liam):**
- **Target pose from scroll:** `p` = how far the page is through the Solution (0 to 1, as `pinProgress` today). From
  the hero's hand-off pose (`HANDOFF`), the phone grows to about 1.15× its base size by the end and its yaw swings in
  one slow S-curve across the section (about −14° to +8°), pitch 3–8°. Yaw stays within ±35° at every `p`, so the
  screen always faces the visitor.
- **Follow, never jump:** the drawn pose chases the target with a critically damped spring (settles in about 0.6 s),
  so a fast flick gives a smooth sweep and a stop gives a soft landing.
- **Float, always:** on top of that, a slow drift: about ±6 px up and down, ±1.5° yaw, ±0.8° roll, on periods of 5–7 s
  that don't line up, so it never visibly repeats.
- Removed: the per-step loop swap, its cross-fade and its nudge (`SWAP_NUDGE`, `swapNudge`), `chapterAt` driving the
  screen. The step under the reading line still brightens its caption (text only; it never moves the phone).
- The throwaway feel-test page (`src/app/lab/solution-feel`) is deleted, never committed.

**The reel (my proposal, Liam didn't object, 5 Dec):** about 25–30 s, recorded fresh with `orbit-clip.mjs` from the
public preview at the snapshot's commit, at 390 × 844, in this order:
1. Today, and the swell into the class
2. The guess ("Hold on to that.")
3. The board drawing (short)
4. A question one step later, answered right
5. Three in a row (the combo cutout)
6. The class end with the distortion wave

Cuts between moments are 0.25 s fades. Files: `loops/reel.{mp4,webm,jpg}` + its alt text in `orbit-media.ts`. It
plays while the Solution is on screen and pauses off it. The old per-step loops leave the Solution (they stay on disk
only if something else uses them; otherwise they are deleted).

**Phones (< 1100 px, my call):** one phone at the top of the Solution, floating (the same drift, no scroll motion),
playing the reel; the four steps stack under it. **Reduced motion or no WebGL2 (my call):** the same phone, still,
showing the reel's poster.

## 5. Character

**Liam's (5 Dec):** no white stroke on the comic panels; the panels become short loops; the 12 moods all move.

- **The stroke:** the panel's inset ring (`.panel::after`) goes.
- **Comic loops (my call):** each panel is re-recorded from Orbit's own engine in the same pose and framing as today's
  still, for about 4 s, made seamless the way the Today loop is (orbit-clip.mjs `matchLoop`: a long take, the closest start and end pair, a hard cut; a fade would show two Orbits), with the panel's ground baked in so no
  transparency is needed. Panel 1's phone plays the board drawing on its screen. The Caveat lettering stays as HTML on
  top. Files: `comic/panel-{1,2,3}.{mp4,webm,jpg}`.
- **Moving moods (my proposal: all of them moving while on screen):** each tile is a seamless ~3 s loop of that mood
  from his engine, on the ink ground, recorded at 2× the tile's size. Names stay as HTML. Each plays only while its
  tile is on screen. **Phone check:** the builder plays all 12 on Liam's iPhone over the LAN link; if they stutter,
  the fallback is one video of the whole grid per layout (4 × 3 and 3 × 4) with the names still as HTML.
- **Reduced motion:** every panel and tile shows its poster, the frame it shows today.
- **Live Orbit leaves the page (Liam's question, my recommendation, 6 Dec):** the 12 moving moods show his range at a
  glance with no tap needed; the live frame only pays off for someone who stops to play, is the page's heaviest piece,
  and repeats the grid on phones. In its place, one small link under the grid, *"Play with Orbit ↗"*, opens his
  character page in a new tab. **Open (D).**

## 6. Phone back (approved by Liam 6 Dec, commit 0ea3e6e)

A bigger camera plate with deeper, open lens barrels, glass and a flash, after his iPhone 15 photo, no logo
(`phone3d.ts`, `CAMERA`).

**Also done 6 Dec (commit 5fb9a57):** the board step left the Solution; the panel ring left the comic.

---

## 7. Open (Liam), now decided

| # | Question | My proposal |
|---|---|---|
| A | The origin story leaves Problem. Is the comic enough to tell it, or should Character's opening line mention Knowunity? | **Decided (Liam, 6 Dec): the comic is enough.** |
| B | The Impact block near the end ("A working app you can open today" · "8 of 8 simulated testers…" · "fixed the same day"). Keep, change or drop? | **Decided (Liam, 6 Dec): keep it** as it is: each line is something that really happened. |
| C | Character's opening line, "An older sibling, not a mascot.", is in the old rhythm (approved before the rule). Rewrite? "Grades the question, not her." stays: Liam named it as one he likes (5 Dec). | **Decided (Liam, 6 Dec): rewrite it** to *"Orbit is their older sibling."* |

## 8. Left to the builder

- Exact pose numbers, spring and drift values (tuned with Liam in a preview).
- Exact in and out points of each reel moment, and of each mood loop's seamless join.
- Whether the old per-step loops are still used anywhere before deleting them.

## 9. How it's checked

- Unit tests for each changed component (four steps; one reel; no swap; the pose function stays inside its yaw limits
  for every `p`; Problem renders the line, two loops, captions, sources and reviews, and no story or Orbit phone).
- A preview after each piece, on desktop and on Liam's phone (LAN link), and his go before the next.
