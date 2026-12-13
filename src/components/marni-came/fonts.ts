import localFont from "next/font/local";

// Marni Came's own type (spec 2026-10-20 §2 Decision 7): only inside the brand material and the band site.
export const cormorant = localFont({
  src: "../../fonts/cormorant-garamond/cormorant-garamond-600.woff2",
  weight: "600",
  style: "normal",
  variable: "--font-cormorant",
  display: "swap",
  fallback: ["Cormorant Garamond Fallback"],
  adjustFontFallback: false,
});
export const archivo = localFont({
  src: [
    { path: "../../fonts/archivo/archivo-variable.woff2", weight: "400", style: "normal" },
    { path: "../../fonts/archivo/archivo-variable.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-archivo",
  display: "swap",
  fallback: ["Archivo Fallback"],
  adjustFontFallback: false,
});
/** The classes that define the two variables, plus .mc-fonts, which turns them into the --mc-* stacks. */
export const marniFonts = ["mc-fonts", cormorant.variable, archivo.variable].join(" ");
