// the hero first: it brings orbit.css. With the handwriting font (orbit/fonts.ts) ahead of it, the bundler put that font
// in the CSS every page shares, and every page preloaded it.
import { OrbitHeroVisual } from "@/components/case-study/orbit/hero-visual";
import { OrbitChallengeExtras } from "@/components/case-study/orbit/challenge-extras";
import { OrbitOutcomeVisual } from "@/components/case-study/orbit/outcome-visual";
import type { CaseStudyEntry } from "@/lib/case-studies/types";
import { orbit } from "./orbit";
import OrbitMiddle from "./orbit.mdx";

/** The /orbit page's study: its own content, visuals and middle only, so the page bundles nothing of the other studies. */
export const orbitEntry: CaseStudyEntry = { study: orbit, Middle: OrbitMiddle, HeroVisual: OrbitHeroVisual, ChallengeExtras: OrbitChallengeExtras, OutcomeVisual: OrbitOutcomeVisual };
