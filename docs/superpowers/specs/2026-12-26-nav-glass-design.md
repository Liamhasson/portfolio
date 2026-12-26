# The nav over the projects: dark glass

Liam, 2026-12-26: over the home page's project cards the nav's About and Contact, and his name top left, can't be read.

**Goal.** Both readable over every card and every line of text in the Projects section, on desktop and phones.
**Not touched.** The case studies (their solid band, steady since 2026-12-23), About, Contact, and the story before the projects.

**Approaches** (demo: `docs/prototypes/nav-readable.html`)
- A. Dark glass on each button, and a matching pill for the name. One look over every card. **Picked by Liam.**
- B. Glass that turns light or dark with the card behind it. Readable, but it flips at every row, and the name and buttons can disagree.
- C. The case studies' solid band. Simplest, but it cuts the tops of the cards.

**Design.** While the project index is the live page (`interactive("wide" | "list")`), `html[data-nav-glass]` is set. The nav's
resting pills, the burger and the name then sit on `rgb(10 10 11 / .66)` with a 16px blur and a pale hairline; it fades in over
320ms. The filled pill keeps its look, with a dark hairline so its edge holds on white. The name's letters don't move: its pill
is drawn around them. No glow. Contrast at least 4.5:1 on pure white. Scrolling must stay as smooth as before.
