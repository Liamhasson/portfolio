import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
import { ORBIT_HERO_STILL, ORBIT_POSES } from "@/content/case-studies/orbit-media";

const phone = vi.hoisted(() => ({ setPose: vi.fn(), setSize: vi.fn(), render: vi.fn(), dispose: vi.fn() }));
vi.mock("./phone3d", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./phone3d")>()),
  hasWebGL2: vi.fn(() => true),
  createPhone: vi.fn(() => ({ ...phone, prepare: () => Promise.resolve(), onContextLost() {} })),
}));
vi.mock("./orbit-engine", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./orbit-engine")>()),
  loadOrbitEngine: vi.fn(),
}));
vi.mock("./fonts", () => ({ orbitAppFontVariables: "orbit-app-fonts" }));

import { createPhone } from "./phone3d";
import { loadOrbitEngine, type OrbitEngine } from "./orbit-engine";
import { OrbitHeroVisual } from "./hero-visual";

/** A stand-in for the app's engine: records where he is put and which moves play. */
function fakeEngine() {
  const places: unknown[] = [], moves: string[] = [];
  const engine: OrbitEngine = {
    MOODS: ["calm"],
    DEFAULTS: { field: true, eyes: true },
    createOrbit: () => ({ mood: "calm", setMood() {}, setPlace: (p) => places.push(p), pose: { look: null }, on: () => () => {} }),
    createMoveRunner: ({ show, spotOf }) => {
      let where: "home" | "down" = "home";
      return {
        play: async (id) => { moves.push(id); if (id === "jumpIn") where = "down"; show(spotOf(where)); return true; },
        refit() {}, settle() { show(spotOf(where)); },
        get where() { return where; }, get moving() { return false; },
      };
    },
  };
  return { engine, places, moves };
}

let reduce = false;
let frames: FrameRequestCallback[] = [];
beforeEach(() => {
  reduce = false;
  frames = [];
  vi.clearAllMocks();
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(el: Element) { this.cb([{ isIntersecting: true, target: el } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
    disconnect() {}
    unobserve() {}
  });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => null);
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** Run the frames that are waiting (the stage's first draw, then the hero's clock). */
const runFrames = (now = 16) => act(() => { const due = frames; frames = []; due.forEach((cb) => cb(now)); });
const scene = (c: HTMLElement) => c.querySelector<HTMLElement>(".hero-scene")!;
const scrollPast = () => act(() => { Object.defineProperty(window, "scrollY", { value: 640, configurable: true }); fireEvent.scroll(window); });

describe("OrbitHeroVisual", () => {
  it("jumps to the end state when scrolled past", async () => {
    const { engine, moves } = fakeEngine();
    vi.mocked(loadOrbitEngine).mockResolvedValue(engine);
    const { container } = render(<OrbitHeroVisual />);
    await act(async () => {});
    runFrames();
    expect(createPhone).toHaveBeenCalledTimes(1);
    const s = scene(container);
    expect(s.dataset.orbit).toBe("inside");
    expect(s.dataset.screen).toBe("off");
    scrollPast();
    expect(s.dataset.orbit).toBe("outside");
    expect(s.dataset.screen).toBe("on");
    const cards = container.querySelectorAll<HTMLElement>(".hero-card");
    expect(cards.length).toBeGreaterThan(0);
    cards.forEach((c) => expect(c).not.toBeVisible());
    expect(moves).toContain("jumpIn");                  // he is put on his spot beside the phone, by his own runner
    expect(screen.queryByAltText(ORBIT_HERO_STILL.alt)).not.toBeVisible();
  });

  it("shows the cards while they fly (they are faint at the very start, not gone)", async () => {
    vi.mocked(loadOrbitEngine).mockResolvedValue(fakeEngine().engine);
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const { container } = render(<OrbitHeroVisual />);
    await act(async () => {});
    runFrames();                                         // the stage's first frame: the intro's 0 s
    const layer = container.querySelector<HTMLElement>(".hero-cards")!;
    expect(layer.hidden).toBe(false);
    now += 800;
    runFrames();
    const chip = container.querySelector<HTMLElement>('.hero-card[data-id="test-chip"]')!;
    expect(layer.hidden).toBe(false);
    expect(Number(chip.style.opacity)).toBeGreaterThan(0.5);
  });

  it("uses Orbit's still when the engine fails", async () => {
    vi.mocked(loadOrbitEngine).mockRejectedValue(new Error("offline"));
    const { container } = render(<OrbitHeroVisual />);
    await act(async () => {});
    runFrames();
    scrollPast();
    const calm = screen.getByAltText(ORBIT_POSES.calm.alt);
    expect(calm).toHaveAttribute("src", ORBIT_POSES.calm.src);
    expect(calm).toBeVisible();
    expect(container.querySelector(".hero-orbit")).toBeNull();
  });

  it("shows the composed still under reduced motion", async () => {
    reduce = true;
    const { container } = render(<OrbitHeroVisual />);
    await act(async () => {});
    const still = screen.getByAltText(ORBIT_HERO_STILL.alt);
    expect(still).toBeVisible();
    expect(still).not.toHaveAttribute("loading", "lazy");
    expect(createPhone).not.toHaveBeenCalled();
    expect(loadOrbitEngine).not.toHaveBeenCalled();
    expect(container.querySelector(".hero-card")).toBeNull();
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("brings the phone closer with Enter, and Escape returns it", async () => {
    vi.mocked(loadOrbitEngine).mockResolvedValue(fakeEngine().engine);
    render(<OrbitHeroVisual />);
    await act(async () => {});
    runFrames();
    const user = userEvent.setup();
    const hit = screen.getByRole("button", { name: /phone closer/i });
    expect(hit).toHaveAttribute("aria-pressed", "false");
    hit.focus();
    await user.keyboard("{Enter}");
    expect(hit).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("{Escape}");
    expect(hit).toHaveAttribute("aria-pressed", "false");
  });

  it("its cards carry the app's own words, from the recording and the snapshot", () => {
    vi.mocked(loadOrbitEngine).mockResolvedValue(fakeEngine().engine);
    const { container } = render(<OrbitHeroVisual />);
    const text = (id: string) => container.querySelector<HTMLElement>(`.hero-card[data-id="${id}"]`)!.textContent!.replace(/\s+/g, " ").trim();
    const app = path.resolve(__dirname, "../../../../public/case-studies/orbit/app/js");
    const src = (f: string) => fs.readFileSync(path.join(app, f), "utf8");
    expect(text("test-chip")).toBe(rects.find((r) => r.id === "test-chip")!.text);   // the date on the recorded screen
    expect(src("lessons/catalog.js")).toContain("'Life in the UK Test'");
    expect(text("answer-a")).toBe("Almost all of it");
    expect(src("lessons/uk-history.js")).toContain("{ id: 'most', label: 'Almost all of it', right: true");
    expect(container.querySelector('.hero-card[data-id="answer-a"]')).toHaveClass("is-right");
    expect(text("answer-b")).toBe("A small corner in the south");
    expect(src("lessons/uk-history.js")).toContain("label: 'A small corner in the south'");
    expect(text("tripped-card")).toBe("What tripped you up 2 questions Start");
    expect(src("flow.js")).toContain("el('span', { class: 'eyebrow' }, 'What tripped you up'), el('strong', {}, plural(open.length, 'question', 'questions'))),");
    expect(text("cut-line")).toBe("Three in a row!");
    expect(src("cutouts.js")).toContain("cut('Three in a row!'");
  });
});
