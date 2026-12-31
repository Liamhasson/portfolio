# The hero's drawing: design

Liam, 2026-12-29: the hero should show more than a product designer. Picked "the drawing" out of three rough trials
(drawing, dial, window). Built on `feat/hero-drawing`; nothing goes live without a new approval.

## Why
Visitors stop to play with the sand, so the proof has to be there while they do. Goals: every skill seen without doing
anything; the visitor in control of what changes; the sand stays the main thing; calm on phones.
Not wanted: invented game data, loose corner marks, content that changes at random, glow, italics.

## Approaches
- Drawing (picked): six labelled skills around the sand, each tied to a point in it.
- Dial: one skill at a time; its label runs into the nav. Window: shows work at once, but covers the sand.

## What it is
- Copy: "Hi, I'm Liam." / "If I can imagine it, I can build it." / a word that rolls, letter by letter.
- Six skills, each with a real project: Apps, Orbit (/orbit). Websites, Cyvore (/cyvore). Brands, Nordic Logic
  (/nordic-logic). Films, After Heartbreaks (/playground). Music, Marni Came (/playground). 3D worlds, "You're in one"
  (no link: it is this page).
- One continuous thin drawing (lines, a circle, small crosses where lines meet) inside the sand: drawn in the sand's own
  layer at the cloud's middle, so grains in front cover it and grains behind don't. It draws itself in after the loader.
- The labels are links. The nearest to the cursor lights up, its line comes to the front, its project shows, the word
  rolls to it. Keyboard focus does the same.
- Until the visitor moves (and 6 s after they stop) it goes round by itself, one every 2.6 s.
- Depth: the drawing slides against the cursor, the points go with it.
- Phones and narrow or low screens: no labels. One line joins the point under the finger to the word, which with its
  project is the link. A sideways drag explores, an up or down drag scrolls (touch-action: pan-y).
- Reduced motion: no timer, no slide, no roll; the line lists all six until one is chosen.
- No WebGL: the same labels and links, the plain lines drawn in SVG.
- Leaves with the hero's copy on scroll.
- Top left: "PRODUCT DESIGNER & BUILDER", still rolling into LIAM HASSON. "Scroll to explore" goes small.

## Left to the builder
Exact places, sizes and timings; checked at 1280x720, 1440x900, 1920x1080, 1024x768, 768x1024, 390x844, 360x740.

## As it is now (after Liam's rounds of 2026-12-29; where this differs from the above, this holds)
- The drawing is the loader's own: its square, circle and hollow points stand in space round the vortex and turn with it.
  Each skill is an empty frame of it, at its own size and distance. No rolling word where the labels show.
- Hover: the vortex turns to the skill and a tunnel opens out of it to the skill's frame. A few frames run out as it is
  made and run together into that one; what stays is its edges, one line each, its faint walls and the last frame.
- The skill's own thing comes through the tunnel and stays, for as long as the visitor does, with what is seen of it in the
  exact middle of the frame: Orbit, Cyvore's cat, the courier truck, the After Heartbreaks clip, the record, and for 3D
  (before: "3D worlds", where nothing came out) the brass pendant from About, wire model to clay to brass, turning.
- A click anywhere on it opens the project; 3D opens /about. Going round by itself only lights the frames: no tunnel, since
  nothing comes through.
- Phones: one frame for all six, under the vortex; a touch opens the tunnel down to it.
- public/hero/pendant.webp: 144 pictures (24 wire to brass, then 120 once round, 3 degrees each) of src/three/pendant's own
  scene, seen from 5.7 degrees above at fov 14.
