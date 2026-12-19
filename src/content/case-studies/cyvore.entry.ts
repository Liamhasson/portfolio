import { CyvoreHero } from "@/components/case-study/cyvore/hero-visual";
import { CyvoreChallengeExtras } from "@/components/case-study/cyvore/challenge-extras";
import { CyvoreScanMySms } from "@/components/case-study/cyvore/scan-my-sms";
import { CyvoreSolution } from "@/components/case-study/cyvore/solution";
import type { CaseStudyEntry } from "@/lib/case-studies/types";
import { cyvore } from "./cyvore";
import CyvoreMiddle from "./cyvore.mdx";

/** The /cyvore page's study: its own content, visuals and middle only, so the page bundles nothing of the other studies. */
export const cyvoreEntry: CaseStudyEntry = { study: cyvore, Middle: CyvoreMiddle, HeroVisual: CyvoreHero, ChallengeExtras: CyvoreChallengeExtras, AfterChallenges: CyvoreSolution, AfterOutcome: CyvoreScanMySms };
