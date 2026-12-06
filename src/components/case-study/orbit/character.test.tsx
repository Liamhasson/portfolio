import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AV1_LEVEL, ORBIT_POSES, av1Type } from "@/content/case-studies/orbit-media";
import { CHARACTER_LINE, LIVE_SRC, OrbitCharacter, PERSONA, PERSONA_SKETCH, PLAY_LABEL } from "./character";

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

describe("the persona board (round 4)", () => {
  test("four stations in order, joined by three arrows: the sibling, the traits, what he says, what he never does", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const board = container.querySelector(".pboard")!;
    expect([...board.querySelectorAll(":scope > .pb-st")].map((s) => s.querySelector(".label")?.textContent)).toEqual([
      "Which sibling is he?", "Traits", "What he says", "He never",
    ]);
    expect(board.querySelectorAll(":scope > svg.pb-arrow")).toHaveLength(3);
    expect(container.querySelector(".comic, .panel")).toBeNull();
  });

  test("the sheet's words: his pick circled, the other set aside, five traits, four moments with his pose and line, four nevers", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const pick = container.querySelector(".pb-card.pick")!;
    expect(pick.querySelector(".pb-t")?.textContent).toBe("The older one who's still fun");
    expect(pick.querySelector("svg.pb-loop")).not.toBeNull();
    expect(container.querySelector(".pb-card.other .pb-t")?.textContent).toBe("The younger, goofy one");
    expect([...container.querySelectorAll(".pb-traits li")].map((l) => l.textContent)).toEqual(["Confident", "Warm and honest", "Cheeky", "Patient", "On their side"]);
    const moments = [...container.querySelectorAll(".pb-moments li")];
    expect(moments.map((m) => [m.querySelector(".k")?.textContent, m.querySelector("q")?.textContent])).toEqual([
      ["Wrong answer", "I'd have picked that one too. It's a trap."],
      ["Stuck", "This one's tricky. Let's try it another way."],
      ["Low score", "Okay, those questions fought back. Round two?"],
      ["High score", "Fine, you don't need me anymore. I'll still come to the test."],
    ]);
    moments.forEach((m, i) => expect(m.querySelector("img")?.getAttribute("src")).toBe(ORBIT_POSES[PERSONA.moments[i].mood].src));
    expect([...container.querySelectorAll(".pb-never li")].map((l) => l.textContent)).toEqual([
      "Interrupts a question", "Cheers a wrong answer", "Guilts them about a streak", "Jokes about them",
    ]);
  });

  test("one of the app's own sketches sits on the board, decoration only; no mention of where the sheet began", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const img = container.querySelector("img.pb-sketch")!;
    expect(img.getAttribute("src")).toBe(PERSONA_SKETCH.src);
    expect(img.getAttribute("alt")).toBe("");
    expect(fs.existsSync(pub(PERSONA_SKETCH.src))).toBe(true);
    expect(container.textContent).not.toMatch(/Knowunity|Knowie|\bexam\b/i);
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

  test("reduced motion: every tile on its poster, nothing loads or plays", () => {
    reduce = true;
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    for (const o of observers) act(() => o.cb([{ isIntersecting: true }]));
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    for (const v of container.querySelectorAll("video")) {
      expect(v.getAttribute("poster")).toBeTruthy();
      expect(v.querySelector("source")).toBeNull();
    }
  });

  test("the AV1 twins hold the codec their type declares", () => {
    const codecOf = (f: string) => {
      const b = fs.readFileSync(pub(f)); const c = b.indexOf(Buffer.from([0x63, 0xa2])) + 3;
      return b[c] === 0x81 ? b[c + 1] & 0x1f : -1;
    };
    for (const m of Object.values(ORBIT_POSES)) expect(codecOf(m.video.replace(/\.mp4$/, ".webm")), m.video).toBe(AV1_LEVEL.moods);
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

test("each mood sits in the middle of its tile (Liam, round 4: they were too high)", () => {
  const css = fs.readFileSync(path.join(process.cwd(), "src/components/case-study/orbit/orbit.css"), "utf8");
  const rule = css.match(/\[data-world="orbit"\] \.mood video \{([^}]*)\}/)![1];
  expect(rule).toMatch(/top: 50%/);
  expect(rule).toMatch(/transform: translate\(-50%, -50%\)/);
});
