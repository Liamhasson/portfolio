import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ChallengeList } from "@/components/case-study/challenge-list";
import { orbit } from "@/content/case-studies/orbit";
import { OrbitBuilt } from "./built";
import { OrbitPersonal } from "./personal";
import { OrbitChallengeExtras } from "./challenge-extras";
import { OrbitCharacter } from "./character";
import { OrbitProblem } from "./problem";
import { OrbitSolution } from "./solution";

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

vi.mock("next/font/google", () => ({ Caveat: () => ({ className: "caveat", variable: "or-hand", style: { fontFamily: "Caveat" } }) }));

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

describe("word limits per section", () => {
  // round 4: the two tests in numbers (Liam's approved stats, 6 Dec 2026) add their two lines, so Problem at most 120
  test("Problem: at most 120", () => {
    const { container } = render(<OrbitProblem kind="problem" title="Problem" />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(120);
  });
  test("Solution: at most 95", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(95);
  });
  test("Character: at most 40", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(40);
  });
  // round 4: Personalization replaces Business; Liam asked for descriptions that aren't evasive, four moments with a line
  // or two each (draft approved 6 Dec 2026), so at most 110; their titles aren't counted, as Challenges' aren't
  test("Personalization: at most 110", () => {
    const { container } = render(<OrbitPersonal kind="supporting" title="Personalization" />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(110);
  });
  // round 7 (Liam, 8 Dec 2026): his own answer on how he built it and what the learner gets, approved word for word, so 170
  test("How it was built: at most 170", () => {
    const { container } = render(<OrbitBuilt kind="supporting" title="How it was built" />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(170);
  });
  // round 5 (Liam, 6 Dec 2026): two challenges from the build, each a short story, the second with three examples and
  // their fixes (copy approved that day), so at most 140; its titles aren't counted, as before
  test("Challenges: at most 185", () => {
    const { container } = render(<ChallengeList challenges={orbit.challenges} intro={orbit.challengesIntro} Extras={OrbitChallengeExtras} />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(185);
  });
});
