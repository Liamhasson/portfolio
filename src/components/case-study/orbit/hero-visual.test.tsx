import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
import { ORBIT_HERO_STILL, ORBIT_POSES } from "@/content/case-studies/orbit-media";
import { HERO_TIMES } from "./hero-timeline";
import { HEAD, orbitGeometry, tripAt, type HeroBoxes } from "./hero-orbit";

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
let seenObservers: ((on: boolean, el: Element) => void)[] = [];
beforeEach(() => {
  reduce = false;
  frames = [];
  vi.clearAllMocks();
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
  seenObservers = [];
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) { if (!opts?.rootMargin) seenObservers.push((on, el) => this.cb([{ isIntersecting: on, target: el } as IntersectionObserverEntry], this as unknown as IntersectionObserver)); }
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

/** Lays the page out as the built hero at 1440 wide (or 390 wide: the phones' layout), the viewport `vh` tall: the boxes
    the hero measures (jsdom lays nothing out). Returns the boxes, for the geometry the hero should come to. */
function layOut(vh: number, layout: "desktop" | "phone" = "desktop") {
  const D = layout === "desktop"
    ? { vw: 1440, scene: { x: 0, y: 0, w: 1440, h: 1350 }, stage: { x: 640, y: 150, w: 712, h: 1200 }, box: { x: 300, y: 200, w: 900, h: 780 } }
    : { vw: 390, scene: { x: 0, y: 428.59, w: 390, h: 780 }, stage: { x: 0, y: 130, w: 390, h: 650 }, box: { x: 0, y: -90, w: 390, h: 420 } };
  const size = (el: Element) => {
    const c = (el as HTMLElement).classList;
    return c?.contains("hero-scene") ? D.scene : c?.contains("hero-stage") ? D.stage : c?.contains("hero-orbit-box") ? D.box : null;
  };
  const view = { h: vh };
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) { return this === document.documentElement ? D.vw : size(this)?.w ?? 0; });
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) { return size(this)?.h ?? 0; });
  vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) { return size(this)?.x ?? 0; });
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) { return size(this)?.y ?? 0; });
  const rect = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if ((this as HTMLElement).classList?.contains("hero-scene")) {
      const top = D.scene.y - window.scrollY;   // the viewport's: the page scrolls under it
      return { left: 0, top, x: 0, y: top, width: D.scene.w, height: D.scene.h, right: D.scene.w, bottom: top + D.scene.h, toJSON() {} } as DOMRect;
    }
    return rect.call(this);
  });
  Object.defineProperty(window, "innerHeight", { get: () => view.h, configurable: true });
  Object.defineProperty(window, "innerWidth", { value: D.vw, configurable: true });
  if (layout === "phone") {
    const real = window.getComputedStyle;
    vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
      const st = real.call(window, el, pseudo);
      if (!(el as HTMLElement).classList?.contains("hero-scene")) return st;
      return new Proxy(st, { get: (t, k) => k === "getPropertyValue" ? (n: string) => n === "--hero-layout" ? "phone" : t.getPropertyValue(n) : Reflect.get(t, k) });
    });
  }
  const boxes = (h: number): HeroBoxes => ({
    layout, u: D.scene.w / (layout === "phone" ? 390 : 1440), stage: D.stage, box: D.box,
    view: { x: 0, y: -D.scene.y, w: D.vw, h },
  });
  return { view, boxes, geo: (h: number) => orbitGeometry(boxes(h)), D };
}
/** his place for the engine, back in box px (centre and head radius) */
const spotOf = (p: unknown, short: number) => { const q = p as { x: number; y: number; scale: number }; return { x: q.x, y: q.y, r: q.scale * HEAD * short }; };

/** Run the frames that are waiting (the stage's first draw, then the hero's clock). */
const runFrames = (now = 16) => act(() => { const due = frames; frames = []; due.forEach((cb) => cb(now)); });
const scene = (c: HTMLElement) => c.querySelector<HTMLElement>(".hero-scene")!;
const scrollPast = () => act(() => { Object.defineProperty(window, "scrollY", { value: 640, configurable: true }); fireEvent.scroll(window); });
/** The hero leaves the view entirely and comes back: the one way the intro goes straight to its end. */
const leaveAndReturn = () => act(() => {
  const el = document.querySelector(".hero-scene")!;
  seenObservers.forEach((f) => f(false, el)); seenObservers.forEach((f) => f(true, el));
});

describe("OrbitHeroVisual", () => {
  it("goes to the end state once the hero has left the view", async () => {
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
    leaveAndReturn();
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

  it("keeps playing at its own pace while the page scrolls (no jump to the end)", async () => {
    const L = layOut(900);
    vi.mocked(loadOrbitEngine).mockResolvedValue(fakeEngine().engine);
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const { container } = render(<OrbitHeroVisual />);
    await act(async () => {});
    runFrames();
    const yaw = () => (phone.setPose.mock.calls.at(-1)![0] as { yaw: number }).yaw;
    scrollPast();
    now += 16; runFrames();
    expect(yaw()).toBeGreaterThan(140);                  // still its back: the turn hasn't been skipped
    expect(scene(container).dataset.orbit).toBe("behind");
    now = 1000 + (HERO_TIMES.turnAt + HERO_TIMES.turn / 2) * 1000; runFrames();
    expect(yaw()).toBeLessThan(140); expect(yaw()).toBeGreaterThan(L.geo(900).rest.yaw);   // turning on its own clock
  });

  it("starts with the phone's back to us, turns it to face us, and leaving the view puts it at rest", async () => {
    const L = layOut(900);
    vi.mocked(loadOrbitEngine).mockResolvedValue(fakeEngine().engine);
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    render(<OrbitHeroVisual />);
    await act(async () => {});
    runFrames();
    const yaw = () => (phone.setPose.mock.calls.at(-1)![0] as { yaw: number }).yaw;
    expect(yaw()).toBeGreaterThan(140);                  // its back, three-quarters round
    now = 1000 + (HERO_TIMES.turnAt + HERO_TIMES.turn / 2) * 1000; runFrames();
    expect(yaw()).toBeLessThan(140); expect(yaw()).toBeGreaterThan(L.geo(900).rest.yaw);   // coming round
    leaveAndReturn();
    expect(yaw()).toBeCloseTo(L.geo(900).rest.yaw, 6);   // skipped: at rest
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
    layOut(900);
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

  it("swaps him to the front at his trip's swap (where he is clear of the phone): behind just before, in front just after", async () => {
    const L = layOut(900);
    const { engine, moods } = fakeEngine();
    vi.mocked(loadOrbitEngine).mockResolvedValue(engine);
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const { container } = render(<OrbitHeroVisual />);
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    runFrames();
    const box = container.querySelector<HTMLElement>(".hero-orbit-box")!;
    const at = (s: number) => { now = 1000 + s * 1000; runFrames(); };
    at(HERO_TIMES.peekAt + 0.01);
    at(HERO_TIMES.tripAt - 0.1);
    const swap = L.geo(900).trip.swapAt;
    for (let s = HERO_TIMES.tripAt; s < swap - 0.02; s += 0.05) at(s);
    at(swap - 1 / 60);
    expect(box.style.zIndex).toBe("");
    expect(moods.at(-1)).toBe("combo");                  // not Proud while he is still behind
    at(swap + 1 / 60);
    expect(box.style.zIndex).toBe("3");
  });

  it("a trip with no frame while he peeked (hidden, then straight to his trip) takes the planned path, whose swap is clear", async () => {
    const L = layOut(900);
    const { engine, places } = fakeEngine();
    vi.mocked(loadOrbitEngine).mockResolvedValue(engine);
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const { container } = render(<OrbitHeroVisual />);
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    runFrames();
    const g = L.geo(900);
    now = 1000 + (HERO_TIMES.tripAt + 0.4) * 1000; runFrames();   // the first frame since 0 s: already on his trip
    expect(scene(container).dataset.orbit).toBe("orbiting");
    const short = Math.min(L.D.box.w, L.D.box.h), p = spotOf(places.at(-1), short);
    // on the planned trip from his peek (not on an arc from hidden, which never clears the phone)
    const want = tripAt(g.trip, HERO_TIMES.tripAt + 0.4);
    expect(p.x).toBeCloseTo(want.x, 6); expect(p.y).toBeCloseTo(want.y, 6);
  });

  it("finds his spot again when only the viewport's height changes, easing there (his spot stays in the first view)", async () => {
    const L = layOut(1200);
    const { engine, places } = fakeEngine();
    vi.mocked(loadOrbitEngine).mockResolvedValue(engine);
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    render(<OrbitHeroVisual />);
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    runFrames();
    leaveAndReturn();
    now += 16; runFrames();
    const short = Math.min(L.D.box.w, L.D.box.h), tall = L.geo(1200).end, low = L.geo(720).end;
    expect(spotOf(places.at(-1), short).y).toBeCloseTo(tall.y, 6);
    expect(Math.abs(low.y - tall.y)).toBeGreaterThan(20);   // the 720 view's spot is a different one
    // only the height: the scene keeps its size (no ResizeObserver call); the window's resize finds it
    L.view.h = 720;
    act(() => { window.dispatchEvent(new Event("resize")); });
    now += 100; runFrames();
    const mid = spotOf(places.at(-1), short);
    expect(mid.y).toBeLessThan(Math.max(tall.y, low.y)); expect(mid.y).toBeGreaterThan(Math.min(tall.y, low.y));   // easing, not a jump
    now += 600; runFrames(); now += 16; runFrames();
    expect(spotOf(places.at(-1), short).y).toBeCloseTo(low.y, 6);
  });

  it("on phones, the URL bar's small height changes don't move him; a real new height does", async () => {
    const L = layOut(844, "phone");
    const { engine, places } = fakeEngine();
    vi.mocked(loadOrbitEngine).mockResolvedValue(engine);
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    render(<OrbitHeroVisual />);
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    runFrames();
    leaveAndReturn();
    now += 16; runFrames();
    const n = places.length;
    L.view.h = 844 - 80;   // the URL bar
    act(() => { window.dispatchEvent(new Event("resize")); });
    now += 400; runFrames();
    expect(places.length).toBe(n);   // nothing measured again, he stays put
    L.view.h = 500;
    act(() => { window.dispatchEvent(new Event("resize")); });
    now += 100; runFrames();
    expect(places.length).toBeGreaterThan(n);
  });

  it("uses Orbit's still when the engine fails", async () => {
    vi.mocked(loadOrbitEngine).mockRejectedValue(new Error("offline"));
    const { container } = render(<OrbitHeroVisual />);
    await act(async () => {});
    runFrames();
    leaveAndReturn();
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
