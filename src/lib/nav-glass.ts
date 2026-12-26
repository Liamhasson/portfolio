/** The nav's dark glass (Liam, 2026-12-26): on while the project cards are what scrolls under it, so the pills and the
 *  name read over any of them (nav.css, html[data-nav-glass]). Off elsewhere: the case studies have their own band. */
export function setNavGlass(on: boolean) {
  const d = document.documentElement.dataset;
  if (on === (d.navGlass !== undefined)) return;   // (called every frame by the story)
  if (on) d.navGlass = ""; else delete d.navGlass;
}
