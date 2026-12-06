import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ChallengeList } from "@/components/case-study/challenge-list";
import { orbit } from "@/content/case-studies/orbit";
import { OrbitBuilt } from "./built";
import { OrbitBusiness } from "./business";
import { OrbitChallengeExtras } from "./challenge-extras";
import { OrbitCharacter } from "./character";
import { OrbitProblem } from "./problem";
import { OrbitSolution } from "./solution";

/* Word limits (Liam, 6 Dec 2026: "make sure we are not deviating"; spec 2026-12-06 §3): Liam's own words per section,
   titles, labels, sources, quotes and step numbers not counted. Problem, Solution and Challenges (three stories in one
   block, round 3) at most 60, every other block 40. Round 4: Problem at most 110, as its statement is Liam's approved
   template sentence (75 words, 6 Dec 2026) and its six problem lines stay beside the recordings. */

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
  c.querySelectorAll("h2, q, blockquote, .src, .vh, .label, .tag, .mood-name, .sol-n, .ff, .ch-num, .ch-title, .k").forEach((e) => e.remove());
  return (c.textContent ?? "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

describe("word limits per section", () => {
  test("Problem: at most 110", () => {
    const { container } = render(<OrbitProblem kind="problem" title="Problem" />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(110);
  });
  test("Solution: at most 60", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(60);
  });
  test("Character: at most 40", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(40);
  });
  // round 4: Liam asked for more on Business; the road's four steps and the measure raised it to 50 (approved 6 Dec 2026)
  test("Business: at most 50", () => {
    const { container } = render(<OrbitBusiness kind="supporting" title="Business" />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(50);
  });
  test("How it was built: at most 40", () => {
    const { container } = render(<OrbitBuilt kind="supporting" title="How it was built" />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(40);
  });
  test("Challenges: at most 60", () => {
    const { container } = render(<ChallengeList challenges={orbit.challenges} intro={orbit.challengesIntro} Extras={OrbitChallengeExtras} />);
    expect(ownWords(container.querySelector("section")!)).toBeLessThanOrEqual(60);
  });
});
