import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { beforeEach, expect, test, vi } from "vitest";
import { HeroFirst } from "./hero-copy";
import { HeroOverlay } from "./hero-overlay";

beforeEach(() => { window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never; });

const words = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>("[data-copy] h1, [data-copy] p, [data-copy] nav a")].map((el) => [el.textContent, el.className.replace("is-on", "").trim(), el.getAttribute("href")]);

test("the words in the page's own HTML are the story's own: the same, in the same type, so nothing moves when it takes over", () => {
  const first = words(render(<HeroFirst />).container), story = words(render(<HeroOverlay exit={() => 0} scrolled={() => 0} />).container);
  expect(first.length).toBe(5);
  expect(first).toEqual(story);
});

test("they show only while the loader is on: not over a page that opens further down, nor over the plain version", () => {
  const css = readFileSync("src/app/lab/sand/hero-ways.css", "utf8");
  expect(css).toMatch(/\.hero-first \{ display: none; \}/);
  expect(css).not.toMatch(/data-loader="fade"\] \.hero-first/);
});
