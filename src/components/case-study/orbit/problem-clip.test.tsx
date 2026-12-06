import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ProblemClip, activeAt, type Cues } from "./problem-clip";

const CUES: Cues = {
  duration: 20,
  lines: [
    { n: 1, from: 2, to: 5, rings: [{ from: 2, to: 5, x: 0.1, y: 0.2, w: 0.8, h: 0.3 }] },
    { n: 2, from: 8, to: 12, rings: [{ from: 8, to: 10, x: 0, y: 0.5, w: 1, h: 0.1 }, { from: 10, to: 12, x: 0.05, y: 0.6, w: 0.9, h: 0.4 }] },
  ],
  ff: [{ from: 0, to: 2, speed: 9 }, { from: 5, to: 8, speed: 20 }, { from: 8, to: 10, speed: 4 }],
};
const MEDIA = { src: "/x/a.mp4", poster: "/x/a.jpg", alt: "A recording of an app, sped up between moments.", width: 780, height: 1688 };
const LINES = ["First moment.", "Second moment."];

let frames: FrameRequestCallback[] = [];
let reduce = false;
beforeEach(() => {
  frames = []; reduce = false;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** Plays the video at `t` seconds and runs one animation frame. */
function at(v: HTMLVideoElement, t: number) {
  Object.defineProperty(v, "currentTime", { configurable: true, get: () => t });
  Object.defineProperty(v, "paused", { configurable: true, get: () => false });
  act(() => { const f = frames; frames = []; f.forEach((cb) => cb(0)); });
}

describe("activeAt", () => {
  test("inside a line: that line, its ring for that moment, and the speed if it's sped up", () => {
    expect(activeAt(CUES, 3)).toEqual({ line: 1, ring: { x: 0.1, y: 0.2, w: 0.8, h: 0.3 }, ff: null });
    expect(activeAt(CUES, 9)).toEqual({ line: 2, ring: { x: 0, y: 0.5, w: 1, h: 0.1 }, ff: 4 });
    expect(activeAt(CUES, 11)).toEqual({ line: 2, ring: { x: 0.05, y: 0.6, w: 0.9, h: 0.4 }, ff: null });
  });
  test("between lines: no line, no ring; the fast-forward's speed while it runs", () => {
    expect(activeAt(CUES, 1)).toEqual({ line: null, ring: null, ff: 9 });
    expect(activeAt(CUES, 6)).toEqual({ line: null, ring: null, ff: 20 });
    expect(activeAt(CUES, 15)).toEqual({ line: null, ring: null, ff: null });
  });
  test("edges: a line starts at its from and ends before its to; past the end or before 0, nothing", () => {
    expect(activeAt(CUES, 2).line).toBe(1);
    expect(activeAt(CUES, 5).line).toBeNull();
    expect(activeAt(CUES, 25)).toEqual({ line: null, ring: null, ff: null });
    expect(activeAt(CUES, -1)).toEqual({ line: null, ring: null, ff: null });
  });
});

describe("ProblemClip", () => {
  test("its lines, numbered in order, all readable; nothing lit before it plays", () => {
    const { container } = render(<ProblemClip media={MEDIA} cues={CUES} lines={LINES} />);
    const items = [...container.querySelectorAll("ol.moments li")];
    expect(items.map((li) => li.textContent)).toEqual(LINES);
    expect(container.querySelector("li[data-on]")).toBeNull();
    expect(container.querySelector(".ring")?.hasAttribute("hidden")).toBe(true);
    expect(container.querySelector(".ff")?.hasAttribute("hidden")).toBe(true);
    const v = container.querySelector(".pm-screen video")!;
    expect(v.getAttribute("aria-label")).toBe(MEDIA.alt);
    expect(v.getAttribute("poster")).toBe(MEDIA.poster);
  });

  test("while it plays, the line on screen lights, its ring marks the spot, and the speed tag shows while sped up", () => {
    const { container } = render(<ProblemClip media={MEDIA} cues={CUES} lines={LINES} />);
    const v = container.querySelector("video")!;
    act(() => { v.dispatchEvent(new Event("play")); });
    at(v, 9);
    const lit = [...container.querySelectorAll("ol.moments li")].map((li) => li.getAttribute("data-on"));
    expect(lit).toEqual([null, "yes"]);
    const ring = container.querySelector<HTMLElement>(".ring")!;
    expect(ring.hasAttribute("hidden")).toBe(false);
    expect([ring.style.left, ring.style.top, ring.style.width, ring.style.height]).toEqual(["0%", "50%", "100%", "10%"]);
    const tag = container.querySelector(".ff")!;
    expect(tag.hasAttribute("hidden")).toBe(false);
    expect(tag.textContent).toBe("▶▶ 4×");
    expect(tag.getAttribute("aria-hidden")).toBe("true");
    at(v, 6);
    expect(container.querySelector("li[data-on]")).toBeNull();
    expect(container.querySelector(".ring")?.hasAttribute("hidden")).toBe(true);
    expect(container.querySelector(".ff")?.textContent).toBe("▶▶ 20×");
    at(v, 3);
    expect(container.querySelector("li[data-on]")?.textContent).toBe("First moment.");
    expect(container.querySelector(".ff")?.hasAttribute("hidden")).toBe(true);
  });

  test("paused (off screen): the loop stops asking for frames", () => {
    const { container } = render(<ProblemClip media={MEDIA} cues={CUES} lines={LINES} />);
    const v = container.querySelector("video")!;
    act(() => { v.dispatchEvent(new Event("play")); });
    at(v, 3);
    act(() => { v.dispatchEvent(new Event("pause")); });
    frames = [];
    Object.defineProperty(v, "paused", { configurable: true, get: () => true });
    act(() => { v.dispatchEvent(new Event("timeupdate")); });
    expect(frames).toHaveLength(0);
  });

  test("reduced motion: every line shown, none lit, no ring, no tag, even if it plays", () => {
    reduce = true;
    const { container } = render(<ProblemClip media={MEDIA} cues={CUES} lines={LINES} />);
    const v = container.querySelector("video")!;
    act(() => { v.dispatchEvent(new Event("play")); });
    at(v, 9);
    expect(container.querySelectorAll("ol.moments li")).toHaveLength(2);
    expect(container.querySelector("li[data-on]")).toBeNull();
    expect(container.querySelector(".ring")?.hasAttribute("hidden")).toBe(true);
    expect(container.querySelector(".ff")?.hasAttribute("hidden")).toBe(true);
  });
});
