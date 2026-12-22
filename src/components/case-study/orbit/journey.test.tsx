import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ORBIT_ANSWERS, ORBIT_BLOCKS, ORBIT_JOURNEY, ORBIT_SIZES } from "@/content/case-studies/orbit-journey";
import { orbit, ORBIT_TRY_URL } from "@/content/case-studies/orbit";
import { AV1_LEVEL, av1Type } from "@/content/case-studies/orbit-media";
import { OrbitJourney } from "./journey";
import { OrbitMobile } from "./mobile";
import { OrbitNextSteps } from "./next-steps";
import { OrbitSystem } from "./system";
import { OrbitWhy } from "./why";

vi.mock("next/font/local", () => ({ default: () => ({ className: "caveat", variable: "or-hand", style: { fontFamily: "Caveat" } }) }));

type Entry = { isIntersecting: boolean; target?: Element; intersectionRatio?: number };
let reduce = false;
let observers: { cb: (e: Entry[]) => void; els: Element[]; margin?: string }[] = [];
const played: HTMLMediaElement[] = [];
beforeEach(() => {
  reduce = false; observers = []; played.length = 0;
  vi.stubGlobal("IntersectionObserver", class {
    me: { cb: (e: Entry[]) => void; els: Element[]; margin?: string };
    constructor(cb: (e: Entry[]) => void, o?: { rootMargin?: string }) { this.me = { cb, els: [], margin: o?.rootMargin }; observers.push(this.me); }
    observe(el: Element) { this.me.els.push(el); } unobserve() {} disconnect() { this.me.els = []; }
  });
  vi.stubGlobal("matchMedia", () => ({ matches: reduce, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockReturnValue(document.body);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLMediaElement) { played.push(this); return Promise.resolve(); });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const pub = (p: string) => path.join(process.cwd(), "public", p);
const near = () => act(() => { observers.filter((o) => o.margin === "120% 0px").forEach((o) => o.els.length && o.cb([{ isIntersecting: true }])); });
const show = (el: Element) => act(() => { observers.filter((o) => o.els.includes(el)).forEach((o) => o.cb([{ isIntersecting: true, target: el, intersectionRatio: 1 }])); });

describe("the journey", () => {
  test("five steps in the learner's order, each with its problem, its decision and why", () => {
    const { container } = render(<OrbitJourney kind="signature" title="Solution" />);
    const steps = [...container.querySelectorAll(".jr-step")];
    expect(steps.map((s) => s.getAttribute("data-step"))).toEqual(["start", "class", "wrong", "practice", "path"]);
    steps.forEach((s, i) => {
      expect(s.querySelector("h3")?.textContent).toBe(ORBIT_JOURNEY[i].decision);
      expect(s.querySelector(".jr-p")?.textContent).toContain(ORBIT_JOURNEY[i].problem);
      expect(s.querySelector(".jr-why")?.textContent).toContain(ORBIT_JOURNEY[i].why);
    });
  });

  test("the pinned phone plays the step at the middle of the screen, and only that one", () => {
    const { container } = render(<OrbitJourney kind="signature" title="Solution" />);
    expect(container.querySelectorAll(".jr-pin source")).toHaveLength(0);   // nothing loads far below the screen
    near();
    const pin = container.querySelector(".jr-pin")!, vids = [...pin.querySelectorAll("video")];
    expect(vids[0].querySelector("source")?.getAttribute("type")).toBe(av1Type(AV1_LEVEL.journey));
    show(pin);
    expect(played).toEqual([vids[0]]);
    show(container.querySelectorAll(".jr-step")[2]);
    expect(vids.map((v) => v.dataset.on)).toEqual(["no", "no", "yes", "no", "no"]);
    show(pin);
    expect(played[played.length - 1]).toBe(vids[2]);
    expect(played).not.toContain(vids[3]);
  });

  test("under reduced motion each step shows its picture and nothing plays", () => {
    reduce = true;
    const { container } = render(<OrbitJourney kind="signature" title="Solution" />);
    near();
    const pin = container.querySelector(".jr-pin")!;
    show(pin);
    show(container.querySelectorAll(".jr-step")[1]);
    expect(pin.querySelector("img.jr-still")?.getAttribute("src")).toBe(ORBIT_JOURNEY[1].still);
    expect(played.filter((v) => pin.contains(v))).toHaveLength(0);
  });

  test("every film, picture and cut is on disk", () => {
    for (const s of ORBIT_JOURNEY) for (const f of [s.media.src, s.media.src.replace(".mp4", ".webm"), s.media.poster!, s.still]) expect(fs.statSync(pub(f)).size, f).toBeGreaterThan(1000);
    for (const i of [...ORBIT_SIZES, ...ORBIT_ANSWERS, ...ORBIT_BLOCKS]) expect(fs.existsSync(pub(i.src)), i.src).toBe(true);
  });
});

describe("the sections round it", () => {
  test("Try Orbit opens the first question, on the page and at the end", () => {
    expect(ORBIT_TRY_URL).toMatch(/\?screen=guess$/);
    expect(orbit.outcome.link?.href).toBe(ORBIT_TRY_URL);
  });

  test("no invented users, no percentages, no she or her", () => {
    const { container } = render(<>
      <OrbitWhy kind="problem" title="Problem" /><OrbitJourney kind="signature" title="Solution" /><OrbitMobile kind="supporting" title="Mobile details" />
      <OrbitSystem kind="supporting" title="Design system" /><OrbitNextSteps />
    </>);
    const text = `${container.textContent} ${JSON.stringify(orbit)}`;
    expect(text).not.toMatch(/\b(she|her|hers|herself)\b/i);
    expect(text).not.toMatch(/\d+%/);
    expect(text).toContain("No real users yet.");
    expect(text).not.toMatch(/figma/i);
  });

  test("every source in Problem opens in its own tab", () => {
    const { container } = render(<OrbitWhy kind="problem" title="Problem" />);
    const links = [...container.querySelectorAll("a")];
    expect(links).toHaveLength(3);
    for (const a of links) { expect(a.getAttribute("href")).toMatch(/^https:/); expect(a.rel).toBe("noopener noreferrer"); }
  });
});
