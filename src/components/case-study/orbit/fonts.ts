import { Bricolage_Grotesque, Inter } from "next/font/google";

// The Orbit app's own type (its styles.css: --body Inter, --display Bricolage Grotesque; both SIL OFL): only inside
// product pieces, never in Liam's words. The hero's cards are product pieces (the board's .c-chip, .c-pill, .c-trip, .c-cut).
export const orbitInter = Inter({ weight: ["500", "600"], subsets: ["latin"], variable: "--font-orbit-inter", display: "swap" });
export const orbitBricolage = Bricolage_Grotesque({ weight: ["700"], subsets: ["latin"], variable: "--font-orbit-bricolage", display: "swap" });
export const orbitAppFontVariables = [orbitInter.variable, orbitBricolage.variable].join(" ");
