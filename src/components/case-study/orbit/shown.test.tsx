import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { OrbitShown, SHOWN_FILM, SHOWN_LINE, SHOWN_NOTE } from "./shown";

describe("The maths class, right after the hero (Liam, 23 Dec 2026)", () => {
  test("one phone, one film, one title and one line", () => {
    const { container } = render(<OrbitShown />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(SHOWN_LINE.join(" "));
    expect(screen.getByText(SHOWN_NOTE)).toBeTruthy();
    expect(container.querySelectorAll(".pm")).toHaveLength(1);
    expect(container.querySelectorAll("video")).toHaveLength(1);
  });
  test("the film says what happens in it, and has a picture of its own for reduced motion", () => {
    const { container } = render(<OrbitShown />);
    expect(SHOWN_FILM.alt).toMatch(/turn/i);
    expect(container.querySelector(".jr-still")).toBeTruthy();
  });
  test("it comes before the Problem", () => {
    const mdx = readFileSync("src/content/case-studies/orbit.mdx", "utf8");
    expect(mdx.indexOf("<OrbitShown")).toBeGreaterThan(-1);
    expect(mdx.indexOf("<OrbitShown")).toBeLessThan(mdx.indexOf("<OrbitWhy"));
  });
});
