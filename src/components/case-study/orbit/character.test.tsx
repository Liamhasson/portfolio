import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AV1_LEVEL, ORBIT_POSES, av1Type } from "@/content/case-studies/orbit-media";
import { CHARACTER_LINE, DEBATE, DROPPED, FINAL, FINAL_CLIP, CYCLE_MS, LIVE_LABEL, LIVE_LINE, LIVE_SRC, OrbitCharacter, PERSONA_SKETCH, RESUME_MS, SKETCHES, cycleMoods, releaseScroll, sketchSrc } from "./character";

vi.mock("next/font/google", () => ({ Caveat: () => ({ className: "caveat", variable: "or-hand", style: { fontFamily: "Caveat" } }) }));

type IOEntry = { isIntersecting: boolean; intersectionRatio?: number };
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
  test("three rows, top to bottom: who he could have been, who he is, how he got his look", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const board = container.querySelector(".pboard")!;
    expect([...board.querySelectorAll(":scope > .pb-row")].map((r) => r.className)).toEqual(["pb-row pb-debate", "pb-row pb-persona", "pb-row pb-look"]);
    const persona = board.querySelector(".pb-persona")!;
    expect([...persona.querySelectorAll(":scope > .pb-st")].map((s) => s.querySelector(".label")?.textContent)).toEqual(["Traits", "What he says", "He never"]);
    expect(persona.querySelectorAll(":scope > svg.pb-arrow")).toHaveLength(2);
    expect(container.querySelector(".comic, .panel")).toBeNull();
  });

  test("round 5: the personalities on the table, his pick circled, four crossed out, each with its line or its reason", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const debate = container.querySelector(".pb-debate")!;
    expect(debate.querySelector(".label")?.textContent).toBe("Who is he?");
    const pick = debate.querySelector(".pb-card.pick")!;
    expect(pick.querySelector(".pb-t")?.textContent).toBe("The older one who's still fun");
    expect(pick.querySelector("svg.pb-loop")).not.toBeNull();
    const others = [...debate.querySelectorAll(".pb-card.other")];
    expect(others.map((o) => [o.querySelector(".pb-t s")?.textContent, o.querySelector("q, .pb-why")?.textContent])).toEqual([
      ["The younger, goofy one", "Hard to trust before a test."],
      ["A cheerleader", "Amazing!!"],
      ["A tooltip", "Tap one of the choices above."],
      ["A grader", "3 mistakes to practise."],
    ]);
    others.forEach((o) => expect(o.querySelector(".pb-tag")?.textContent).toBe(DROPPED));
    expect(DEBATE.dropped).toHaveLength(4);
  });

  test("round 6: his look as a sketchbook of the real looks he lost, today's Orbit big beside it, no circle round him", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    const look = container.querySelector(".pb-look")!;
    const sk = [...look.querySelectorAll(".lk-book .lk-sk")];
    expect(sk.map((l) => l.getAttribute("data-id"))).toEqual(["start", "mouth", "chevron", "spiral", "burst", "wave", "lids", "behind"]);
    sk.forEach((l, i) => {
      const img = l.querySelector("img")!, k = SKETCHES[i];
      expect(img.getAttribute("src")).toBe(sketchSrc(k.id));
      expect(img.getAttribute("alt")).toBe(k.alt);
      expect(img.getAttribute("alt")!.length).toBeGreaterThan(20);
      expect([img.getAttribute("width"), img.getAttribute("height")]).toEqual(k.size.map(String));
      expect(fs.existsSync(pub(sketchSrc(k.id))), k.id).toBe(true);
      // the picture's own size on disk is the size it says (no stretched sketch)
      // the chalk marks are drawn into the picture by hand, so the alt text names them
      if (k.mark === "loop") expect(k.alt).toMatch(/circled in chalk/);
      if (k.mark === "cross") expect(k.alt).toMatch(/crossed out/);
      expect(l.querySelector("svg")).toBeNull();
    });
    // every note is big enough to read, in the hand, and dated
    expect(sk.filter((l) => l.querySelector(".lk-note")).map((l) => l.querySelector(".lk-note .k")?.textContent)).toEqual(
      ["12 Nov", "12 Nov", "12 Nov", "12 Nov", "12 Nov", "27 Nov", "27 Nov"]);
    // the final: his loop on his own ground, named, and nothing drawn round him
    const fin = look.querySelector(".lk-final")!;
    // round 8: his own square cut, centred, every sphere inside; "Final" in his orange
    expect(fin.querySelector("video")?.getAttribute("src") ?? fin.querySelector("[data-src]")?.getAttribute("data-src") ?? fin.innerHTML).toContain(FINAL_CLIP.video);
    expect(fin.querySelector(".lk-final-tag")?.textContent).toBe("Final");
    expect(fin.querySelector(".pb-t")?.textContent).toBe(FINAL.name);
    expect(fin.querySelector("svg")).toBeNull();
    expect(look.querySelector(".pb-loop")).toBeNull();
  });

  test("the sheet's words: five traits, four moments with his pose and line, four nevers", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect([...container.querySelectorAll(".pb-traits li")].map((l) => l.textContent)).toEqual(["Confident", "Warm and honest", "Cheeky", "Patient", "On their side"]);
    const moments = [...container.querySelectorAll(".pb-moments li")];
    expect(moments.map((m) => [m.querySelector(".k")?.textContent, m.querySelector("q")?.textContent])).toEqual([
      ["Wrong answer", "I'd have picked that one too. It's a trap."],
      ["Stuck", "This one's tricky. Let's try it another way."],
      ["Low score", "Okay, those questions fought back. Round two?"],
      ["High score", "Fine, you don't need me anymore. I'll still come to the test."],
    ]);
    // round 9: only his words here; how he looks comes next, in His look
    moments.forEach((m) => expect(m.querySelector("img")).toBeNull());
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

/** The live page's mood pills, as character-page.js makes them: a click presses that one. */
function pills(doc: Document, moods = ["calm", "search", "think", "wrong"]) {
  if (!doc.documentElement) doc.appendChild(doc.createElement("html"));
  if (!doc.body) doc.documentElement.appendChild(doc.createElement("body"));
  const made = moods.map((m) => {
    const b = doc.createElement("button");
    b.className = "pill"; b.dataset.mood = m; b.setAttribute("aria-pressed", m === "calm" ? "true" : "false");
    b.addEventListener("click", () => made.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false")));
    doc.body.appendChild(b);
    return b;
  });
  return () => made.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.mood;
}

describe("Orbit, live (round 10: the 12 tiles are gone)", () => {
  afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ""; });

  test("no mood tiles; a frame that loads his character page only once the section comes near, with its caption", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect(container.querySelector(".moods, .mood, .play")).toBeNull();
    const frame = container.querySelector(".live .live-frame")!;
    expect(frame.querySelector("iframe")).toBeNull();
    const seen = observers.find((o) => o.targets[0] === frame)!;
    act(() => seen.cb([{ isIntersecting: true, intersectionRatio: 1 } as IOEntry]));
    const f = frame.querySelector("iframe")!;
    expect(f.getAttribute("src")).toBe(LIVE_SRC);
    expect(LIVE_SRC).toBe("/case-studies/orbit/app/character.html");
    expect(fs.existsSync(pub(LIVE_SRC))).toBe(true);
    expect(f.getAttribute("title")).toMatch(/Orbit, live/);
    expect(container.querySelector(".live figcaption .label")?.textContent).toBe(LIVE_LABEL);
    expect(container.querySelector(".live-line")?.textContent).toBe(LIVE_LINE);
    expect(LIVE_LINE).not.toMatch(/—|–|\(/);
  });

  test("left alone he goes through his moods in the page's order, one every CYCLE_MS, and round again", () => {
    vi.useFakeTimers();
    const on = pills(document);
    const c = cycleMoods(window);
    expect(on()).toBe("calm");
    for (const want of ["search", "think", "wrong", "calm"]) { vi.advanceTimersByTime(CYCLE_MS); expect(on()).toBe(want); }
    c.stop();
    vi.advanceTimersByTime(CYCLE_MS * 3);
    expect(on()).toBe("calm");
  });

  test("a visitor's touch hands him over until RESUME_MS after it; off screen he holds", () => {
    vi.useFakeTimers();
    const on = pills(document);
    const c = cycleMoods(window);
    window.dispatchEvent(new Event("pointerdown"));
    vi.advanceTimersByTime(RESUME_MS - 1);
    expect(on()).toBe("calm");
    vi.advanceTimersByTime(CYCLE_MS + 1);
    expect(on()).toBe("search");
    c.setOn(false);
    vi.advanceTimersByTime(CYCLE_MS * 3);
    expect(on()).toBe("search");
    c.setOn(true);
    vi.advanceTimersByTime(CYCLE_MS);
    expect(on()).toBe("think");
    c.stop();
  });

  test("a mood the visitor picked before he started counts as their pick: he waits RESUME_MS before moving on", () => {
    vi.useFakeTimers();
    const on = pills(document);
    (document.querySelector('.pill[data-mood="think"]') as HTMLButtonElement).click();
    const c = cycleMoods(window);
    vi.advanceTimersByTime(RESUME_MS - 1);
    expect(on()).toBe("think");
    vi.advanceTimersByTime(CYCLE_MS + 1);
    expect(on()).toBe("wrong");
    c.stop();
  });

  test("once loaded, the frame lets a swipe scroll the page; under reduced motion he never changes by himself", () => {
    for (const r of [false, true]) {
      vi.useFakeTimers();
      reduce = r;
      const { container, unmount } = render(<OrbitCharacter kind="supporting" title="Character" />);
      const frame = container.querySelector(".live-frame")!;
      act(() => observers.find((o) => o.targets[0] === frame)!.cb([{ isIntersecting: true, intersectionRatio: 1 } as IOEntry]));
      const f = frame.querySelector("iframe")!, doc = f.contentDocument!;
      const on = pills(doc);
      act(() => { f.dispatchEvent(new Event("load")); });
      expect(doc.documentElement.style.getPropertyValue("overscroll-behavior")).toBe("auto");
      act(() => { vi.advanceTimersByTime(CYCLE_MS); });
      expect(on(), `reduce ${r}`).toBe(r ? "calm" : "search");
      unmount(); vi.useRealTimers(); observers = [];
    }
    expect(typeof releaseScroll).toBe("function");
  });

  test("no she or her", () => {
    const { container } = render(<OrbitCharacter kind="supporting" title="Character" />);
    expect(container.textContent).not.toMatch(/\b(she|her)\b/i);
  });
});
