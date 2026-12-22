// the hero first: it brings orbit.css. With the handwriting font (orbit/fonts.ts) ahead of it, the bundler put that font
// in the CSS every page shares, and every page preloaded it.
import { OrbitHeroFilm } from "@/components/case-study/orbit/hero-film";
import { OrbitCorrections } from "@/components/case-study/orbit/corrections";
import { OrbitNextSteps } from "@/components/case-study/orbit/next-steps";
import type { CaseStudyEntry } from "@/lib/case-studies/types";
import { orbit } from "./orbit";
import OrbitMiddle from "./orbit.mdx";

/** The /orbit page's study: its own content, visuals and middle only, so the page bundles nothing of the other studies. */
export const orbitEntry: CaseStudyEntry = { study: orbit, Middle: OrbitMiddle, HeroVisual: OrbitHeroFilm, ChallengeExtras: OrbitCorrections, OutcomeVisual: OrbitNextSteps };
