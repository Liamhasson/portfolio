import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AV1_LEVEL, ORBIT_PROBLEM_LOOP, av1Type } from "@/content/case-studies/orbit-media";
import { PICTURE, PROBLEM_ZOOM, ProblemLoop, ROW_CLEAR, STATUS_CLEAR, closeZoom, frameAt, frameProgress, framings, placeInFrame } from "./problem-loop";

type IOEntry = { isIntersecting: boolean; intersectionRatio: number };
type Obs = { cb: (e: IOEntry[]) => void; opts?: IntersectionObserverInit; disconnected: boolean };
let observers: Obs[] = [];
let reduce = false;
let mqListeners: ((e: { matches: boolean }) => void)[] = [];

beforeEach(() => {
  observers = [];
  reduce = false;
  mqListeners = [];
  vi.stubGlobal("IntersectionObserver", class {
    o: Obs;
    constructor(cb: (e: IOEntry[]) => void, opts?: IntersectionObserverInit) { this.o = { cb, opts, disconnected: false }; observers.push(this.o); }
    observe() {} unobserve() {} disconnect() { this.o.disconnected = true; }
  });
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: reduce && q.includes("prefers-reduced-motion"), media: q,
    addEventListener: (_: string, f: (e: { matches: boolean }) => void) => { mqListeners.push(f); },
    removeEventListener: (_: string, f: (e: { matches: boolean }) => void) => { mqListeners = mqListeners.filter((x) => x !== f); },
  }));
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** The frames the page makes (px, measured headless): desktop at 1100, 1280, 1440 and 1920; the phone layout at 390
 *  (and up to 624, the same in u) and at its widest, 1099. */
const FRAMES: [string, number, number][] = [
  ["1100", 317.8, 359], ["1280", 369.8, 417.8], ["1440", 416, 470], ["1920", 554.7, 626.7],
  ["390", 358, 460], ["768", 716.8, 736], ["1099", 1047.8, 736],
];
const bottomOf = (f: { z: number; ty: number }) => (1 - f.ty) / f.z;   // the picture's row at the frame's bottom edge

describe("the scroll to framing mapping", () => {
  test("progress: 0 as the frame's top enters at the bottom, 1 as its bottom leaves at the top, clamped", () => {
    expect(frameProgress(900, 470, 900)).toBe(0);
    expect(frameProgress(2000, 470, 900)).toBe(0);
    expect(frameProgress(-470, 470, 900)).toBe(1);
    expect(frameProgress(-5000, 470, 900)).toBe(1);
    expect(frameProgress((900 - 470) / 2, 470, 900)).toBeCloseTo(0.5, 6);   // centred in the view
  });

  test("the close-up is capped per frame so the class card keeps 16 px inside each side", () => {
    expect(PROBLEM_ZOOM.to).toBeGreaterThanOrEqual(1.5);
    expect(PROBLEM_ZOOM.to).toBeLessThanOrEqual(1.7);
    for (const [id, w, h] of FRAMES) {
      const close = framings(w, h)[2];
      const l = placeInFrame(w, h, close, PICTURE.card.left, 0.6).x, r = placeInFrame(w, h, close, PICTURE.card.right, 0.6).x;
      expect(l, `${id} left`).toBeGreaterThanOrEqual(PROBLEM_ZOOM.margin - 0.01);
      expect(w - r, `${id} right`).toBeGreaterThanOrEqual(PROBLEM_ZOOM.margin - 0.01);
      expect(close.z, id).toBeLessThanOrEqual(PROBLEM_ZOOM.to);
    }
    expect(closeZoom(416, 470)).toBeGreaterThan(1.45);                          // desktop: close
    expect(closeZoom(358, 460)).toBeGreaterThan(1.25);                          // a phone: less close, the card fills it
    expect(closeZoom(358, 460)).toBeLessThan(1.4);
    expect(closeZoom(1047.8, 736)).toBe(PROBLEM_ZOOM.to);                       // a wide frame: never closer than `to`
    expect(closeZoom(0, 0)).toBe(PROBLEM_ZOOM.to);                              // not laid out yet
  });

  test("at the start, middle and close-up no edge comes near a row, the status bar is wholly in or out, Orbit is whole", () => {
    expect(STATUS_CLEAR).toBeGreaterThan(18 / 460);   // the frame's corner radius, 18u, of its smallest height, 460u
    for (const [id, w, h] of FRAMES) {
      const tops: number[] = [];
      framings(w, h).forEach((f, i) => {
        const at = `${id} #${i}`;
        const b = bottomOf(f), t = b - 1 / f.z;                              // the picture's rows at the frame's edges
        tops.push(t);
        const px = (rows: number) => rows * f.z * h;                         // picture rows to frame px
        expect(b, `${at} bottom`).toBeLessThanOrEqual(1 + 1e-9);
        expect(f.ty, `${at} no more than the plain ground above the picture`).toBeLessThanOrEqual(PICTURE.reveal + 1e-9);
        expect(PICTURE.gaps.some(([lo, hi]) => b >= lo - 1e-9 && b <= hi + 1e-9), `${at} bottom ${b.toFixed(4)} in a gap`).toBe(true);
        for (const [top, bottom] of PICTURE.rows) {
          const gapB = b >= 1 - 1e-9 ? Infinity : Math.min(Math.abs(b - top), Math.abs(b - bottom));
          if (!(b > top && b < bottom)) expect(px(gapB), `${at} bottom edge ${b.toFixed(4)} near the row ${top}-${bottom}`).toBeGreaterThanOrEqual(ROW_CLEAR * h - 1e-6);
          else expect.fail(`${at} bottom edge cuts the row ${top}-${bottom}`);
        }
        // Orbit (from 0.27) whole, with room above him
        expect(px(PICTURE.rows[1][0] - t), `${at} Orbit`).toBeGreaterThanOrEqual(0.034 * h - 1e-6);
        const tl = placeInFrame(w, h, f, PICTURE.status.left, PICTURE.status.top);
        const br = placeInFrame(w, h, f, PICTURE.status.right, PICTURE.status.bottom);
        if (br.y <= 0) expect(br.y, `${at} status bar cleanly off`).toBeLessThanOrEqual(-ROW_CLEAR * h + 1e-6);
        else {
          expect(tl.y, `${at} status bar clear of the rounded corners`).toBeGreaterThanOrEqual(h * STATUS_CLEAR - 1e-6);
          expect(tl.x, `${at} 9:41`).toBeGreaterThanOrEqual(0);
          expect(br.x, `${at} battery`).toBeLessThanOrEqual(w);
        }
      });
      // the picture moves one way only: the middle's top row between the start's and the close-up's
      expect(tops[1], `${id} middle top`).toBeGreaterThanOrEqual(Math.min(tops[0], tops[2]) - 1e-9);
      expect(tops[1], `${id} middle top`).toBeLessThanOrEqual(Math.max(tops[0], tops[2]) + 1e-9);
      expect(framings(w, h)[2].z, `${id} a real close-up`).toBeGreaterThan(1.25);
    }
    // desktop: the close-up is Orbit, "Your first class is ready." and the class card's top (cut between its line and Start)
    const end = framings(416, 470)[2];
    expect(bottomOf(end)).toBeGreaterThan(PICTURE.gaps[0][0]);
    expect(bottomOf(end)).toBeLessThan(PICTURE.gaps[0][1]);
  });

  test("the framing runs start, middle, close-up: clamped, the scale never going back", () => {
    for (const [id, w, h] of FRAMES) {
      const keys = framings(w, h);
      expect(frameAt(-1, keys), id).toEqual(keys[0]);
      expect(frameAt(PROBLEM_ZOOM.start, keys), id).toEqual(keys[0]);
      expect(frameAt(0.5, keys).z, id).toBeCloseTo(keys[1].z, 9);
      expect(frameAt(0.5, keys).ty, id).toBeCloseTo(keys[1].ty, 9);
      expect(frameAt(PROBLEM_ZOOM.end, keys), id).toEqual(keys[2]);
      expect(frameAt(9, keys), id).toEqual(keys[2]);
      let last = -Infinity;
      for (let p = -0.2; p <= 1.2; p += 0.005) {
        const { z } = frameAt(p, keys);
        expect(z, id).toBeGreaterThanOrEqual(last);
        expect(z).toBeGreaterThanOrEqual(1);
        expect(z).toBeLessThanOrEqual(keys[2].z);
        last = z;
      }
    }
  });
});

test("orbit.css fits the picture to the frame's height and scales it about the card's middle and its top, as here", () => {
  const css = fs.readFileSync(path.join(process.cwd(), "src/components/case-study/orbit/orbit.css"), "utf8");
  const rule = css.match(/\.row2 \.vis video \{([^}]*)\}/)![1];
  expect(rule).toContain("height: 100%");
  expect(rule).toContain("aspect-ratio: 1476 / 1668");
  expect(rule).toContain("transform: translateX(-50%) translateY(var(--ty, 0%)) scale(var(--z, 1))");
  const origin = rule.match(/transform-origin: ([\d.]+)% 0;/)![1];
  expect(Number(origin) / 100).toBeCloseTo(PROBLEM_ZOOM.originX, 4);
  expect(PICTURE.aspect).toBe(ORBIT_PROBLEM_LOOP.width / ORBIT_PROBLEM_LOOP.height);
});

describe("ProblemLoop", () => {
  const webmType = av1Type(AV1_LEVEL.problem);
  const renderLoop = () => render(<ProblemLoop media={ORBIT_PROBLEM_LOOP} webmType={webmType} />);
  const nearby = () => observers.find((o) => typeof o.opts?.rootMargin === "string")!;
  const seen = () => observers.find((o) => Array.isArray(o.opts?.threshold))!;
  const middle = framings(0, 0)[1];   // jsdom lays nothing out
  const scrollAdds = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.filter((c) => c[0] === "scroll").length;

  test("a muted, looping, inline video with its poster, nothing loaded up front; the AV1 twin names its codec", () => {
    const v = renderLoop().container.querySelector("video")!;
    expect(v.muted).toBe(true);
    expect(v.loop).toBe(true);
    expect(v.hasAttribute("playsinline")).toBe(true);
    expect(v.getAttribute("preload")).toBe("none");
    expect(v.getAttribute("poster")).toBe(ORBIT_PROBLEM_LOOP.poster);
    expect([...v.querySelectorAll("source")].map((s) => s.getAttribute("type"))).toEqual(['video/webm; codecs="av01.0.12M.08"', "video/mp4"]);
  });

  test("plays only while a fifth of it at least is in view, pauses otherwise", () => {
    renderLoop();
    act(() => seen().cb([{ isIntersecting: true, intersectionRatio: 0.05 }]));
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    act(() => seen().cb([{ isIntersecting: true, intersectionRatio: 0.2 }]));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    const paused = vi.mocked(HTMLMediaElement.prototype.pause).mock.calls.length;
    act(() => seen().cb([{ isIntersecting: true, intersectionRatio: 0.1 }]));
    expect(vi.mocked(HTMLMediaElement.prototype.pause).mock.calls.length).toBe(paused + 1);
    act(() => seen().cb([{ isIntersecting: false, intersectionRatio: 0 }]));
    expect(vi.mocked(HTMLMediaElement.prototype.pause).mock.calls.length).toBe(paused + 2);
  });

  test("the scroll listener is on only while the frame is near the view", () => {
    const add = vi.spyOn(window, "addEventListener"), remove = vi.spyOn(window, "removeEventListener");
    renderLoop();
    expect(scrollAdds(add)).toBe(0);
    act(() => nearby().cb([{ isIntersecting: true, intersectionRatio: 0 }]));
    expect(scrollAdds(add)).toBe(1);
    expect(add.mock.calls.find((c) => c[0] === "scroll")![2]).toEqual({ passive: true });
    act(() => nearby().cb([{ isIntersecting: true, intersectionRatio: 0 }]));   // no second listener
    expect(scrollAdds(add)).toBe(1);
    act(() => nearby().cb([{ isIntersecting: false, intersectionRatio: 0 }]));
    expect(scrollAdds(remove)).toBe(1);
    expect(remove.mock.calls.find((c) => c[0] === "scroll")![1]).toBe(add.mock.calls.find((c) => c[0] === "scroll")![1]);
  });

  test("a resize while the frame is far away is caught up when it comes near: the narrow frame's close-up, not the wide one", () => {
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { cb(0); return 1; });
    let size = { width: 1047.8, height: 736 };                               // a phone held landscape: the wide frame
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() =>
      ({ top: -5000, left: 0, ...size, bottom: -5000 + size.height, right: size.width, x: 0, y: -5000, toJSON() {} }) as DOMRect);
    const frame = renderLoop().container.querySelector(".vis") as HTMLElement;
    size = { width: 358, height: 460 };                                      // turned to portrait, far from the block
    act(() => { window.dispatchEvent(new Event("resize")); });
    act(() => nearby().cb([{ isIntersecting: true, intersectionRatio: 0 }])); // then the frame comes near (past it: p = 1)
    const narrow = framings(358, 460)[2];
    expect(narrow.z).toBeLessThan(framings(1047.8, 736)[2].z);
    expect(frame.style.getPropertyValue("--z")).toBe(narrow.z.toFixed(4));
    expect(frame.style.getPropertyValue("--ty")).toBe(`${(narrow.ty * 100).toFixed(3)}%`);
  });

  test("unmounting removes the listeners, disconnects the observers, cancels the frame and pauses", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const cancel = vi.spyOn(window, "cancelAnimationFrame");
    const { unmount } = renderLoop();
    act(() => nearby().cb([{ isIntersecting: true, intersectionRatio: 0 }]));
    const paused = vi.mocked(HTMLMediaElement.prototype.pause).mock.calls.length;
    unmount();
    expect(scrollAdds(remove)).toBe(1);
    expect(remove.mock.calls.filter((c) => c[0] === "resize").length).toBeGreaterThanOrEqual(1);   // the always-on one too
    expect(observers.every((o) => o.disconnected)).toBe(true);
    expect(cancel).toHaveBeenCalled();
    expect(vi.mocked(HTMLMediaElement.prototype.pause).mock.calls.length).toBeGreaterThan(paused);
    expect(mqListeners).toHaveLength(0);
  });

  test("reduced motion: the poster at the middle framing, no zoom on scroll, never played", () => {
    reduce = true;
    const frame = renderLoop().container.querySelector(".vis") as HTMLElement;
    expect(frame.style.getPropertyValue("--z")).toBe(middle.z.toFixed(4));
    expect(frame.style.getPropertyValue("--ty")).toBe(`${(middle.ty * 100).toFixed(3)}%`);
    expect(observers).toHaveLength(0);
    act(() => { window.dispatchEvent(new Event("scroll")); });
    expect(frame.style.getPropertyValue("--z")).toBe(middle.z.toFixed(4));
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(frame.querySelector("video")!.getAttribute("poster")).toBe(ORBIT_PROBLEM_LOOP.poster);
  });

  test("reduced motion switched on while here: the zoom and the loop stop, the poster at the middle framing", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const frame = renderLoop().container.querySelector(".vis") as HTMLElement;
    act(() => nearby().cb([{ isIntersecting: true, intersectionRatio: 0 }]));
    act(() => seen().cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    const v = frame.querySelector("video")!;
    Object.defineProperty(v, "currentTime", { value: 2.5, configurable: true });   // it has played
    act(() => mqListeners.forEach((f) => f({ matches: true })));
    expect(observers.every((o) => o.disconnected)).toBe(true);
    expect(scrollAdds(remove)).toBe(1);
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalledTimes(1);   // back to the poster
    expect(frame.style.getPropertyValue("--z")).toBe(middle.z.toFixed(4));
    // and off again: moving once more
    act(() => mqListeners.forEach((f) => f({ matches: false })));
    expect(observers.filter((o) => !o.disconnected)).toHaveLength(2);
  });
});
