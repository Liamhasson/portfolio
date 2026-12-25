import { SCREEN_CAP } from "./budget";
import { challengeTexts, type CaseStudy } from "./types";

// Spec §3.2: small samples are counts ("5 of 6"), never percentages.
const SAMPLE_PERCENT =
  /\d+(?:\.\d+)?\s?(?:%|percent)\s+of\s+(?:\w+\s+){0,2}(?:testers|participants|users|people|stakeholders|interviewees|respondents)\b/i;

/** Returns every way a study breaks the frame; empty when it fits. */
export function validateCaseStudy(study: CaseStudy): string[] {
  const problems: string[] = [];
  const { slug, challenges, outcome, budget } = study;

  const least = study.oneChallenge ? 1 : 2;
  const most = study.challengeCap ?? 3;
  if (challenges.length < least || challenges.length > most) {
    problems.push(`${slug}: ${challenges.length} challenges (${least}–${most} allowed)`);
  }
  if (!challenges.some((c) => c.kind !== "engineering")) {
    problems.push(`${slug}: no design, user or stakeholder challenge`);
  }

  const cap = study.screenCap ?? SCREEN_CAP;
  const total = Math.round(Object.values(budget).reduce((s, n) => s + n, 0) * 10) / 10;
  if (total > cap) problems.push(`${slug}: ${total} screens (cap ${cap})`);

  const texts = [...challenges.flatMap(challengeTexts), ...outcome.lines];
  for (const text of texts) {
    if (SAMPLE_PERCENT.test(text)) problems.push(`${slug}: percentage of a small sample: "${text}"`);
  }

  return problems;
}
