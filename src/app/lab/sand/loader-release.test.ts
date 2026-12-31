// src/app/lab/sand/loader-release.test.ts
import { expect, test } from "vitest";
import { releaseHold } from "./loader-mode";
import { holdScroll, registerScroller } from "@/lib/smooth-scroll";

test("the hold locks scrolling through the smooth scroller, and the release (100%, or an error) frees it and shows the nav", () => {
  const calls: string[] = [];
  const off = registerScroller({ scrollTo: () => {}, stop: () => calls.push("stop"), start: () => calls.push("start") });
  holdScroll(true);
  document.documentElement.dataset.loader = "play";
  releaseHold();
  expect(document.documentElement.dataset.loader).toBeUndefined();
  expect(calls).toEqual(["stop", "start"]);
  off();
});

test("the copy arrives before the release: shown, scrolling still held", async () => {
  const { showCopy } = await import("./loader-mode");
  document.documentElement.dataset.loader = "play";
  showCopy();
  expect(document.documentElement.dataset.loader).toBe("arriving");
  releaseHold();
  expect(document.documentElement.dataset.loader).toBeUndefined();
});

test("while held, the menu, the name and the hero's words are there: only the scroll cue waits (Liam, 2026-12-30)", async () => {
  const { readFileSync } = await import("node:fs");
  const css = readFileSync("src/app/globals.css", "utf8");
  const held = css.split("}").filter((r) => r.includes("data-loader=") && /(visibility:\s*hidden|opacity:\s*0|display:\s*none)/.test(r));
  expect(held.length).toBe(1);
  expect(held[0]).toContain("[data-cue]");
  expect(held[0]).not.toMatch(/sh-nav|sh-name|sh-burger|hero-overlay|hero-first/);
});

test("the menu's Projects pressed before the story is there: read as a link to them, not as the loader", async () => {
  const { readLoaderMode } = await import("./loader-mode");
  (window as unknown as { __loaderMode?: string }).__loaderMode = "play";
  window.history.replaceState(null, "", "/#projects");
  expect(readLoaderMode()).toBe("fade");
  window.history.replaceState(null, "", "/");
  delete document.documentElement.dataset.loader;
});
