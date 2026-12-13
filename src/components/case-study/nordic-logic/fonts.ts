import localFont from "next/font/local";

// Nordic Logic's own type (web-v2 DESIGN.md §3): only inside the product, the first audit and the system strip.
export const schibsted = localFont({
  src: [
    { path: "../../../fonts/schibsted-grotesk/schibsted-grotesk-variable.woff2", weight: "400", style: "normal" },
    { path: "../../../fonts/schibsted-grotesk/schibsted-grotesk-variable.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-schibsted",
  display: "swap",
  fallback: ["Schibsted Grotesk Fallback"],
  adjustFontFallback: false,
});
export const instrument = localFont({
  src: [
    { path: "../../../fonts/instrument-sans/instrument-sans-variable.woff2", weight: "400", style: "normal" },
    { path: "../../../fonts/instrument-sans/instrument-sans-variable.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-instrument",
  display: "swap",
  fallback: ["Instrument Sans Fallback"],
  adjustFontFallback: false,
});
export const plexMono = localFont({
  src: [
    { path: "../../../fonts/ibm-plex-mono/ibm-plex-mono-400.woff2", weight: "400", style: "normal" },
    { path: "../../../fonts/ibm-plex-mono/ibm-plex-mono-500.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-plex-mono",
  display: "swap",
  fallback: ["IBM Plex Mono Fallback"],
  adjustFontFallback: false,
});
/** The classes that define the three variables, plus .nl-fonts, which turns them into the --nl-* stacks. */
export const nordicFonts = ["nl-fonts", schibsted.variable, instrument.variable, plexMono.variable].join(" ");
