import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { OrbitQuiet, WELCOME_FILM } from "./drift";
import { OrbitShown } from "./shown";

describe("A class at home, right after the hero (Liam, 31 Dec 2026)", () => {
  test("one picture, and no words beside it", () => {
    const { container } = render(<OrbitShown />);
    expect(container.textContent).toBe("");
    expect(screen.getByRole("region", { name: "A class in Orbit, at home" })).toBeTruthy();
    expect(screen.getByRole("img", { name: /Magna Carta/ })).toBeTruthy();
    expect(container.querySelector("video")).toBeNull();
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
