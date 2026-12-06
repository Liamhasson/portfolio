import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AV1_LEVEL, ORBIT_COMIC_MEDIA, ORBIT_POSES, av1Type } from "@/content/case-studies/orbit-media";
import { CHARACTER_LINE, COMIC_LETTERING, LIVE_SRC, OrbitCharacter, PLAY_LABEL } from "./character";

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
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  reduce = false;
});
let reduce = false;
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const pub = (src: string) => path.join(process.cwd(), "public", src);

describe("the comic", () => {
  test("three panels, in order, with the board's lettering: the board phone (it floats), then two loops of Orbit", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const panels = [...container.querySelectorAll(".comic .panel")];
    expect(panels).toHaveLength(3);
    expect(panels.map((p) => p.querySelector(".say")?.textContent)).toEqual([
      "A remake of a whiteboard.", "Then he got a mind of his own.", "So I gave him a class to teach.",
    ]);
    expect(COMIC_LETTERING).toEqual(panels.map((p) => p.querySelector(".say")?.textContent));
    expect(panels.map((p) => p.getAttribute("data-moving"))).toEqual(["float", "loop", "loop"]);
    const img = panels[0].querySelector("img")!;
    expect(img.getAttribute("src")).toBe(ORBIT_COMIC_MEDIA[0].src);
    expect(img.getAttribute("alt")).toBe(ORBIT_COMIC_MEDIA[0].alt);
    panels.slice(1).forEach((p, k) => {
      const m = ORBIT_COMIC_MEDIA[k + 1], v = p.querySelector("video")!;
      expect(v.muted).toBe(true);
      expect(v.loop).toBe(true);
      expect(v.hasAttribute("playsinline")).toBe(true);
      expect(v.getAttribute("poster")).toBeNull();          // fetched only once it comes near (deferPoster)
      expect(v.dataset.poster).toBe(m.poster);
      expect(v.getAttribute("aria-label")).toBe(m.alt);
      expect(v.dataset.src).toBe(m.src);
      expect(v.dataset.webm).toBe(m.src.replace(/\.mp4$/, ".webm"));
    });
    for (const m of ORBIT_COMIC_MEDIA) {
      expect(m.alt.length).toBeGreaterThan(10);
      for (const f of [m.src, m.poster, m.poster && m.src.replace(/\.mp4$/, ".webm")].filter(Boolean) as string[]) expect(fs.existsSync(pub(f)), f).toBe(true);
    }
  });

  test("the title and the opening line", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect(container.querySelector("h2")?.textContent).toBe("Character");
    expect(container.querySelector(".chr-head .display")?.textContent).toBe(CHARACTER_LINE);
    expect(CHARACTER_LINE).toBe("Orbit is their older sibling.");
  });
});

describe("the 12 moods", () => {
  test("twelve tiles, each a muted, looping, inline video with its poster and its name, in the app's order", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const tiles = [...container.querySelectorAll(".moods .mood")];
    expect(tiles.map((t) => t.querySelector(".mood-name")?.textContent)).toEqual([
      "Calm", "Searching", "Thinking", "Combo", "Explain", "Proud", "Sleeping", "Wrong", "Again", "Stuck", "Still stuck", "Got it",
    ]);
    const poses = Object.values(ORBIT_POSES);
    tiles.forEach((t, i) => {
      const v = t.querySelector("video")!, m = poses[i];
      expect(v.muted).toBe(true);
      expect(v.loop).toBe(true);
      expect(v.hasAttribute("playsinline")).toBe(true);
      expect(v.getAttribute("poster")).toBeNull();          // fetched only once it comes near (deferPoster)
      expect(v.dataset.poster).toBe(m.poster);
      expect(v.getAttribute("aria-label")).toBe(m.alt);
      expect(v.dataset.src).toBe(m.video);
      for (const f of [m.video, m.poster, m.video.replace(/\.mp4$/, ".webm"), m.src]) expect(fs.existsSync(pub(f)), f).toBe(true);
      expect(t.querySelector("img")).toBeNull();
    });
  });

  test("a tile's video plays only while the tile is on screen", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const tile = container.querySelector(".mood")!, v = tile.querySelector("video")!;
    const seen = observers.find((o) => o.targets[0] === tile)!;
    const play = vi.mocked(HTMLMediaElement.prototype.play), pause = vi.mocked(HTMLMediaElement.prototype.pause);
    act(() => seen.cb([{ isIntersecting: true }]));
    expect(play.mock.contexts).toContain(v);
    act(() => seen.cb([{ isIntersecting: false }]));
    expect(pause.mock.contexts).toContain(v);
  });

  test("reduced motion: every tile and panel on its poster, nothing loads or plays", () => {
    reduce = true;
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    for (const o of observers) act(() => o.cb([{ isIntersecting: true }]));
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    for (const v of container.querySelectorAll("video")) {
      expect(v.getAttribute("poster")).toBeTruthy();
      expect(v.querySelector("source")).toBeNull();
    }
    const css = fs.readFileSync(path.join(process.cwd(), "src/components/case-study/orbit/orbit.css"), "utf8");
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{ \[data-world="orbit"\] \.panel\[data-moving="float"\] img \{ animation: none; \} \}/);
  });

  test("the AV1 twins hold the codec their type declares", () => {
    const codecOf = (f: string) => {
      const b = fs.readFileSync(pub(f)); const c = b.indexOf(Buffer.from([0x63, 0xa2])) + 3;
      return b[c] === 0x81 ? b[c + 1] & 0x1f : -1;
    };
    for (const m of Object.values(ORBIT_POSES)) expect(codecOf(m.video.replace(/\.mp4$/, ".webm")), m.video).toBe(AV1_LEVEL.moods);
    for (const m of ORBIT_COMIC_MEDIA.filter((x) => x.poster)) expect(codecOf(m.src.replace(/\.mp4$/, ".webm")), m.src).toBe(AV1_LEVEL.comic);
    expect(av1Type(AV1_LEVEL.moods)).toContain(`av01.0.0${AV1_LEVEL.moods}M.08`);
  });
});

describe("play with Orbit", () => {
  test("no live frame on the page; one small link opens his character page in a new tab", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect(container.querySelector("iframe, .live, .live-frame")).toBeNull();
    const a = container.querySelector<HTMLAnchorElement>(".play a")!;
    expect(a.getAttribute("href")).toBe(LIVE_SRC);
    expect(LIVE_SRC).toBe("/case-studies/orbit/app/character.html");
    expect(fs.existsSync(pub(LIVE_SRC))).toBe(true);
    expect(a.target).toBe("_blank");
    expect(a.rel).toBe("noopener noreferrer");
    expect(a.textContent).toContain(PLAY_LABEL);
    expect(a.textContent).toContain("opens in a new tab");
    expect(PLAY_LABEL).toBe("Play with Orbit");
  });

  test("no she or her", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect(container.textContent).not.toMatch(/\b(she|her)\b/i);
  });
});

test("the comic panels have no ring around them (Liam, round 3: no white stroke)", () => {
  const css = fs.readFileSync(path.join(process.cwd(), "src/components/case-study/orbit/orbit.css"), "utf8");
  expect(css).not.toMatch(/\.panel::after/);
  const panelRules = [...css.matchAll(/\.panel \{([^}]*)\}/g)].map((m) => m[1]).join(" ");
  expect(panelRules).not.toMatch(/border:|box-shadow|outline/);
});
