import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ChallengeList } from "@/components/case-study/challenge-list";
import { orbit } from "@/content/case-studies/orbit";
import { ORBIT_JOURNEY } from "@/content/case-studies/orbit-journey";
import { OrbitCorrections } from "./corrections";
import { OrbitMobile } from "./mobile";
import { OrbitSystem } from "./system";
import { OrbitWhy } from "./why";

/* Word limits (Liam, 6 Dec 2026: "make sure we are not deviating"; spec 2026-12-06 §3): Liam's own words per section,
   titles, labels, sources, quotes and step numbers not counted. Problem, Solution and Challenges (three stories in one
   block, round 3) at most 60, every other block 40. Round 4: Problem at most 110, as its statement is Liam's approved
   template sentence (75 words, 6 Dec 2026) and its six problem lines stay beside the recordings. Round 5: the Character
   board's titles and tags (.pb-t, .pb-tag) are not counted, as Challenges' and Personalization's titles are not.
   Challenge 01's diagram (7 Dec 2026): its stage names are labels, and its phone layout (.st-v) repeats the same notes,
   so only one layout's notes count (the same for every pencil diagram); its three short notes lift the cap to 145, and
   round 6's notes on what each studio stage is (in the app's hand) to 170, and Challenge 02's redline notes (8 Dec
   2026: four pencil captions on the AI's versions, six words at most each) to 180. Round 9 (8 Dec 2026): Challenge 02 is a task flow, whose plan
   steps are titles, and the redline captions became Figma comments, whose author, avatar and Corrected stamp are labels;
   its three comments of five words each lift the cap to 185. How it was built, round 5 (7 Dec
   2026): the story of building it in code in his voice, a line on each tool and the strip's six moments, at most 140.
   Round 6 (Liam, 6 Dec 2026: each solution must read as the answer to a problem we found): Solution at most 85, for the
   goal with the Problem's two numbers and one short crossed-out problem per part. Round 7: each part says "Problem:"
   and the problem as one plain sentence (Liam: no crossed-out line), at most 95. */

vi.mock("next/font/local", () => ({ default: () => ({ className: "caveat", variable: "or-hand", style: { fontFamily: "Caveat" } }) }));

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("requestAnimationFrame", () => 0);
  vi.stubGlobal("cancelAnimationFrame", () => {});
});
afterEach(() => { vi.unstubAllGlobals(); });

/** Liam's own words in a rendered section. */
export function ownWords(section: Element) {
  const c = section.cloneNode(true) as Element;
  c.querySelectorAll("h2, q, blockquote, .src, .vh, .label, .tag, .mood-name, .sol-n, .ff, .ch-num, .ch-title, .k, .pz-n, .pz-t, .pb-t, .pb-tag, .st-stage, .st-v, .rc-who, .rc-av, .fl-stamp, .fl-plan .fl-t").forEach((e) => e.remove());
  return (c.textContent ?? "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/* 22 Dec 2026 (Liam: "the best designed parts ... and also my reasonings"; few words): one learner's journey. Problem at
   most 75; each step of the Solution at most 65, its decision not counted; Mobile details at most 120 for four details;
   Design system at most 75 with its samples; the challenge at most 110 with its three examples. */
describe("word limits per section", () => {
  const words = (ui: React.ReactElement) => ownWords(render(ui).container.querySelector("section")!);
  test("Problem: at most 75", () => { expect(words(<OrbitWhy kind="problem" title="Problem" />)).toBeLessThanOrEqual(75); });
  test("Solution: at most 65 a step", () => {
    for (const s of ORBIT_JOURNEY) expect(`${s.problem} ${s.why}`.split(/\s+/).length, s.id).toBeLessThanOrEqual(65);
  });
  test("Mobile details: at most 120", () => { expect(words(<OrbitMobile kind="supporting" title="Mobile details" />)).toBeLessThanOrEqual(120); });
  test("Design system: at most 75", () => { expect(words(<OrbitSystem kind="supporting" title="Design system" />)).toBeLessThanOrEqual(75); });
  test("Challenge: at most 110", () => { expect(words(<ChallengeList challenges={orbit.challenges} Extras={OrbitCorrections} />)).toBeLessThanOrEqual(110); });
});
