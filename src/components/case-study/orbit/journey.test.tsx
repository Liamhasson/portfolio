import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ORBIT_ANSWERS, ORBIT_BLOCKS, ORBIT_CLASS_FILM, ORBIT_CLASS_PICTURES, ORBIT_JOURNEY, ORBIT_PATH, ORBIT_GLIDE, ORBIT_HELP, ORBIT_ROWS, ORBIT_SIZES } from "@/content/case-studies/orbit-journey";
import { orbit, ORBIT_TRY_URL } from "@/content/case-studies/orbit";
import { AV1_LEVEL, av1Type } from "@/content/case-studies/orbit-media";
import { ChallengeList } from "@/components/case-study/challenge-list";
import { OrbitChallengeVisual } from "./challenge-visuals";
import { HOME, QUIET } from "./drift";
import { OrbitJourney } from "./journey";
import { OrbitNextSteps } from "./next-steps";
import { OrbitSystem } from "./system";
import { OrbitWhy, WHY_KNOWUNITY } from "./why";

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
/** Scrolls the page to `p` solutions through the section (no WebGL2 here, so the films change at once). */
const scrollTo = async (root: Element, p: number) => {
  const jr = root.querySelector(".jr")!;
  jr.getBoundingClientRect = () => ({ top: -p * 1000, bottom: (4 - p) * 1000 + window.innerHeight, height: 4000 + window.innerHeight }) as DOMRect;
  await act(async () => { window.dispatchEvent(new Event("scroll")); await new Promise((r) => setTimeout(r, 40)); });
};
const show = (el: Element) => act(() => { observers.filter((o) => o.els.includes(el)).forEach((o) => o.cb([{ isIntersecting: true, target: el, intersectionRatio: 1 }])); });

describe("the journey", () => {
  test("four solutions, each with its problem, its decision, why, and the research it rests on", () => {
    const { container } = render(<OrbitJourney kind="signature" title="Solution" />);
    const steps = [...container.querySelectorAll(".jr-step")];
    expect(steps.map((s) => s.getAttribute("data-step"))).toEqual(["guess", "ask", "practice", "teach"]);
    steps.forEach((s, i) => {
      expect(s.querySelector("h3")?.textContent).toBe(ORBIT_JOURNEY[i].decision);
      expect(s.querySelector(".jr-p")?.textContent).toContain(ORBIT_JOURNEY[i].problem);
      expect(s.querySelector(".jr-why")?.textContent).toContain(ORBIT_JOURNEY[i].why);
      const paper = s.querySelector<HTMLAnchorElement>(".src a")!;
      expect(paper.href).toMatch(/^https:\/\/doi\.org\//);
      expect(paper.textContent).toContain(ORBIT_JOURNEY[i].research.source);
    });
  });

  test("the pinned phone plays the step the page is at, and only that one", async () => {
    const { container } = render(<OrbitJourney kind="signature" title="Solution" />);
    expect(container.querySelectorAll(".jr-mid source")).toHaveLength(0);   // nothing loads far below the screen
    near();
    const pin = container.querySelector(".jr-mid")!, vids = [...pin.querySelectorAll("video")];
    expect(vids[0].querySelector("source")?.getAttribute("type")).toBe(av1Type(AV1_LEVEL.journey));
    show(pin);
    expect(played).toEqual([vids[0]]);
    await scrollTo(container, 2.5);
    expect(vids.map((v) => v.dataset.on)).toEqual(["no", "no", "yes", "no"]);
    expect([...container.querySelectorAll<HTMLElement>(".jr-step")].map((a) => a.dataset.at)).toEqual(["past", "past", "on", "next"]);
    show(pin);
    expect(played).not.toContain(vids[2]);                       // still rolling in: it waits at its first picture
    await waitFor(() => expect((pin as HTMLElement).dataset.moving).toBe("no"), { timeout: 3000 });
    await act(async () => { await new Promise((r) => setTimeout(r, 40)); });
    show(pin);
    expect(played[played.length - 1]).toBe(vids[2]);
    expect(played).not.toContain(vids[3]);
    const at = (sel: string) => [...pin.querySelectorAll<HTMLElement>(sel)].map((e) => e.style.transform);
    expect(at(".jr-scr")).toEqual(["-200", "-100", "0", "100"].map((y) => `translate3d(0,${y}.000%,0)`));
    expect(at(".jr-ink").map((t) => parseFloat(t.split(",")[1]))).toEqual([200, 100, 0, -100]);   // the clock doesn't move with them
    expect([...pin.querySelectorAll<HTMLElement>(".jr-scr")].map((e) => e.style.visibility)).toEqual(["hidden", "hidden", "", "hidden"]);
  });

  test("the line at the edge: one part for each solution, full behind us and filling where we are", async () => {
    const { container } = render(<OrbitJourney kind="signature" title="Solution" />);
    await scrollTo(container, 2.5);
    expect([...container.querySelectorAll<HTMLElement>(".jr-way i")].map((i) => i.style.transform)).toEqual(["scaleY(1)", "scaleY(1)", "scaleY(0.5)", "scaleY(0)"]);
    expect([...container.querySelectorAll(".jr-way button")].map((b) => b.getAttribute("aria-current"))).toEqual([null, null, "step", null]);
    expect([...container.querySelectorAll(".jr-way button")].map((b) => b.getAttribute("aria-label"))).toEqual(ORBIT_JOURNEY.map((s) => s.decision));
    for (const a of container.querySelectorAll<HTMLElement>(".jr-side")) expect(a.style.visibility).toBe("");   // the keyboard reaches all four
  });

  test("under reduced motion each step shows its picture and nothing plays or turns", async () => {
    reduce = true;
    const { container } = render(<OrbitJourney kind="signature" title="Solution" />);
    near();
    const pin = container.querySelector(".jr-mid")!;
    show(pin);
    await scrollTo(container, 1.5);
    expect(pin.querySelector("canvas")).toBeNull();
    expect(container.querySelector("[data-turned]")).toBeNull();
    expect(pin.querySelector("img.jr-still")?.getAttribute("src")).toBe(ORBIT_JOURNEY[1].still);
    expect(played.filter((v) => pin.contains(v))).toHaveLength(0);
  });

  test("Orbit's voice: one button, silent until it's pressed, together with its film, and it stops when the step leaves", async () => {
    const { container } = render(<OrbitJourney kind="signature" title="Solution" />);
    near();
    const buttons = [...container.querySelectorAll<HTMLButtonElement>(".hear-b")], audio = container.querySelector("audio")!;
    expect(buttons).toHaveLength(1);
    expect(audio.preload).toBe("none");
    expect(audio.autoplay).toBe(false);
    show(container.querySelector(".jr-mid")!);
    await scrollTo(container, 1.5);
    expect(played).not.toContain(audio);
    fireEvent.click(buttons[0]);
    const film = container.querySelectorAll<HTMLVideoElement>(".jr-mid video")[1];
    expect(played).toContain(audio);
    expect(played).toContain(film);
    expect(audio.currentTime).toBe(film.currentTime);
    expect(buttons[0].textContent).toBe("Stop");
    film.currentTime = 5;                       // the film ran on while the recording loaded
    fireEvent(audio, new Event("playing"));
    expect(film.currentTime).toBe(audio.currentTime);
    vi.mocked(HTMLMediaElement.prototype.pause).mockClear();
    await scrollTo(container, 2.5);
    expect(vi.mocked(HTMLMediaElement.prototype.pause).mock.contexts).toContain(audio);
    fireEvent(audio, new Event("pause"));
    expect(buttons[0].textContent).toBe("Hear Orbit");
  });

  test("every film, picture and cut is on disk", () => {
    for (const s of [...ORBIT_JOURNEY, ORBIT_CLASS_FILM, ORBIT_HELP, ORBIT_PATH]) for (const f of [s.media.src, s.media.src.replace(".mp4", ".webm"), s.media.poster!, s.still]) expect(fs.statSync(pub(f)).size, f).toBeGreaterThan(1000);
    for (const i of [...ORBIT_SIZES, ...ORBIT_ANSWERS, ...ORBIT_BLOCKS, ...ORBIT_CLASS_PICTURES, ...ORBIT_ROWS]) expect(fs.existsSync(pub(i.src)), i.src).toBe(true);
    for (const f of [ORBIT_GLIDE.src, ORBIT_GLIDE.src.replace(".mp4", ".webm"), ORBIT_GLIDE.poster]) expect(fs.existsSync(pub(f)), f).toBe(true);
    for (const v of ORBIT_JOURNEY) for (const f of [v.bars.patch, v.bars.ink, v.bars.join]) if (f) expect(fs.existsSync(pub(f)), f).toBe(true);
    for (const v of ORBIT_JOURNEY) if (v.voice) expect(fs.statSync(pub(v.voice.src)).size).toBeGreaterThan(1000);
    for (const f of [WHY_KNOWUNITY.media.src, WHY_KNOWUNITY.media.src.replace(".mp4", ".webm"), WHY_KNOWUNITY.media.poster]) expect(fs.existsSync(pub(f)), f).toBe(true);
    for (const d of [...QUIET, ...HOME]) expect(fs.existsSync(pub(`/case-studies/orbit/float/${d.id}.webp`)), d.id).toBe(true);
  });
});

describe("the sections round it", () => {
  test("Try Orbit opens the app's first screen, on the page and at the end", () => {
    expect(ORBIT_TRY_URL).toBe("https://orbit.liamhasson.com/?screen=welcome");
    expect(orbit.liveUrl).toBe(ORBIT_TRY_URL);
    expect(orbit.outcome.link?.href).toBe(ORBIT_TRY_URL);
  });

  test("no invented users, no percentages, no she or her", () => {
    const { container } = render(<>
      <OrbitWhy kind="problem" title="Problem" /><OrbitJourney kind="signature" title="Solution" />
      <OrbitSystem kind="supporting" title="Design system" /><OrbitNextSteps />
      <ChallengeList challenges={orbit.challenges} Extras={OrbitChallengeVisual} />
    </>);
    const text = `${container.textContent} ${JSON.stringify(orbit)}`;
    expect(text).not.toMatch(/\b(she|her|hers|herself)\b/i);
    expect(text).not.toMatch(/\d+%/);
    expect(text).toContain("No real users yet.");
    expect(text).not.toMatch(/figma/i);
  });

  test("every source opens in its own tab", () => {
    const { container } = render(<><OrbitWhy kind="problem" title="Problem" /><ChallengeList challenges={orbit.challenges} Extras={OrbitChallengeVisual} /></>);
    const links = [...container.querySelectorAll("a")];
    expect(links).toHaveLength(5);
    for (const a of links) { expect(a.getAttribute("href")).toMatch(/^https:/); expect(a.rel).toBe("noopener noreferrer"); }
  });

  test("Knowunity is shown fairly: only its class, nothing about its prices or its reviews", () => {
    const { container } = render(<OrbitWhy kind="problem" title="Problem" />);
    expect(container.querySelector(".known")?.textContent).not.toMatch(/paywall|free|pro\b|star|review/i);
    expect(container.querySelector(".known .rev")).toBeNull();
  });

  test("four challenges, each with its visual; the floating pieces are hidden from screen readers", () => {
    const { container } = render(<><ChallengeList challenges={orbit.challenges} Extras={OrbitChallengeVisual} /><OrbitNextSteps /></>);
    expect(container.querySelectorAll(".chs.story > .ch")).toHaveLength(4);
    for (const v of [".cv-class", ".cv-help", ".cv-path", ".cv-kept"]) expect(container.querySelector(v), v).toBeTruthy();
    expect(container.querySelector(".drift")?.getAttribute("aria-hidden")).toBe("true");
  });
});
