import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AV1_LEVEL, ORBIT_LOOPS, ORBIT_SOLUTION_STILL, av1Type } from "@/content/case-studies/orbit-media";
import { ORBIT_STAGE } from "./hero-orbit";
import { ORBIT_RESEARCH, OrbitSolution, SOLUTION_PROBLEM_OPEN, SOLUTION_GOAL, SOLUTION_OPEN, SOLUTION_SMALL_PRINT, SOLUTION_STEPS } from "./solution";
import { PROBLEM_STATS, PROBLEM_TEXT } from "./problem";
import {
  HANDOFF, SCROLL_END, SOLUTION_CHAPTERS, chapterAt, drift, phoneScale, pinProgress, scrollPose, springStep, stackPose,
} from "./solution-pin";

type IOEntry = { isIntersecting: boolean; intersectionRatio: number };
type Obs = { cb: (e: IOEntry[]) => void; opts?: IntersectionObserverInit; targets: Element[]; disconnected: boolean };
let observers: Obs[] = [];
let reduce = false;
let frames: FrameRequestCallback[] = [];
let tops: number[] = [];
let wide = true;
let mqListeners: (() => void)[] = [];

beforeEach(() => {
  observers = []; reduce = false; frames = []; tops = []; wide = true; mqListeners = [];
  vi.stubGlobal("IntersectionObserver", class {
    o: Obs;
    constructor(cb: (e: IOEntry[]) => void, opts?: IntersectionObserverInit) { this.o = { cb, opts, targets: [], disconnected: false }; observers.push(this.o); }
    observe(t: Element) { this.o.targets.push(t); } unobserve() {} disconnect() { this.o.disconnected = true; }
  });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (q: string) => ({
    get matches() { return reduce && q.includes("prefers-reduced-motion"); }, media: q,
    addEventListener(_: string, f: () => void) { mqListeners.push(f); }, removeEventListener(_: string, f: () => void) { mqListeners = mqListeners.filter((x) => x !== f); },
  }));
  // the 1100 px layout is the pin's sticky position (orbit.css); jsdom has no CSS, so the test says which layout it is
  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element, pseudo?: string | null) => {
    const cs = real(el, pseudo);
    if ((el as HTMLElement).classList?.contains("sol-pin")) return new Proxy(cs, { get: (t, k) => (k === "position" ? (wide ? "sticky" : "relative") : Reflect.get(t, k)) });
    return cs;
  });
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

let clock = 0;
/** Runs the frames asked for, `ms` later than the last. */
const flush = (ms = 16) => act(() => { clock += ms; const f = frames; frames = []; f.forEach((cb) => cb(clock)); });
const loopsOf = (c: HTMLElement) => [...c.querySelectorAll<HTMLVideoElement>(".sol-pin video.sol-loop")];
const onLoop = (c: HTMLElement) => loopsOf(c).find((v) => v.dataset.on === "yes")!;
const STEPS = ["guess", "ask", "explain", "teach"] as const;
const nearOf = () => observers.find((o) => o.opts?.rootMargin === "100% 0px" && o.targets[0]?.classList.contains("sol"))!;
const seenOf = () => observers.find((o) => o.targets[0]?.classList.contains("sol-pin") && !o.opts?.rootMargin)!;

describe("the words", () => {
  test("the four steps, in order, with the board's captions; the board step is gone", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    const steps = [...container.querySelectorAll(".sol-step")];
    expect(steps.map((s) => s.getAttribute("data-step"))).toEqual(["guess", "ask", "explain", "teach"]);
    expect(steps.map((s) => s.querySelector(".cap6")?.textContent)).toEqual([
      "A guess before the class.", "A question one step later.",
      "Wrong? Orbit explains why.", "Teach Orbit. They put him right.",
    ]);
    expect(steps.map((s) => s.querySelector(".sol-n")?.textContent)).toEqual(["01", "02", "03", "04"]);
    expect(container.textContent).not.toMatch(/draws itself/);
    expect(container.querySelector("h2")?.textContent).toBe("Solution");
    expect(container.querySelector(".sol-open .display")?.textContent).toBe(SOLUTION_OPEN);
  });

  test("round 6: the opener and each step say Problem: and the problem plainly, then the solution; nothing crossed out", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    expect(container.querySelector(".sol-open .sol-prob")?.textContent).toBe(`Problem: ${SOLUTION_PROBLEM_OPEN}`);
    expect(container.querySelector(".sol-open .sol-prob + .display")?.textContent).toBe(SOLUTION_OPEN);
    const steps = [...container.querySelectorAll(".sol-step")];
    expect(steps.map((s) => s.querySelector(".sol-prob")?.textContent)).toEqual(SOLUTION_STEPS.map((s) => `Problem: ${s.problem}`));
    // the problem comes before its solution
    for (const s of steps) expect(s.querySelector(".sol-prob")!.compareDocumentPosition(s.querySelector(".cap6")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelector("s")).toBeNull();
    // the goal is the problem statement's measure, and its numbers are the Problem's
    expect(PROBLEM_TEXT).toMatch(/pass on their first try/);
    expect(container.querySelector(".sol-goal")?.textContent).toBe(`Goal: ${SOLUTION_GOAL.line}`);
    for (const st of PROBLEM_STATS) expect(SOLUTION_GOAL.today).toContain(st.n);
    // short: each problem one plain sentence of at most seven words
    for (const f of [SOLUTION_PROBLEM_OPEN, ...SOLUTION_STEPS.map((s) => s.problem)]) expect(f.split(/\s+/).length).toBeLessThanOrEqual(7);
  });

  test("a research chip on each of the four steps; the small print once", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    for (const s of SOLUTION_STEPS) {
      const chip = container.querySelector(`.sol-step[data-step="${s.id}"] .chipr`);
      const r = ORBIT_RESEARCH[s.id];
      expect(chip?.querySelector(".chip-line")?.textContent).toBe(r.line);
      expect(chip?.querySelector(".src a")?.textContent).toContain(r.source);
    }
    expect(container.textContent!.split(SOLUTION_SMALL_PRINT).length - 1).toBe(1);
  });

  test("the chips are the board's wording and claim nothing about completion, retention or engagement", () => {
    expect(ORBIT_RESEARCH.guess.line).toBe("Guessing first helps them remember: about 3× more than only reading the question.");
    expect(ORBIT_RESEARCH.guess.source).toBe("St. Hilaire, Chan & Ahn 2024 · meta-analysis, 97 effects");
    expect(ORBIT_RESEARCH.ask).toMatchObject({ line: "Practice helps on new questions too.", source: "Pan & Rickard 2018 · meta-analysis, 192 effects" });
    expect(ORBIT_RESEARCH.explain).toMatchObject({ line: "Explained feedback works; right or wrong alone barely does.", source: "Van der Kleij, Feskens & Eggen 2015 · meta-analysis" });
    expect(ORBIT_RESEARCH.teach).toMatchObject({ line: "Inspired by explain-back research.", source: "Bisra et al. 2018 · meta-analysis" });
    for (const r of Object.values(ORBIT_RESEARCH)) expect(`${r.line} ${r.source}`).not.toMatch(/complet|retention|engag/i);
  });

  test("each chip's source links to its paper, in a new tab", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    const links = [...container.querySelectorAll<HTMLAnchorElement>(".chipr .src a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "https://doi.org/10.3758/s13423-023-02353-8", "https://doi.org/10.1037/bul0000151",
      "https://doi.org/10.3102/0034654314564881", "https://doi.org/10.1007/s10648-018-9434-x",
    ]);
    for (const a of links) {
      expect(a.target).toBe("_blank");
      expect(a.rel).toBe("noopener noreferrer");
      expect(a.textContent).toContain("opens in a new tab");
    }
  });
});

describe("each step's own loop (round 4)", () => {
  test("four loops on the one phone, one per step in order: muted, inline, looping, webm before mp4, each its poster", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    const vids = loopsOf(container);
    expect(vids.map((v) => v.dataset.step)).toEqual([...STEPS]);
    vids.forEach((v, i) => {
      const m = ORBIT_LOOPS[STEPS[i]];
      expect(v.muted).toBe(true);
      expect(v.hasAttribute("playsinline")).toBe(true);
      expect(v.loop).toBe(true);
      expect(v.getAttribute("poster")).toBe(m.poster);
      expect(v.getAttribute("aria-label")).toBe(m.alt);
      expect([...v.querySelectorAll("source")].map((x) => [x.getAttribute("src"), x.getAttribute("type")])).toEqual([
        [m.src.replace(/\.mp4$/, ".webm"), av1Type(AV1_LEVEL.loops)], [m.src, "video/mp4"],
      ]);
    });
    expect(container.querySelectorAll(".sol-step .phone-stage")).toHaveLength(0);
  });

  test("below 1100 px each step has its own loop in the flat mockup (hidden beside the pinned phone)", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    for (const id of STEPS) {
      const v = container.querySelector<HTMLVideoElement>(`.sol-step[data-step="${id}"] .sol-mob .pm .pm-screen video`);
      expect(v?.dataset.src).toBe(ORBIT_LOOPS[id].src);
    }
  });

  test("the loops, their posters and the phone's still exist on disk", () => {
    const pub = (p: string) => path.join(process.cwd(), "public", p);
    for (const id of STEPS) {
      const m = ORBIT_LOOPS[id];
      for (const f of [m.src, m.poster!, m.src.replace(/\.mp4$/, ".webm")]) expect(fs.existsSync(pub(f)), f).toBe(true);
    }
    expect(fs.existsSync(pub(ORBIT_SOLUTION_STILL.src))).toBe(true);
  });

  test("the phone shows the step at the reading line: the first before any, then each step's own loop from its start", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    act(() => nearOf().cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    act(() => seenOf().cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    tops = [900, 1500, 2100, 2700];
    flush();
    expect(onLoop(container).dataset.step).toBe("guess");
    const play = vi.mocked(HTMLMediaElement.prototype.play), pause = vi.mocked(HTMLMediaElement.prototype.pause);
    const set = vi.fn();
    const explain = loopsOf(container)[2];
    Object.defineProperty(explain, "currentTime", { configurable: true, get: () => 0, set });
    play.mockClear(); pause.mockClear();
    tops = [-1200, -600, 0, 600];   // explain's top is past the line (55% of 768)
    act(() => { window.dispatchEvent(new Event("scroll")); });
    flush();
    expect(onLoop(container)).toBe(explain);
    expect(loopsOf(container).filter((v) => v.dataset.on === "yes")).toHaveLength(1);
    expect(set).toHaveBeenCalledWith(0);
    expect(play.mock.contexts).toContain(explain);
    expect(pause.mock.contexts).toContain(loopsOf(container)[0]);
  });

  test("on screen the step's loop plays and the motion runs; off screen both stop", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    const v = loopsOf(container)[0];
    const play = vi.mocked(HTMLMediaElement.prototype.play), pause = vi.mocked(HTMLMediaElement.prototype.pause);
    act(() => nearOf().cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    act(() => seenOf().cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    expect(play.mock.contexts).toContain(v);
    expect(v.preload).toBe("auto");
    flush();
    expect(frames.length).toBe(1);          // the float keeps asking for frames
    pause.mockClear();
    act(() => seenOf().cb([{ isIntersecting: false, intersectionRatio: 0 }]));
    act(() => nearOf().cb([{ isIntersecting: false, intersectionRatio: 0 }]));
    expect(pause.mock.contexts).toContain(v);
    flush();
    expect(frames.length).toBe(0);
  });

  test("reduced motion, even switched on while here: no float, no loop of frames, the loop paused", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    const v = loopsOf(container)[0];
    act(() => nearOf().cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    act(() => seenOf().cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    flush();
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    reduce = true;
    act(() => mqListeners.forEach((f) => f()));
    expect(pause.mock.contexts).toContain(v);
    flush(); flush();
    expect(frames.length).toBe(0);
  });

  test("reduced motion from the start: nothing plays", () => {
    reduce = true;
    render(<OrbitSolution kind="signature" title="Solution" />);
    for (const o of observers) act(() => o.cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    flush();
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });

  test("no WebGL2 (as in jsdom): the phone shows its still", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    expect(container.querySelector(".sol-pin .phone-stage")?.getAttribute("data-mode")).toBe("still");
    expect(container.querySelector(".sol-pin img.phone-stage-still")?.getAttribute("src")).toBe(ORBIT_SOLUTION_STILL.src);
  });

  test("beside the steps, the step under the reading line lights its caption; above them (below 1100 px) none is tied", () => {
    const { container } = render(<OrbitSolution kind="signature" title="Solution" />);
    act(() => nearOf().cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    tops = [-100, 300, 900, 1500];   // ask's top is above the line (55% of 768)
    flush();
    expect(container.querySelector(".sol-step[data-on=yes]")?.getAttribute("data-step")).toBe("ask");
    wide = false;
    act(() => { window.dispatchEvent(new Event("resize")); });
    flush();
    expect(container.querySelector(".sol-step[data-on=yes]")).toBeNull();
  });

  test("unmount lets go of the listeners and pauses the loops", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { container, unmount } = render(<OrbitSolution kind="signature" title="Solution" />);
    act(() => nearOf().cb([{ isIntersecting: true, intersectionRatio: 1 }]));
    const v = loopsOf(container)[0];
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    unmount();
    expect(remove.mock.calls.map((c) => c[0])).toEqual(expect.arrayContaining(["scroll", "resize"]));
    expect(observers.filter((o) => !o.disconnected)).toHaveLength(0);
    expect(mqListeners).toHaveLength(0);
    expect(pause.mock.contexts).toContain(v);
  });
});

describe("the phone's numbers", () => {
  const box = { width: 600, height: 760 };
  test("four chapters, the steps; chapterAt lights the last step past the line, none before the first", () => {
    expect([...SOLUTION_CHAPTERS]).toEqual(["guess", "ask", "explain", "teach"]);
    expect(chapterAt([900, 1500, 2100, 2700], 420)).toBe(0);
    expect(chapterAt([-100, 300, 900, 1500], 420)).toBe(2);
    expect(chapterAt([-2000, -1500, -900, -300], 420)).toBe(4);
  });

  test("pinProgress is clamped and moves with the scroll", () => {
    expect(pinProgress(500, 1000, 400)).toBe(0);
    expect(pinProgress(-100, 1000, 400)).toBeCloseTo(0.5);
    expect(pinProgress(-2000, 1000, 400)).toBe(1);
    expect(pinProgress(0, 0, 400)).toBe(0);
  });

  test("scrollPose: the hero's pose at 0; yaw 8 and 1.15x at 1; |yaw| within 35 and no step over 1 degree per 0.01 of p", () => {
    expect(HANDOFF).toEqual({ yaw: ORBIT_STAGE.desktop.phone.yaw, pitch: ORBIT_STAGE.desktop.phone.pitch });
    const a = scrollPose(0, box), b = scrollPose(1, box);
    expect([a.yaw, a.pitch, a.scale]).toEqual([HANDOFF.yaw, HANDOFF.pitch, phoneScale(box)]);
    expect(b.yaw).toBeCloseTo(SCROLL_END.yaw);
    expect(b.pitch).toBeCloseTo(3);
    expect(b.scale / phoneScale(box)).toBeCloseTo(1.15);
    let prev = a.yaw;
    for (let i = 1; i <= 100; i++) {
      const y = scrollPose(i / 100, box).yaw;
      expect(Math.abs(y)).toBeLessThanOrEqual(35);
      expect(Math.abs(y - prev)).toBeLessThanOrEqual(1);
      prev = y;
    }
    expect(scrollPose(-1, box)).toEqual(a);
    expect(scrollPose(2, box)).toEqual(b);
  });

  test("springStep: reaches 98% of a jump in 0.6 +/- 0.1 s at 60 fps and never passes the target", () => {
    let x = 0, v = 0, t = 0, at98 = -1;
    while (t < 2) {
      [x, v] = springStep(x, v, 10, 1 / 60);
      t += 1 / 60;
      expect(x).toBeLessThanOrEqual(10 + 1e-9);
      if (at98 < 0 && x >= 9.8) at98 = t;
    }
    expect(at98).toBeGreaterThan(0.5);
    expect(at98).toBeLessThan(0.7);
  });

  test("springStep: a 2 s frame gap moves no further than a 1/20 s step", () => {
    expect(springStep(0, 0, 10, 2)).toEqual(springStep(0, 0, 10, 1 / 20));
    expect(springStep(0, 0, 10, -1)).toEqual([0, 0]);
  });

  test("drift stays within 6 px, 1.5 and 0.8 degrees and doesn't repeat inside 30 s", () => {
    const S: { t: number; d: ReturnType<typeof drift> }[] = [];
    for (let i = 0; i <= 900; i++) { const t = i / 30; S.push({ t, d: drift(t) }); }
    for (const { d } of S) {
      expect(Math.abs(d.y)).toBeLessThanOrEqual(6);
      expect(Math.abs(d.yaw)).toBeLessThanOrEqual(1.5);
      expect(Math.abs(d.roll)).toBeLessThanOrEqual(0.8);
    }
    // a 2 s stretch of the float, started anywhere in the first 30 s, never plays again within 30 s: at some moment of
    // the two stretches, one of the three moves is off by at least 10% of its range
    const off = (p: ReturnType<typeof drift>, q: ReturnType<typeof drift>) =>
      Math.max(Math.abs(p.y - q.y) / 12, Math.abs(p.yaw - q.yaw) / 3, Math.abs(p.roll - q.roll) / 1.6);
    for (let start = 0; start < 30; start += 0.5) for (let lag = 1; lag <= 30; lag += 1 / 30) {
      let worst = 0;
      for (let k = 0; k <= 60; k += 3) worst = Math.max(worst, off(drift(start + k / 30), drift(start + lag + k / 30)));
      expect(worst, `${start} s and ${start + lag} s`).toBeGreaterThan(0.1);
    }
  });

  test("the phone fits its stage: 84% of its height, at most 78% of its width; the phone layout's lean below 1100 px", () => {
    expect(phoneScale({ width: 2000, height: 760 })).toBeCloseTo((760 * 0.84) / 352);
    expect(phoneScale({ width: 300, height: 2000 })).toBeCloseTo((300 * 0.78) / 172);
    const P = ORBIT_STAGE.phone.phone;
    expect(stackPose(box)).toMatchObject({ yaw: P.yaw, pitch: P.pitch, roll: 0, scale: phoneScale(box) });
  });
});
