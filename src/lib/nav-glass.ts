/** The nav's glass (Liam, 2026-12-26): behind each pill and the name, so they read over whatever scrolls under them
 *  (nav.css, html[data-nav-glass]). On over the project cards ("projects") and on every case study ("study"); each says
 *  so for itself, so leaving one page never turns off the next one's. */
const on = new Set<"projects" | "study">();
export function setNavGlass(where: "projects" | "study", shown: boolean) {
  if (shown === on.has(where)) return;   // (the story calls this every frame)
  if (shown) on.add(where); else on.delete(where);
  document.documentElement.toggleAttribute("data-nav-glass", on.size > 0);
}
