import localFont from "next/font/local";

/** The hand (Character, board 05): Caveat, self-hosted by next/font, for Orbit's own lines on the persona board and the notes on his sketchbook (a product
 *  piece; every word Liam writes elsewhere is Geist). */
export const orbitHand = localFont({
  src: "../../../fonts/caveat/caveat-600.woff2",
  weight: "600",
  style: "normal",
  variable: "--or-hand",
  display: "swap",
  fallback: ["Caveat Fallback"],
  adjustFontFallback: false,
});
