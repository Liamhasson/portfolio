import localFont from "next/font/local";

/** The sketches' handwriting (desk-sketches.ts): Caveat, self-hosted by next/font, loaded only with the story. Like the
 *  outlined name, it is drawn in the 3D scene, not page text (the type rules: Geist for all text). */
export const sketchFont = localFont({
  src: "../../../fonts/caveat/caveat-500.woff2",
  weight: "500",
  style: "normal",
  display: "swap",
  fallback: ["Caveat Fallback"],
  adjustFontFallback: false,
});

/** The notes' stories' handwriting (note-story/; Liam, 2026-10-13: the readable pencil hand of the approved mockups).
 *  Drawn on canvas, not page text, like the sketches'. */
export const storyFont = localFont({
  src: "../../../fonts/nothing-you-could-do/nothing-you-could-do-400.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  fallback: ["Nothing You Could Do Fallback"],
  adjustFontFallback: false,
});
