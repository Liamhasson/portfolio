# Orbit case study, round 3 (design)

**Date:** 2026-12-06. **Status:** §3 merged and approved by Liam 6 Dec ("Yes, merge it"); the Live Orbit line (§5, Open D) awaits his OK; the rest approved by Liam, 6 Dec 2026 ("Approve, go with yours": all my calls and proposals stand, and A–C below are decided as proposed). **Amends:** `2026-12-05-orbit-case-study-design.md` (the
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

## 3. Problem: one section, the competitors inside it (merged 6 Dec)

**History:** the first build (7001e37) put two sped-up loops under the line; Liam said it mixed the problem with the
competitor analysis and showed little beyond "a lot of screens". A split into Problem + Competitors (8f17dbc) came to
about 140 of his words plus 78 in quotes, and said things twice. **Liam, 6 Dec: "Yes, merge it":** one section, light.

```
Problem
Most study apps are designed to keep you coming back.

[Duolingo video]                [Knowunity video]                "Went through over 400 questions
1 90 seconds of matching        1 One free board every 5 days.     on here just to barely see any
  word pairs.                   2 It draws and asks nothing.       in the actual test."
2 17 seconds selling Super.     3 Asking for a quiz hits the      ★ Sasco876 · Life in the UK - 2026
3 A streak goal that pays         paywall.
  in gems.
Duolingo · one lesson,          Knowunity · one class,
recorded 5 Dec 2026 ↗           recorded 5 Dec 2026 ↗
```

- **Three columns, three kinds of study app:** Duolingo, Knowunity, and test-prep question banks (the third is the
  real review only, no video).
- **Each line is written once.** The loops run on their own clock: fast-forward between moments with a small
  "▶▶ 12×" tag on the screen, and each moment slower (1–4×). While a moment plays, its line lights up and a thin
  orange ring marks the spot on the screen. Every line is readable at all times; scrolling never moves the video.
- **The moments (Liam's recordings, checked frame by frame on 6 Dec; raw times):**
  - Duolingo: matching word pairs 4–92 s (shown 20–23.5 s at 1×); the Super pitch 138–155.5 s (two screens, 17 s,
    shown at 4×); "Let's commit to learning with a Streak Goal!" with gem prizes 169.5–173.8 s (1×). Lesson complete
    and "I really missed you!" pass in the fast-forward; the loop ends on home.
  - Knowunity: "You get 1 free whiteboard question every 5 days" 34.5–38.8 s (1×); the board drawing England's history
    56–150 s, no question put to the learner (shown at 12×); typing "Test about this" 161.5–166 s, then "You've used
    your free whiteboard questions", Upgrade to Pro and the countdown 166–171.5 s (1×).
- **Cut from the earlier drafts:** the "So Orbit…" column (the Solution answers it), the research table, the
  small-print caveat and the Knowunity review quote. **Optional, not built unless Liam asks:** a mono source line under
  Knowunity, "117 of 264 low reviews mention paying or limits".
- **Sources:** each app's source line links to its App Store page; the review keeps its own link.
- **Phones (< 1100 px, my call):** each app is a row, its phone (about 45% wide) beside its numbered lines; the review
  card under them.
- **Reduced motion:** posters, every line shown, none lit, no rings.
- **Word limits (Liam, 6 Dec: "make sure we are not deviating"):** a test caps Liam's own words per section (titles,
  sources, quotes and labels not counted): Problem and Solution ≤ 60, every other block ≤ 40. After each task the page's
  word count per section is shown to Liam with the preview. Challenges (101 today) gets trimmed in the last task.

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
