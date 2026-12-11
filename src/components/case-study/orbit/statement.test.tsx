import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { drawProgress } from "./draw-on-scroll";
import { PROBLEM_TEXT } from "./problem";
import { OrbitStatement, STATEMENT_LIGHT } from "./statement";

/* The problem statement on a screen of its own (Liam, 8 Dec 2026: "Just the text, no title. no visuals. just premium
   look for the text and give the problem statement the space it deserves"). */
/** Liam's approved draft (6 Dec 2026), its obstacle and root cause reworded on 11 Dec 2026 (the competitor reframe). */
const STATEMENT = "People with a test date, like the Life in the UK test or the SAT, are trying to learn the material before that day, but their study apps drill a bank of practice questions, because a bank only covers part of what the test can ask. This leads to learners who know the answers by heart but meet questions they've never seen on test day, which we can measure by how many pass on their first try.";
const KEYS = [
  "People with a test date", "drill a bank of practice questions", "only covers part of what the test can ask",
  "meet questions they've never seen on test day", "how many pass on their first try",
];

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("the problem statement's own screen", () => {
  test("just the statement, word for word: no title, no visual, no link, named for screen readers", () => {
    const { container } = render(<OrbitStatement kind="problem" title="Problem statement" />);
    const section = container.querySelector("section")!;
    expect(screen.getByRole("region", { name: "Problem statement" })).toBe(section);
    expect(section.dataset.block).toBe("problem");
    expect(PROBLEM_TEXT).toBe(STATEMENT);
    expect(section.textContent).toBe(STATEMENT);
    expect(section.querySelector("h1, h2, h3, img, video, canvas, svg, a, ul")).toBeNull();
    expect(section.children).toHaveLength(1);
    expect(section.classList.contains("pst")).toBe(true);
  });

  test("each part's key words, in reading order, light in turn, all lit once the screen is fully in view", () => {
    const { container } = render(<OrbitStatement kind="problem" title="Problem statement" />);
    const keys = [...container.querySelectorAll(".pst-text b")] as HTMLElement[];
    expect(keys.map((b) => b.textContent)).toEqual(KEYS);
    keys.forEach((b, i) => {
      expect(Number(b.style.getPropertyValue("--a"))).toBeCloseTo(STATEMENT_LIGHT[i][0], 9);
      expect(Number(b.style.getPropertyValue("--b"))).toBeCloseTo(STATEMENT_LIGHT[i][1], 9);
    });
    for (let i = 1; i < STATEMENT_LIGHT.length; i++) expect(STATEMENT_LIGHT[i][0]).toBeGreaterThanOrEqual(STATEMENT_LIGHT[i - 1][0]);
    // a full screen whose top is at the viewport's top: the last key is lit by then
    expect(STATEMENT_LIGHT.at(-1)![1]).toBeLessThanOrEqual(drawProgress(0, 900, 900));
    expect(STATEMENT_LIGHT[0][0]).toBeGreaterThan(drawProgress(900 * 0.72, 900, 900));   // nothing lit before it comes in
  });

  test("under reduced motion every key is lit from the start", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
    const section = render(<OrbitStatement kind="problem" title="Problem statement" />).container.querySelector("section")!;
    expect(section.style.getPropertyValue("--p")).toBe("1");
  });
});
