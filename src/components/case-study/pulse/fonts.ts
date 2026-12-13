import localFont from "next/font/local";

// The Pulse app's own type (Pulse v2 · Design System): only inside the coded screens.
export const spaceGrotesk = localFont({
  src: [
    { path: "../../../fonts/space-grotesk/space-grotesk-variable.woff2", weight: "400", style: "normal" },
    { path: "../../../fonts/space-grotesk/space-grotesk-variable.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-space-grotesk",
  display: "swap",
  fallback: ["Space Grotesk Fallback"],
  adjustFontFallback: false,
});
export const manrope = localFont({
  src: [
    { path: "../../../fonts/manrope/manrope-variable.woff2", weight: "400", style: "normal" },
    { path: "../../../fonts/manrope/manrope-variable.woff2", weight: "600", style: "normal" },
    { path: "../../../fonts/manrope/manrope-variable.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-manrope",
  display: "swap",
  fallback: ["Manrope Fallback"],
  adjustFontFallback: false,
});
export const pulseAppFontVariables = [spaceGrotesk.variable, manrope.variable].join(" ");
