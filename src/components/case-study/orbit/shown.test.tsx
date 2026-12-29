import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { OrbitQuiet, WELCOME_FILM } from "./drift";
import { OrbitShown, SHOWN_ALT, SHOWN_FILMS, SHOWN_LINE, SHOWN_NOTE } from "./shown";

describe("The Titanic, right after the hero (Liam, 29 Dec 2026)", () => {
  test("one title, one line, and a film for each layout", () => {
    const { container } = render(<OrbitShown />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(SHOWN_LINE.join(" "));
    expect(screen.getByText(SHOWN_NOTE)).toBeTruthy();
    expect([...container.querySelectorAll("video")].map((v) => v.getAttribute("data-src"))).toEqual(SHOWN_FILMS.map((f) => f.src));
  });
  test("it never lists the tests or counts the classes: that says where the app ends", () => {
    const { container } = render(<OrbitShown />);
    expect(container.textContent).not.toMatch(/SAT|citizenship|Life in the UK|\d/);
  });
  test("the films' files are there, and never both on screen", () => {
    for (const f of SHOWN_FILMS) for (const p of [f.src, f.poster, ...("webm" in f.webm ? [f.webm.webm] : [])]) expect(existsSync(`public${p}`), p).toBe(true);
    const css = readFileSync("src/components/case-study/orbit/orbit.css", "utf8");
    expect(css).toContain(".sh-film.tall { display: none; }");
    expect(css).toContain(".sh-film.wide { display: none; }");
    expect(SHOWN_ALT).toMatch(/Titanic/);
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
