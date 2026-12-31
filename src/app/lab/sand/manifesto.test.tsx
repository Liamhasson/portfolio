import { existsSync } from "node:fs";
import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { SAY } from "@/three/sand/story-timeline";
import { BIG, Manifesto, dimAt, frameIn, sides, wordIn, wordsOut, type ManifestoHandle } from "./manifesto";

const show = () => {
  const ref = createRef<ManifestoHandle>(); render(<Manifesto ref={ref} />); const p = screen.getByTestId("manifesto");
  return { m: ref.current!, p, el: p.parentElement!, lines: [...p.querySelectorAll<HTMLElement>("[data-line]")].sort((a, b) => Number(a.dataset.line) - Number(b.dataset.line)) };
};
const seen = (line: HTMLElement) => [...line.querySelectorAll("i")].map((w) => Number(w.style.opacity));
const plain = (p: HTMLElement) => { const c = p.cloneNode(true) as HTMLElement; c.querySelectorAll("[aria-hidden]").forEach((x) => x.remove()); return c.textContent!.replace(/\s+/g, " ").trim(); };

describe("the words in front of the ball (Liam, 2026-12-30)", () => {
  test("they read as one plain passage, the bands last", () => {
    expect(plain(show().p)).toBe("I work side by side with founders and their teams. If I can imagine it, I can build it, from research to launch. I also led two rock bands for eight years, so I know when people feel something, and when they don’t.");
  });
  test("three short large lines, each with one framed word", () => {
    const long = BIG.map((l) => [l.before, l.key.t, l.after].filter(Boolean).join(" ").length);
    expect(Math.max(...long)).toBeLessThanOrEqual(26); expect(BIG.map((l) => l.key.t)).toEqual(["imagine", "build", "launch."]);
    expect(show().p.querySelectorAll("[data-from]")).toHaveLength(3);
  });
  test("two tones: in the large lines only the framed words are bright", () => {
    const bright = [...show().p.querySelectorAll(".mf-hi, a")].map((x) => plain(x as HTMLElement));
    expect(bright).toEqual(["founders and their teams.", "imagine", "build", "launch.", "two rock bands"]);
  });
  test("every link is a page that is there, and says which", () => {
    const links = [...show().p.querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/orbit", "/eventread", "/nordic-logic", "/about"]);
    for (const a of links) { expect(existsSync(`src/app/(case-studies)${a.getAttribute("href")}/page.tsx`) || existsSync(`src/app${a.getAttribute("href")}/page.tsx`)).toBe(true); expect(a.getAttribute("aria-label")).toMatch(/: (.+, the case study|more about me)$/); }
  });
  test("line by line, the large ones first, then gone", () => {
    const { m, el, lines } = show(), step = (SAY.words[1] - SAY.words[0]) / lines.length;
    expect(lines).toHaveLength(5); m.update(0); expect(el.style.visibility).toBe("hidden");
    m.update(SAY.words[0] + step); expect(el.style.visibility).toBe("visible");
    expect(seen(lines[0]).every((o) => o > 0.999)).toBe(true); expect(seen(lines[1]).every((o) => o < 0.001)).toBe(true);
    m.update(SAY.words[1]); expect(lines.flatMap(seen).every((o) => o > 0.999)).toBe(true);
    m.update(SAY.leave[1]); expect(el.style.visibility).toBe("hidden");
  });
  test("a frame opens on its own word and stays there until all of it leaves", () => {
    const { m, lines } = show(), frames = lines.slice(0, 3).map((l) => l.querySelector<HTMLElement>("[data-from]")!);
    m.update(SAY.words[0] + 0.01); expect(frames.every((f) => f.style.opacity === "0")).toBe(true);
    for (const s of [SAY.words[1], (SAY.words[1] + SAY.leave[0]) / 2, SAY.leave[0]]) { m.update(s); for (const f of frames) { expect(f.style.opacity).toBe("1"); expect(f.style.inset).toMatch(/^0(\.00)?%( 0(\.00)?%)*$/); } }
    expect(frameIn(SAY.words[0], 0)).toBe(0); for (const from of ["corner", "middle", "below"] as const) { expect(sides(from, 1)).toEqual([0, 0, 0, 0]); expect(Math.max(...sides(from, 0))).toBeGreaterThan(0.4); }
  });
  test("one word after the other, and none leaves before the last is in", () => {
    for (const s of [1, 1.1, 1.4]) for (let j = 0; j < 5; j++) for (let i = 1; i < 8; i++) expect(wordIn(s, j, i, 8)).toBeLessThanOrEqual(wordIn(s, j, i - 1, 8));
    expect(wordsOut(SAY.words[1])).toBe(0);
  });
  test("the sand's light is down while they are read, and all back before the camera tilts", () => {
    expect(dimAt(0)).toBe(0); expect(dimAt(SAY.words[1])).toBe(1); expect(dimAt(SAY.leave[0])).toBe(1); expect(dimAt(SAY.back[1])).toBe(0);
  });
  test("with motion reduced, all of it at once", () => { const { m, lines } = show(); m.update(1, true); expect(lines.flatMap(seen).every((o) => o === 1)).toBe(true); });
});
