import type { ComponentType } from "react";

export type CaseSlug = "eventread" | "cyvore" | "pulse" | "nordic-logic" | "marni-came" | "orbit";

/** Spec §2: the eight blocks of the frame, in page order. */
export type BlockId =
  | "hero"
  | "atAGlance"
  | "problem"
  | "signature"
  | "supporting"
  | "challenges"
  | "outcome"
  | "next";

/** Engineering-only challenges are allowed, but never alone (spec §3.3). */
export type ChallengeKind = "design" | "user" | "stakeholder" | "engineering";

interface ChallengeBase {
  kind: ChallengeKind;
  title: string;
  /** The opening words of the title that carry its weight (Cyvore: bold, the rest light). */
  key?: string;
}
/** What happened, what I did, what it changed. */
export interface StepChallenge extends ChallengeBase {
  /** What happened. */
  happened: string;
  /** What I did. */
  did: string;
  /** What it changed: a number or a concrete fact. */
  changed: string;
}
/** A before and an after, each a screen with one line under it (Orbit, round 4). The study's ChallengeExtras shows the
 *  two screens and gets these lines to put under them. */
export interface PairChallenge extends ChallengeBase {
  before: string;
  after: string;
}
/** One example inside a story challenge: what went wrong, and the fix. `id` names the study's visual for it. */
export interface ChallengeExample {
  id: string;
  title: string;
  happened: string;
  fix: string;
}
/** A challenge told as a short story, with examples under it (Orbit, round 5). The study's ChallengeExtras gets the
 *  examples and sets each with its visual. */
export interface StoryChallenge extends ChallengeBase {
  story: string;
  /** The story's last line, set in bold (Cyvore). */
  lesson?: string;
  examples?: readonly ChallengeExample[];
}
export type Challenge = StepChallenge | PairChallenge | StoryChallenge;
export const isPairChallenge = (c: Challenge): c is PairChallenge => "before" in c;
export const isStoryChallenge = (c: Challenge): c is StoryChallenge => "story" in c;
/** Every line of a challenge, in reading order (for checks over a study's words). */
export const challengeTexts = (c: Challenge): string[] =>
  isPairChallenge(c) ? [c.title, c.before, c.after]
  : isStoryChallenge(c) ? [c.title, c.story, ...(c.lesson ? [c.lesson] : []), ...(c.examples ?? []).flatMap((e) => [e.title, e.happened, e.fix])]
  : [c.title, c.happened, c.did, c.changed];

export interface AtAGlance {
  role: string;
  timeline: string;
  team: string;
  tools: readonly string[];
  /** Only where it explains the context (contract, course project). */
  type?: string;
  /** One headline result, where the study wants it up front (the full Impact block stays at the end). */
  impact?: string;
}

/** An image or video from the board, served from public/case-studies/<slug>/. */
export interface Media {
  src: string;
  alt: string;
  width: number;
  height: number;
  poster?: string;
}

export interface Quote {
  text: string;
  name: string;
  title: string;
}

export interface Outcome {
  /** "Outcome" on every study (Orbit first, Liam, 8 Dec 2026: there was no impact to report); a study with numbers names it
   *  "Impact" (Marni Came). */
  title?: string;
  lines: readonly string[];
  quote?: Quote;
  link?: { href: string; label: string };
}

export interface CaseStudy {
  slug: CaseSlug;
  title: string;
  descriptor: string;
  /** The one line approved for the home page. */
  line: string;
  liveUrl?: string;
  /** The hero's link text where the board words it (Orbit: "Try Orbit"); "Visit site" otherwise. */
  liveLabel?: string;
  atAGlance: AtAGlance;
  challenges: readonly Challenge[];
  /** One line under the Challenges title, where the board has one (Orbit: who the testers were). */
  challengesIntro?: string;
  outcome: Outcome;
  /** What the previous study shows of this one when it "peeks in" (Part C: next-project block). */
  peek: Media;
  /** One challenge is enough: the others are told where they happened (Cyvore, Liam, 18 Dec 2026). */
  oneChallenge?: true;
  /** A study's own most challenges, when Liam has chosen more than 3 (Orbit, 25 Dec 2026: 4). */
  challengeCap?: number;
  /** A study's own screen cap, when Liam has chosen to let it run longer than SCREEN_CAP. */
  screenCap?: number;
  /** Screens per block at 1440×900 (spec §2). */
  budget: Readonly<Record<BlockId, number>>;
}

export interface CaseStudyEntry {
  study: CaseStudy;
  Middle: ComponentType;
  /** The hero's product visual, from the board. */
  HeroVisual: ComponentType;
  /** Each challenge's chips (and final screen, where the board shows one), from the board. */
  ChallengeExtras: ComponentType<{ index: number; pair?: { before: string; after: string } }>;
  /** Under the challenges, where a board shows something that belongs to all of them (Nordic Logic: the Claude Code exchanges). */
  ChallengesAfter?: ComponentType;
  /** Between the Challenges and the Outcome, where the challenges led to the solution and so come before it (Cyvore,
   *  Liam, 18 Dec 2026: the story never goes back in time). */
  AfterChallenges?: ComponentType;
  /** After the Outcome, what came of the project next (Cyvore: Scan My SMS). */
  AfterOutcome?: ComponentType;
  /** In the Outcome, between the lines and the link (Nordic Logic: the site on a phone). */
  OutcomeVisual?: ComponentType;
  /** Page-wide controls a study adds to the shell, after Back (Marni Came: its sound toggle). */
  Shell?: ComponentType;
}
