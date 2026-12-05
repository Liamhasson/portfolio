import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
import { ORBIT_HERO_STILL, ORBIT_POSES } from "@/content/case-studies/orbit-media";
import { HERO_TIMES } from "./hero-timeline";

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

import { createPhone } from "./phone3d";
import { loadOrbitEngine, type OrbitEngine } from "./orbit-engine";
import { OrbitHeroVisual } from "./hero-visual";

/** A stand-in for the app's engine: records where he is put and which moves play. */
function fakeEngine() {
  const places: unknown[] = [], moves: string[] = [], moods: string[] = [];
  const engine: OrbitEngine = {
    MOODS: ["calm"],
    DEFAULTS: { field: true, eyes: true },
    createOrbit: () => ({ mood: "calm", setMood: (m) => moods.push(m), setPlace: (p) => places.push(p), pose: { look: null }, on: () => () => {} }),
    createMoveRunner: ({ show, spotOf }) => {
      let where: "home" | "down" = "home";
      return {
        get now() { return spotOf(where); },
        play: async (id) => {
          moves.push(id);
          if (id === "jumpIn") where = "down"; else if (id === "backOut") where = "home"; else if (id === "glide") where = where === "home" ? "down" : "home";
          show(spotOf(where));
          return true;
        },
        refit() {}, settle() { show(spotOf(where)); },
        get where() { return where; }, get moving() { return false; },
      };
    },
  };
  return { engine, places, moves, moods };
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
    const { engine, moves, places } = fakeEngine();
    vi.mocked(loadOrbitEngine).mockResolvedValue(engine);
    const { container } = render(<OrbitHeroVisual />);
    await act(async () => {});
    runFrames();
    expect(createPhone).toHaveBeenCalledTimes(1);
    const s = scene(container);
    expect(s.dataset.orbit).toBe("behind");
    expect(s.dataset.screen).toBe("off");
    const hidden = places.at(-1);
    scrollPast();
    expect(s.dataset.orbit).toBe("front");
    expect(container.querySelector<HTMLElement>(".hero-orbit-box")!.style.zIndex).toBe("3");   // in front of the phone
    expect(s.dataset.screen).toBe("on");
    const cards = container.querySelectorAll<HTMLElement>(".hero-card");
    expect(cards.length).toBeGreaterThan(0);
    cards.forEach((c) => expect(c).not.toBeVisible());
    expect(container.querySelector(".hero-covers")).not.toBeVisible();   // every piece has landed: the loop shows them
    expect(moves).toEqual([]);                          // he is simply put on his spot in front of the phone
    expect(places.at(-1)).not.toEqual(hidden);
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
    const first = container.querySelector<HTMLElement>(".hero-card")!;
    expect(layer.hidden).toBe(false);
    expect(Number(first.style.opacity)).toBeGreaterThan(0.5);
  });

  it("Orbit waits behind the phone, peeks out with his own glide, swings around it and comes to the front, his moods melting", async () => {
    const { engine, moves, places, moods } = fakeEngine();
    vi.mocked(loadOrbitEngine).mockResolvedValue(engine);
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const { container } = render(<OrbitHeroVisual />);
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });   // his start runs in a task of its own
    runFrames();
    const box = container.querySelector<HTMLElement>(".hero-orbit-box")!, stage = container.querySelector(".hero-stage")!;
    expect(box.compareDocumentPosition(stage) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();   // under the phone: its body covers him
    expect(box.style.zIndex).toBe("");
    const canvas = container.querySelector<HTMLCanvasElement>(".hero-orbit")!;
    expect(canvas).not.toBeNull();
    expect(canvas.style.clipPath).toBe("");             // never inside the glass, never clipped to it
    expect(moves).toEqual([]);
    const at = (s: number) => { now = 1000 + s * 1000; runFrames(); };
    at(HERO_TIMES.peekAt + 0.01);
    expect(moves).toEqual(["glide"]);
    expect(scene(container).dataset.orbit).toBe("peeking");
    expect(box.style.zIndex).toBe("");
    // his trip: the hero carries him (no more moves of his runner), a new place each frame
    at(HERO_TIMES.tripAt + 0.3);
    const n0 = places.length;
    at(HERO_TIMES.tripAt + 0.6);
    await act(async () => {});
    expect(moves).toEqual(["glide"]);
    expect(places.length).toBeGreaterThan(n0);
    expect(scene(container).dataset.orbit).toBe("orbiting");
    at(HERO_TIMES.tripEnd + 0.01);
    expect(scene(container).dataset.orbit).toBe("front");
    expect(box.style.zIndex).toBe("3");                  // in front of the phone, its glass and the cards
    at(HERO_TIMES.end + 0.5);
    expect(moods).toEqual(["search", "combo", "proud", "calm"]);   // set once each, in order: the engine blends them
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

  it("its cards are pictures of Today's own pieces, each the size of its rect, covered on the screen until they land", async () => {
    vi.mocked(loadOrbitEngine).mockResolvedValue(fakeEngine().engine);
    const { container } = render(<OrbitHeroVisual />);
    for (const id of ["title", "class-card", "test-chip", "path-card"]) {
      const r = rects.find((x) => x.id === id)!;
      const card = container.querySelector<HTMLElement>(`.hero-card[data-id="${id}"]`)!;
      expect(card.style.width).toBe(`${r.w}px`);
      const img = card.querySelector("img")!;
      expect(img.getAttribute("src")).toBe(`/case-studies/orbit/hero-pieces/${id}.webp`);
      expect(img).toHaveAttribute("alt", "");
      // the picture at its own box, 1:1 (not stretched into the rect)
      expect([img.style.left, img.style.top, img.style.width, img.style.height]).toEqual([`${r.img!.dx}px`, `${r.img!.dy}px`, `${r.img!.w}px`, `${r.img!.h}px`]);
      expect(fs.existsSync(path.resolve(__dirname, `../../../../public/case-studies/orbit/hero-pieces/${id}.webp`))).toBe(true);
    }
    // the covers: one canvas the loop's size on the app, over the loop, in the screen's box (they fade in with it)
    const covers = container.querySelector<HTMLCanvasElement>(".phone-app .hero-screen-box canvas.hero-covers")!;
    expect(covers).not.toBeNull();
    expect(covers.previousElementSibling?.tagName).toBe("VIDEO");
    expect([covers.width, covers.height]).toEqual([780, 1688]);
  });

  it("fills the glass around the app from the video's own edges (no frame inside the screen)", async () => {
    vi.mocked(loadOrbitEngine).mockResolvedValue(fakeEngine().engine);
    const { container } = render(<OrbitHeroVisual />);
    const fill = container.querySelector<HTMLCanvasElement>(".phone-glass canvas.hero-screen-fill")!;
    expect(fill).not.toBeNull();
    expect(fill.compareDocumentPosition(container.querySelector(".phone-app")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();   // under the app
    expect(container.querySelector(".phone-glass .phone-sheen")).not.toBeNull();
  });
});
