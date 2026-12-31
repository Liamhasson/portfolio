// src/app/lab/sand/loader-mode.ts
/**
 * When the loader plays (spec 2026-10-12-loader-design.md §3; Liam, 2026-10-12: every fresh page load): on every full load
 * of the hero (a client-side navigation into the story, Back or Projects from a case study, doesn't run the boot script
 * and arrives with a fade); deep links past the hero get the fade too; reduced motion: the brief grows, then a crossfade.
 * ?loader plays it even on a deep link.
 */
import { holdScroll } from "@/lib/smooth-scroll";

export type LoaderMode = "play" | "reduced" | "fade";
const DEEP = ["#projects", "#about", "#contact"];

export function loaderMode({ hash, reduced, replay = false }: { hash: string; reduced: boolean; replay?: boolean }): LoaderMode {
  if (!replay && DEEP.includes(hash)) return "fade";
  return reduced ? "reduced" : "play";
}

/** Runs inline before first paint (page.tsx): scrolling is locked from the first frame; the menu and the words are there
 *  (Liam, 2026-12-30: visitors waited 4 s for a name and a role), only the scroll cue waits (globals.css).
 *  Its safety net: if the story never starts (its code failed to load), after 20 s the page is released and its plain
 *  version shown (story-fallback.tsx), its projects the nav's #projects. */
export const LOADER_BOOT = `(function(){try{var deep=${JSON.stringify(DEEP)}.indexOf(location.hash)>=0;var replay=new URLSearchParams(location.search).has("loader");var r=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;var m=(!replay&&deep)?"fade":(r?"reduced":"play");window.__loaderMode=m;document.documentElement.dataset.loader=m;setTimeout(function(){if(window.__storyMounted)return;var d=document.documentElement;delete d.dataset.loader;d.dataset.storyFailed="";var p=document.querySelector("[data-story-fallback] [data-projects]");if(p){p.id="projects";if(location.hash==="#projects")p.scrollIntoView()}},20000)}catch(e){}})();`;

/**
 * The mode the boot script chose, read once by the story. Kept in a value React can't touch: a browser extension that
 * edits the page (Liam's QuillBot, 2026-10-12) makes hydration fail, and React's re-render resets <html>'s attributes,
 * wiping data-loader before the story mounts. Re-applies the hold if it was wiped; used up, so a later client-side arrival
 * (no boot script) reads none.
 */
export function readLoaderMode(): LoaderMode | "none" {
  const w = window as unknown as { __loaderMode?: LoaderMode };
  let mode: LoaderMode | "none" = w.__loaderMode ?? (document.documentElement.dataset.loader as LoaderMode | undefined) ?? "none";
  delete w.__loaderMode;
  // (the menu's Projects pressed before the story was there: straight to them, as a link to them does)
  if ((mode === "play" || mode === "reduced") && DEEP.includes(window.location.hash) && !new URLSearchParams(window.location.search).has("loader")) document.documentElement.dataset.loader = mode = "fade";
  if (mode === "play" || mode === "reduced") document.documentElement.dataset.loader = mode;
  return mode;
}

/** The loader is done (or failed, or passed over): scrolling is free. */
export function releaseHold(): void {
  delete document.documentElement.dataset.loader;
  holdScroll(false);
}

/** The scroll cue may come in (LOADER.copy), scrolling still held until the release. */
export function showCopy(): void {
  if (document.documentElement.dataset.loader) document.documentElement.dataset.loader = "arriving";
}

/** The story has started: the boot net stands down; if it had already given up (a script over 20 s late), the story
 *  takes the page back from the plain version. */
export function storyStarted(): void {
  (window as unknown as { __storyMounted?: boolean }).__storyMounted = true;
  delete document.documentElement.dataset.storyFailed;
  const p = document.querySelector("[data-story-fallback] [data-projects]");
  if (p) p.removeAttribute("id");
}
