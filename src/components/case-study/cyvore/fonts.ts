import localFont from "next/font/local";

// The replica's own type (refined version C): only inside Cyvore's product visuals.
export const michroma = localFont({
  src: "../../../fonts/michroma/michroma-400.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-michroma",
  display: "swap",
  fallback: ["Michroma Fallback"],
  adjustFontFallback: false,
});
export const iceland = localFont({
  src: "../../../fonts/iceland/iceland-400.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-iceland",
  display: "swap",
  fallback: ["Iceland Fallback"],
  adjustFontFallback: false,
});
export const inter = localFont({
  src: [
    { path: "../../../fonts/inter/inter-variable.woff2", weight: "400", style: "normal" },
    { path: "../../../fonts/inter/inter-variable.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
  fallback: ["Inter Fallback"],
  adjustFontFallback: false,
});
export const cyvoreFontVariables = [michroma.variable, iceland.variable, inter.variable].join(" ");
