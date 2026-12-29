import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { OrbitQuiet, WELCOME_FILM } from "./drift";
import { OrbitShown, SHOWN_FILM, SHOWN_LINE, SHOWN_NOTE, SHOWN_TESTS, testAt } from "./shown";

describe("The three tests, right after the hero (Liam, 29 Dec 2026)", () => {
  test("one phone, one film, one title, one line and the three tests", () => {
    const { container } = render(<OrbitShown />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(SHOWN_LINE.join(" "));
    expect(screen.getByText(SHOWN_NOTE)).toBeTruthy();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([...SHOWN_TESTS]);
    expect(container.querySelectorAll(".pm")).toHaveLength(1);
    expect(container.querySelectorAll("video")).toHaveLength(1);
  });
  test("the underlined name is the test on the phone, all through the film", () => {
    expect([0, 1.8, 1.9, 8.8, 8.95, 14.9, 15, 23].map((t) => SHOWN_TESTS[testAt(t)])).toEqual(["SAT", "SAT", "US citizenship", "US citizenship", "Life in the UK", "Life in the UK", "SAT", "SAT"]);
    const { container } = render(<OrbitShown />);
    expect([...container.querySelectorAll("[data-on]")].map((e) => e.textContent)).toEqual(["SAT"]);
  });
  test("the film says what each test's picture is, and its files are there", () => {
    for (const t of SHOWN_TESTS) expect(SHOWN_FILM.alt).toContain(t);
    for (const f of [SHOWN_FILM.src, SHOWN_FILM.src.replace(".mp4", ".webm"), SHOWN_FILM.poster!]) expect(existsSync(`public${f}`), f).toBe(true);
  });
  test("it comes before the Problem", () => {
    const mdx = readFileSync("src/content/case-studies/orbit.mdx", "utf8");
    expect(mdx.indexOf("<OrbitShown")).toBeGreaterThan(-1);
    expect(mdx.indexOf("<OrbitShown")).toBeLessThan(mdx.indexOf("<OrbitWhy"));
  });
});

describe("The app's first screen, between the problem and the solution (Liam, 23 Dec 2026)", () => {
  test("one phone playing the opening, among drawings screen readers don't hear", () => {
    const { container } = render(<OrbitQuiet />);
    expect(container.querySelectorAll("video")).toHaveLength(1);
    expect(WELCOME_FILM.alt).toMatch(/Understand it\. Remember it\./);
    expect(container.querySelector(".drift")!.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector(".jr-still")).toBeTruthy();
  });
});
