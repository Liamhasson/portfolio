import { readFileSync } from "node:fs";
import { layoutDrawing } from "@/lib/hero-drawing";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { BRIEF } from "./brief-geometry";
import { HeroOverlay } from "./hero-overlay";

let still = false;
window.history.replaceState(null, "", "?hero=tunnel");   // (the version before, kept to compare)
const phone = () => { window.innerWidth = 390; window.innerHeight = 844; };
beforeEach(() => {
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined); HTMLMediaElement.prototype.pause = vi.fn();
  still = false; window.innerWidth = 1440; window.innerHeight = 900;
  window.matchMedia = vi.fn((q: string) => ({ matches: still && q.includes("reduced-motion"), addEventListener() {}, removeEventListener() {} })) as never;
});
const word = () => document.querySelector("[data-skill]")!.getAttribute("data-skill");

describe("what the hero says it builds (Liam, 2026-12-29)", () => {
  test("all six are there for a screen reader, and the projects are links", () => {
    const { container } = render(<HeroOverlay exit={() => 0} scrolled={() => 0} />);
    expect(screen.getByText("Apps, websites, brands, films, music and 3D.")).toBeTruthy();
    expect([...container.querySelectorAll("nav a")].map((a) => a.getAttribute("href"))).toEqual(["/orbit", "/cyvore", "/nordic-logic", "/playground", "/playground", "/about"]);
  });
  test("focus on a label lights it and rolls the word to it", () => {
    const { container } = render(<HeroOverlay exit={() => 0} scrolled={() => 0} />);
    expect(word()).toBe("Apps");
    act(() => { fireEvent.focus(container.querySelectorAll("nav a")[2]); });
    expect(word()).toBe("Brands");
    expect(container.querySelector(".hd-label.is-lit")!.textContent).toContain("Nordic Logic");
  });
  test("the word under the line is only where the labels aren't: it would say it twice (Liam, 2026-12-29)", () => {
    const css = readFileSync("src/app/lab/sand/hero-drawing.css", "utf8");
    expect(css).toMatch(/@media \(min-width: 900px\) and \(min-aspect-ratio: 23\/20\) and \(min-height: 600px\) \{[^@]*\.hd-word > :not\(\.sr-only\) \{ display: none; \}/);
    const room = { nav: 92, copyTop: 400, copyBottom: 500, cueTop: 560 };
    for (const [w, h, mode] of [[900, 600, "labels"], [899, 600, "compact"], [900, 783, "compact"], [1440, 599, "compact"]] as const) expect(layoutDrawing(w, h, room).mode).toBe(mode);
  });
  test("a click anywhere on a skill or the way to it opens its project; elsewhere, nothing (Liam, 2026-12-29)", async () => {
    const { container } = render(<HeroOverlay exit={() => 0} scrolled={() => 0} />);
    const opened: string[] = [], links = [...container.querySelectorAll<HTMLAnchorElement>("nav a")];
    links.forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); opened.push(a.getAttribute("href")!); }));
    const l = layoutDrawing(1440, 900, { nav: 92, copyTop: 600, copyBottom: 750, cueTop: 836 }), { x, y, w, h } = l.spots[3].box, mid = [x + w / 2, y + h / 2];
    await new Promise((r) => setTimeout(r, 60));
    const press = async (...[x, y]: number[]) => { fireEvent.pointerMove(document.body, { clientX: x, clientY: y }); await new Promise((r) => setTimeout(r, 250)); fireEvent.pointerDown(document.body, { clientX: x, clientY: y }); fireEvent.click(document.body, { clientX: x, clientY: y, button: 0 }); };
    await press(...mid); expect(opened).toEqual(["/playground"]);
    await press(720 + (mid[0] - 720) * 0.45, 450 + (mid[1] - 450) * 0.45); expect(opened).toEqual(["/playground", "/playground"]);   // (on the way there)
    await press(720, 890); expect(opened).toHaveLength(2);
  });
  test("the frames are the loader's own: its colour, its hollow points; no letters or figures at random (Liam, 2026-12-29)", () => {
    const css = readFileSync("src/app/lab/sand/hero-drawing.css", "utf8"), code = readFileSync("src/app/lab/sand/hero-drawing.tsx", "utf8") + readFileSync("src/three/sand/drawing-lines.ts", "utf8");
    expect(css).toContain(`rgb(${BRIEF.rgb})`); expect(code).toContain("BRIEF.rgb"); expect(code).not.toMatch(/FIGURES|GLYPHS|Decode/);
  });
  test("motion reduced: nothing chosen for the visitor, the line lists all six", async () => {
    still = true; phone();
    render(<HeroOverlay exit={() => 0} scrolled={() => 0} />);
    await waitFor(() => expect(word()).toBe("all"));
    expect(screen.getByText("Apps, websites, brands, films, music and 3D")).toBeTruthy();
  });
  test("on a phone, a finger on the word opens what it says: it never changes under the finger", async () => {
    phone();
    const { container } = render(<HeroOverlay exit={() => 0} scrolled={() => 0} />);   // (jsdom lays nothing out: no room for labels)
    await waitFor(() => expect(container.querySelector("a.hd-go")).toHaveAttribute("href", "/orbit"));
    fireEvent.pointerDown(container.querySelector("a.hd-go")!, { clientX: 1000, clientY: 700 });
    await new Promise((r) => setTimeout(r, 300));
    expect(container.querySelector("a.hd-go")).toHaveAttribute("href", "/orbit");
  });
});
