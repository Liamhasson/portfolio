import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ORBIT_PROBLEM_LOOP } from "@/content/case-studies/orbit-media";
import { PROBLEM_ZOOM, ProblemLoop, frameProgress, zoomAt } from "./problem-loop";

type IOEntry = { isIntersecting: boolean };
let observers: { cb: (e: IOEntry[]) => void; opts?: IntersectionObserverInit }[] = [];
let reduce = false;

beforeEach(() => {
  observers = [];
  reduce = false;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(cb: (e: IOEntry[]) => void, opts?: IntersectionObserverInit) { observers.push({ cb, opts }); }
    observe() {} unobserve() {} disconnect() {}
  });
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("prefers-reduced-motion"), media: q, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("the scroll to framing mapping", () => {
  test("progress: 0 as the frame's top enters at the bottom, 1 as its bottom leaves at the top, clamped", () => {
    expect(frameProgress(900, 470, 900)).toBe(0);
    expect(frameProgress(2000, 470, 900)).toBe(0);
    expect(frameProgress(-470, 470, 900)).toBe(1);
    expect(frameProgress(-5000, 470, 900)).toBe(1);
    expect(frameProgress((900 - 470) / 2, 470, 900)).toBeCloseTo(0.5, 6);   // centred in the view
  });

  test("the zoom runs from the wide framing to the close-up, clamped and never going back", () => {
    expect(zoomAt(-1)).toBe(PROBLEM_ZOOM.from);
    expect(zoomAt(0)).toBe(PROBLEM_ZOOM.from);
    expect(zoomAt(1)).toBe(PROBLEM_ZOOM.to);
    expect(zoomAt(9)).toBe(PROBLEM_ZOOM.to);
    expect(PROBLEM_ZOOM.from).toBe(1);
    expect(PROBLEM_ZOOM.to).toBeGreaterThanOrEqual(1.5);
    expect(PROBLEM_ZOOM.to).toBeLessThanOrEqual(1.7);
    let last = -Infinity;
    for (let p = -0.2; p <= 1.2; p += 0.01) {
      const z = zoomAt(p);
      expect(z).toBeGreaterThanOrEqual(last);
      expect(z).toBeGreaterThanOrEqual(PROBLEM_ZOOM.from);
      expect(z).toBeLessThanOrEqual(PROBLEM_ZOOM.to);
      last = z;
    }
  });
});

describe("ProblemLoop", () => {
  const renderLoop = () => render(<ProblemLoop media={ORBIT_PROBLEM_LOOP} />).container;

  test("a muted, looping, inline video with its poster, nothing loaded up front", () => {
    const v = renderLoop().querySelector("video")!;
    expect(v.muted).toBe(true);
    expect(v.loop).toBe(true);
    expect(v.hasAttribute("playsinline")).toBe(true);
    expect(v.getAttribute("preload")).toBe("none");
    expect(v.getAttribute("poster")).toBe(ORBIT_PROBLEM_LOOP.poster);
  });

  test("plays only while in view, pauses out of view", () => {
    renderLoop();
    const seen = observers.find((o) => typeof o.opts?.threshold === "number")!;
    expect(seen).toBeDefined();
    act(() => seen.cb([{ isIntersecting: true }]));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    act(() => seen.cb([{ isIntersecting: false }]));
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });

  test("reduced motion: the poster at the middle framing, no zoom on scroll, never played", () => {
    reduce = true;
    const frame = renderLoop().querySelector(".vis") as HTMLElement;
    expect(frame.style.getPropertyValue("--z")).toBe(String(zoomAt(0.5)));
    expect(observers).toHaveLength(0);
    act(() => { window.dispatchEvent(new Event("scroll")); });
    expect(frame.style.getPropertyValue("--z")).toBe(String(zoomAt(0.5)));
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(frame.querySelector("video")!.getAttribute("poster")).toBe(ORBIT_PROBLEM_LOOP.poster);
  });
});
