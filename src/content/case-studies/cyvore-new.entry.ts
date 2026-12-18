import { CyvoreNewHero } from "@/components/case-study/cyvore-new/hero-visual";
import { CyvoreNewChallengeExtras } from "@/components/case-study/cyvore-new/challenge-extras";
import { CyvoreNewScanMySms } from "@/components/case-study/cyvore-new/scan-my-sms";
import { CyvoreNewSolution } from "@/components/case-study/cyvore-new/solution";
import type { CaseStudyEntry } from "@/lib/case-studies/types";
import { cyvoreNew } from "./cyvore-new";
import CyvoreNewMiddle from "./cyvore-new.mdx";

/** The /cyvore-new page's study: its own content, visuals and middle only, so the page bundles nothing of the other studies. */
export const cyvoreNewEntry: CaseStudyEntry = { study: cyvoreNew, Middle: CyvoreNewMiddle, HeroVisual: CyvoreNewHero, ChallengeExtras: CyvoreNewChallengeExtras, AfterChallenges: CyvoreNewSolution, AfterOutcome: CyvoreNewScanMySms };
