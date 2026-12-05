import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AV1_LEVEL, ORBIT_LOOPS, ORBIT_SOLUTION_STILLS, av1Type } from "@/content/case-studies/orbit-media";
import { ORBIT_STAGE } from "./hero-orbit";
import { ORBIT_RESEARCH, OrbitSolution, SOLUTION_OPEN, SOLUTION_SMALL_PRINT, SOLUTION_STEPS } from "./solution";
import {
  HANDOFF, PIN_END, SOLUTION_CHAPTERS, SWAP_SETTLE_S, chapterAt, phoneScale, pinPose, pinProgress, stackPose, swapNudge,
} from "./solution-pin";

type IOEntry = { isIntersecting: boolean; intersectionRatio: number };
type Obs = { cb: (e: IOEntry[]) => void; opts?: IntersectionObserverInit; targets: Element[]; disconnected: boolean };
let observers: Obs[] = [];
let reduce = false;
let frames: FrameRequestCallback[] = [];
let tops: number[] = [];

beforeEach(() => {
  observers = []; reduce = false; frames = []; tops = [];
  vi.stubGlobal("IntersectionObserver", class {
    o: Obs;
    constructor(cb: (e: IOEntry[]) => void, opts?: IntersectionObserverInit) { this.o = { cb, opts, targets: [], disconnected: false }; observers.push(this.o); }
    observe(t: Element) { this.o.targets.push(t); } unobserve() {} disconnect() { this.o.disconnected = true; }
  });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: reduce && q.includes("prefers-reduced-motion"), media: q, addEventListener() {}, removeEventListener() {},
  }));
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  // jsdom lays nothing out: every element counts as shown, and each step sits where `tops` says
  vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockReturnValue(document.body);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const steps = [...document.querySelectorAll(".sol-step")];
    const i = steps.indexOf(this);
    const top = i >= 0 ? (tops[i] ?? 5000) : 0;
    return { top, bottom: top + 500, left: 0, right: 600, width: 600, height: i >= 0 ? 500 : 760, x: 0, y: top, toJSON() {} } as DOMRect;
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const flush = () => act(() => { const f = frames; frames = []; f.forEach((cb) => cb(0)); });
const pinLoops = (c: HTMLElement) => [...c.querySelectorAll<HTMLVideoElement>(".sol-pin video")];

describe("the words", () => {
  test("the five steps, in order, with the board's captions", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    const steps = [...container.querySelectorAll(".sol-step")];
    expect(steps.map((s) => s.getAttribute("data-step"))).toEqual(["guess", "board", "ask", "explain", "teach"]);
    expect(steps.map((s) => s.querySelector(".cap6")?.textContent)).toEqual([
      "A guess before the class.", "The board draws itself.", "A question one step later.",
      "Grades the question, not them.", "Teach Orbit. They put him right.",
    ]);
    expect(steps.map((s) => s.querySelector(".sol-n")?.textContent)).toEqual(["01", "02", "03", "04", "05"]);
    expect(container.querySelector("h2")?.textContent).toBe("Solution");
    expect(container.querySelector(".sol-open .display")?.textContent).toBe(SOLUTION_OPEN);
  });

  test("a research chip on guess, ask, explain and teach, none on board; the small print once", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    for (const s of SOLUTION_STEPS) {
      const chip = container.querySelector(`.sol-step[data-step="${s.id}"] .chipr`);
      if (s.id === "board") { expect(chip).toBeNull(); continue; }
      const r = ORBIT_RESEARCH[s.id];
      expect(chip?.querySelector(".chip-line")?.textContent).toBe(r.line);
      expect(chip?.querySelector(".src a")?.textContent).toContain(r.source);
    }
    expect(container.textContent!.split(SOLUTION_SMALL_PRINT).length - 1).toBe(1);
  });

  test("the chips are the board's wording and claim nothing about completion, retention or engagement", () => {
    expect(ORBIT_RESEARCH.guess.line).toBe("Guessing first helps them remember: about 3× more than only reading the question.");
    expect(ORBIT_RESEARCH.guess.source).toBe("St. Hilaire, Chan & Ahn 2024 · meta-analysis, 97 effects");
    expect(ORBIT_RESEARCH.ask).toMatchObject({ line: "Quizzing with feedback beats re-reading.", source: "Rowland 2014 · meta-analysis" });
    expect(ORBIT_RESEARCH.explain).toMatchObject({ line: "Explained feedback works; right or wrong alone barely does.", source: "Van der Kleij, Feskens & Eggen 2015 · meta-analysis" });
    expect(ORBIT_RESEARCH.teach).toMatchObject({ line: "Inspired by explain-back research.", source: "Bisra et al. 2018 · meta-analysis" });
    for (const r of Object.values(ORBIT_RESEARCH)) expect(`${r.line} ${r.source}`).not.toMatch(/complet|retention|engag/i);
  });

  test("each chip's source links to its paper, in a new tab", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    const links = [...container.querySelectorAll<HTMLAnchorElement>(".chipr .src a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "https://doi.org/10.3758/s13423-023-02353-8", "https://doi.org/10.1037/a0037559",
      "https://doi.org/10.3102/0034654314564881", "https://doi.org/10.1007/s10648-018-9434-x",
    ]);
    for (const a of links) {
      expect(a.target).toBe("_blank");
      expect(a.rel).toBe("noopener noreferrer");
      expect(a.textContent).toContain("opens in a new tab");
    }
  });
});

describe("the loops", () => {
  test("the pinned phone holds the swell, then the five steps' loops, each muted, inline, looping, with its poster", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    const vids = pinLoops(container);
    expect(vids.map((v) => v.dataset.loop)).toEqual([...SOLUTION_CHAPTERS]);
    expect(SOLUTION_CHAPTERS[0]).toBe("swell");
    for (const v of vids) {
      const m = ORBIT_LOOPS[v.dataset.loop as keyof typeof ORBIT_LOOPS];
      expect(v.getAttribute("aria-label")).toBe(m.alt);
      expect(v.muted).toBe(true);
      expect(v.hasAttribute("playsinline")).toBe(true);
      expect(v.loop).toBe(true);
      expect(v.getAttribute("poster")).toBe(m.poster);   // the poster shows until the loop can play
      expect(v.getAttribute("preload")).toBe("none");
      const types = [...v.querySelectorAll("source")].map((s) => s.getAttribute("type"));
      expect(types).toEqual([av1Type(AV1_LEVEL.loops), "video/mp4"]);
    }
  });

  test("each step also has its own phone (the layout without a pin) with its loop and its still", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    for (const s of SOLUTION_STEPS) {
      const box = container.querySelector(`.sol-step[data-step="${s.id}"] .sol-phone`)!;
      expect(box.querySelector("video")?.dataset.loop).toBe(s.id);
      expect(box.querySelector("img.phone-stage-still")?.getAttribute("src")).toBe(ORBIT_SOLUTION_STILLS[s.id].src);
    }
  });

  test("every loop, poster and still exists on disk", () => {
    const pub = path.join(process.cwd(), "public");
    for (const id of SOLUTION_CHAPTERS) {
      const m = ORBIT_LOOPS[id];
      for (const f of [m.src, m.src.replace(/\.mp4$/, ".webm"), m.poster!]) expect(fs.existsSync(path.join(pub, f)), f).toBe(true);
    }
    for (const m of Object.values(ORBIT_SOLUTION_STILLS)) expect(fs.existsSync(path.join(pub, m.src)), m.src).toBe(true);
  });
});

describe("the pin", () => {
  test("the step that has reached the reading line is on the phone; before the first, the swell", async () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    const near = observers.find((o) => o.opts?.rootMargin === "100% 0px" && o.targets[0]?.classList.contains("sol"))!;
    tops = [900, 1500, 2100, 2700, 3300];
    act(() => near.cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    flush();
    expect(pinLoops(container).map((v) => v.dataset.on ?? "")).toEqual(["yes", "", "", "", "", ""]);
    tops = [-700, -100, 300, 900, 1500];   // ask's top is above the line (55% of 768)
    act(() => { window.dispatchEvent(new Event("scroll")); });
    flush();
    expect(pinLoops(container).map((v) => v.dataset.on ?? "")).toEqual(["", "", "", "yes", "", ""]);
    expect(container.querySelector(".sol-step[data-on=yes]")?.getAttribute("data-step")).toBe("ask");
  });

  test("while the pin is on screen the loop on show plays from its start; off screen it pauses", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    const seen = observers.find((o) => o.targets[0]?.classList.contains("sol-pin") && !o.opts?.rootMargin)!;
    const swell = pinLoops(container)[0];
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockClear();
    act(() => seen.cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    expect(play.mock.contexts).toContain(swell);
    expect(swell.preload).toBe("auto");
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    act(() => seen.cb([{ isIntersecting: false, intersectionRatio: 0 }]));
    expect(pause.mock.contexts).toContain(swell);
  });

  test("reduced motion: no pin runs and nothing plays", () => {
    reduce = true;
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    expect(observers.some((o) => o.targets[0]?.classList.contains("sol"))).toBe(false);
    for (const o of observers) act(() => o.cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    flush();
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    // the stacked phones show their stills (PhoneStage's still mode)
    expect(container.querySelectorAll(".sol-phone .phone-stage[data-mode=still]")).toHaveLength(5);
  });

  test("no WebGL2 for the pinned phone (as in jsdom): the steps stack, each phone on its still", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    expect(container.querySelector(".sol")?.classList.contains("is-stacked")).toBe(true);
    expect(container.querySelector(".sol-pin .phone-stage")?.getAttribute("data-mode")).toBe("still");
    expect(container.querySelectorAll(".sol-phone img.phone-stage-still")).toHaveLength(5);
  });

  test("unmount lets go of the listeners and pauses the loops", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { container, unmount } = render(<OrbitSolution kind="signature" title="Solution" />);
    const near = observers.find((o) => o.opts?.rootMargin === "100% 0px" && o.targets[0]?.classList.contains("sol"))!;
    act(() => near.cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    const vids = pinLoops(container);
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    unmount();
    expect(remove.mock.calls.map((c) => c[0])).toEqual(expect.arrayContaining(["scroll", "resize"]));
    expect(observers.filter((o) => !o.disconnected)).toHaveLength(0);
    for (const v of vids) expect(pause.mock.contexts).toContain(v);
  });
});

describe("the pinned phone's numbers", () => {
  test("chapterAt: the swell until the first step reaches the line, then the last step past it", () => {
    expect(chapterAt([500, 900], 400)).toBe(0);
    expect(chapterAt([400, 900], 400)).toBe(1);
    expect(chapterAt([-900, -300, 100], 400)).toBe(3);
  });

  test("pinProgress is clamped and moves with the scroll", () => {
    expect(pinProgress(600, 2000, 400)).toBe(0);
    expect(pinProgress(-600, 2000, 400)).toBeCloseTo(0.5, 6);
    expect(pinProgress(-9000, 2000, 400)).toBe(1);
    expect(pinProgress(0, 0, 400)).toBe(0);
  });

  test("the pin takes the phone over in the hero's rest pose and turns toward us as the class goes on", () => {
    expect(HANDOFF).toEqual({ yaw: ORBIT_STAGE.desktop.phone.yaw, pitch: ORBIT_STAGE.desktop.phone.pitch });
    const box = { width: 600, height: 760 };
    expect(pinPose(0, box)).toMatchObject({ yaw: HANDOFF.yaw, pitch: HANDOFF.pitch, roll: 0, x: 0, y: 0 });
    expect(pinPose(1, box)).toMatchObject({ yaw: PIN_END.yaw, pitch: PIN_END.pitch });
    let last = -Infinity;
    for (let p = 0; p <= 1; p += 0.05) { const y = pinPose(p, box).yaw; expect(y).toBeGreaterThanOrEqual(last); last = y; }
    expect(pinPose(-1, box).yaw).toBe(HANDOFF.yaw);
    expect(pinPose(2, box).yaw).toBe(PIN_END.yaw);
  });

  test("the phone fits its stage: 84% of its height, at most 78% of its width", () => {
    expect(phoneScale({ width: 600, height: 760 }) * 352).toBeCloseTo(760 * 0.84, 6);
    expect(phoneScale({ width: 200, height: 760 }) * 172).toBeCloseTo(200 * 0.78, 6);
    expect(stackPose({ width: 390, height: 560 })).toMatchObject({ yaw: ORBIT_STAGE.phone.phone.yaw, pitch: ORBIT_STAGE.phone.phone.pitch });
  });

  test("a swap's nudge: none at the change, small, gone when it settles", () => {
    expect(swapNudge(0)).toBe(0);
    expect(swapNudge(SWAP_SETTLE_S)).toBe(0);
    expect(swapNudge(-1)).toBe(0);
    let max = 0;
    for (let t = 0; t < SWAP_SETTLE_S; t += 0.01) max = Math.max(max, Math.abs(swapNudge(t)));
    expect(max).toBeGreaterThan(1);
    expect(max).toBeLessThanOrEqual(2.2);
    expect(Math.abs(swapNudge(SWAP_SETTLE_S - 0.01))).toBeLessThan(0.05);
  });
});
