import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ORBIT_COMIC_MEDIA, ORBIT_POSES } from "@/content/case-studies/orbit-media";
import { CHARACTER_LINE, COMIC_LETTERING, LIVE_FRAME, LIVE_SRC, OrbitCharacter, liveScale, releaseScroll } from "./character";

vi.mock("next/font/google", () => ({ Caveat: () => ({ className: "caveat", variable: "or-hand", style: { fontFamily: "Caveat" } }) }));

type IOEntry = { isIntersecting: boolean };
type Obs = { cb: (e: IOEntry[]) => void; opts?: IntersectionObserverInit; targets: Element[]; disconnected: boolean };
let observers: Obs[] = [];

beforeEach(() => {
  observers = [];
  vi.stubGlobal("IntersectionObserver", class {
    o: Obs;
    constructor(cb: (e: IOEntry[]) => void, opts?: IntersectionObserverInit) { this.o = { cb, opts, targets: [], disconnected: false }; observers.push(this.o); }
    observe(t: Element) { this.o.targets.push(t); } unobserve() {} disconnect() { this.o.disconnected = true; }
  });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const pub = (src: string) => path.join(process.cwd(), "public", src);

describe("the comic", () => {
  test("three panels, in order, each its art with alt text and the board's lettering", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const panels = [...container.querySelectorAll(".comic .panel")];
    expect(panels).toHaveLength(3);
    expect(panels.map((p) => p.querySelector(".say")?.textContent)).toEqual([
      "A remake of a whiteboard.", "Then he got a mind of his own.", "So I gave him a class to teach.",
    ]);
    expect(COMIC_LETTERING).toEqual(panels.map((p) => p.querySelector(".say")?.textContent));
    panels.forEach((p, i) => {
      const img = p.querySelector("img")!;
      expect(img.getAttribute("src")).toBe(ORBIT_COMIC_MEDIA[i].src);
      expect(img.getAttribute("alt")).toBe(ORBIT_COMIC_MEDIA[i].alt);
      expect(img.getAttribute("alt")!.length).toBeGreaterThan(10);
      expect(fs.existsSync(pub(ORBIT_COMIC_MEDIA[i].src))).toBe(true);
    });
  });

  test("the title and the opening line", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect(container.querySelector("h2")?.textContent).toBe("Character");
    expect(container.querySelector(".chr-head .display")?.textContent).toBe(CHARACTER_LINE);
    expect(CHARACTER_LINE).toBe("An older sibling, not a mascot.");
  });
});

describe("the 12 moods", () => {
  test("one tile per mood, in the app's order, with his real render and its name", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const tiles = [...container.querySelectorAll(".moods .mood")];
    expect(tiles.map((t) => t.querySelector(".mood-name")?.textContent)).toEqual([
      "Calm", "Searching", "Thinking", "Combo", "Explain", "Proud", "Sleeping", "Wrong", "Again", "Stuck", "Still stuck", "Got it",
    ]);
    const poses = Object.values(ORBIT_POSES);
    tiles.forEach((t, i) => {
      const img = t.querySelector("img")!;
      expect(img.getAttribute("src")).toBe(poses[i].src);
      expect(img.getAttribute("alt")).toBe(poses[i].alt);
      expect(fs.existsSync(pub(poses[i].src))).toBe(true);
    });
  });
});

describe("live Orbit", () => {
  test("the frame is empty until the section comes near; then the app's character page, lazy, with a title", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect(container.querySelector("iframe")).toBeNull();
    const near = observers.find((o) => o.targets.some((t) => t.classList.contains("live-frame")))!;
    expect(near.opts?.rootMargin).toBe("100% 0px");
    act(() => near.cb([{ isIntersecting: false }]));
    expect(container.querySelector("iframe")).toBeNull();
    act(() => near.cb([{ isIntersecting: true }]));
    const frame = container.querySelector("iframe")!;
    expect(frame.getAttribute("src")).toBe("/case-studies/orbit/app/character.html");
    expect(LIVE_SRC).toBe("/case-studies/orbit/app/character.html");
    expect(frame.getAttribute("title")).toMatch(/Orbit/);
    expect(frame.getAttribute("loading")).toBe("lazy");
    expect(near.disconnected).toBe(true);   // once mounted it stays: scrolling back never reloads him
    expect(fs.existsSync(pub(LIVE_SRC))).toBe(true);
  });

  test("the caption and its label", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect(container.querySelector(".live .label")?.textContent).toBe("Live on the page");
    expect(container.querySelector(".live .cap6")?.textContent).toBe("Tap a mood. Watch him blend.");
  });

  test("the embed renders at 760 × 700 and is scaled to fit its frame, never cropped", () => {
    expect(LIVE_FRAME).toEqual({ width: 760, height: 700 });
    expect(liveScale(608)).toBeCloseTo(0.8);
    expect(liveScale(760)).toBe(1);
    expect(liveScale(0)).toBe(1);   // not laid out yet: no scale
  });

  test("a swipe over him can scroll the page: his root's scroll lock and his stage's touch cancel are lifted, taps stay his", () => {
    const stage = document.createElement("canvas"); stage.id = "c";
    const pill = document.createElement("button");
    document.body.append(stage, pill);
    document.documentElement.style.overscrollBehavior = "none";
    const onStage = vi.fn(), onPill = vi.fn(), onPointer = vi.fn();
    stage.addEventListener("touchstart", onStage); pill.addEventListener("touchstart", onPill); stage.addEventListener("pointerdown", onPointer);
    releaseScroll(window);
    expect(document.documentElement.style.overscrollBehavior).toBe("auto");
    expect(document.body.style.overscrollBehavior).toBe("auto");
    stage.dispatchEvent(new Event("touchstart", { bubbles: true }));
    pill.dispatchEvent(new Event("touchstart", { bubbles: true }));
    stage.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(onStage).not.toHaveBeenCalled();
    expect(onPill).toHaveBeenCalled();
    expect(onPointer).toHaveBeenCalled();
    stage.remove(); pill.remove();
  });

  test("unmounting lets go of the observer", () => {
    const { unmount } = render(<OrbitCharacter kind="supporting" title="Character" />);
    unmount();
    expect(observers.every((o) => o.disconnected)).toBe(true);
  });
});

test("the comic panels have no ring around them (Liam, round 3: no white stroke)", () => {
  const css = fs.readFileSync(path.join(process.cwd(), "src/components/case-study/orbit/orbit.css"), "utf8");
  expect(css).not.toMatch(/\.panel::after/);
  const panelRules = [...css.matchAll(/\.panel \{([^}]*)\}/g)].map((m) => m[1]).join(" ");
  expect(panelRules).not.toMatch(/border:|box-shadow|outline/);
});
