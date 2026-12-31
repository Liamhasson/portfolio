import { act, fireEvent, render } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { HERO_THINGS } from "@/lib/hero-drawing";
import { HeroOverlay } from "./hero-overlay";

beforeEach(() => { window.matchMedia = vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never; });
const show = () => { const { container } = render(<HeroOverlay exit={() => 0} scrolled={() => 0} />); return { container, links: [...container.querySelectorAll<HTMLAnchorElement>(".hw-row a")] }; };

describe("the hero's row of words: his product work alone (Liam, 2026-12-30: no films, music or 3D)", () => {
  test("one quiet row, each word a link to its project, and nothing else of the version before", () => {
    const { container, links } = show();
    expect(links.map((a) => a.textContent)).toEqual(["Apps", "Websites", "Brands"]);
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/orbit", "/cyvore", "/nordic-logic"]);
    expect(links[0]).toHaveAccessibleName("Apps: Orbit");
    expect(container.querySelector(".hd-label, .hw-pick, video")).toBeNull();
  });
  test("every thing has its project, what came of it and what it is, and opens where that is shown", () => {
    const { container } = show();
    const says = [...container.querySelectorAll(".hw-say")];
    HERO_THINGS.forEach((t, i) => {
      for (const words of [t.project, t.big, t.small]) expect(says[i].textContent).toContain(words);
      expect(says[i].querySelector("a")!.getAttribute("href")).toBe(t.href);
      expect(existsSync(`public/hero/icons/${t.icon}.webp`)).toBe(true);
    });
    expect(HERO_THINGS.slice(0, 3).map((t) => t.word)).toEqual([0, 1, 2]);   // (one of each word before the second ones)
    expect(readFileSync("src/components/case-study/cyvore/scan-my-sms.tsx", "utf8")).toContain('id="scan-my-sms"');
  });
  test("a finger's first touch shows a word's thing, it doesn't leave the page", () => {
    const { links } = show();
    let stopped = false; document.addEventListener("click", (e) => { stopped = e.defaultPrevented; e.preventDefault(); }, { once: true });
    act(() => { fireEvent.pointerDown(links[2], { pointerType: "touch" }); fireEvent.click(links[2]); });
    expect(stopped).toBe(true);
  });
});
