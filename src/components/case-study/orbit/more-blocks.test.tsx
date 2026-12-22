import fs from "node:fs";
import path from "node:path";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ORBIT_PERSONAL } from "@/content/case-studies/orbit-media";
import { OrbitBuilt, BUILT_LABELS, BUILT_LINE, BUILT_REPO, BUILT_STORY, BUILT_STUDIO_SHOT } from "./built";
import { BUILD_DAYS, BUILD_MOMENTS, STUDIO_DAYS } from "./build-strip";
import { OrbitPersonal, PERSONAL_LINE, PERSONAL_STEPS } from "./personal";

import { OrbitOutcomeVisual, ORBIT_CLASSES } from "./outcome-visual";

vi.mock("next/font/local", () => ({ default: () => ({ className: "caveat", variable: "or-hand", style: { fontFamily: "Caveat" } }) }));

/* Round 3's last blocks (round 4: Personalization in place of Business): How it was built, each challenge's screen and Impact's three classes. Every one shows
   the app moving (a LazyVideo: it loads near the screen, plays while on it, and stays on its poster under reduced motion). */

let reduce = false;
let seen: ((e: { isIntersecting: boolean }[]) => void)[] = [];
beforeEach(() => {
  reduce = false;
  seen = [];
  vi.stubGlobal("IntersectionObserver", class {
    cb: (e: { isIntersecting: boolean }[]) => void;
    constructor(cb: (e: { isIntersecting: boolean }[]) => void) { this.cb = cb; seen.push(cb); }
    observe() {} unobserve() {} disconnect() {}
  });
  vi.stubGlobal("matchMedia", () => ({ matches: reduce, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const videos = (el: Element) => [...el.querySelectorAll("video")];
const allOn = () => act(() => seen.forEach((cb) => cb([{ isIntersecting: true }])));

describe("Personalization", () => {
  test("its line, then four moments in order, each numbered with its title and words", () => {
    const { container } = render(<OrbitPersonal kind="supporting" title="Personalization" />);
    expect(screen.getByRole("heading", { level: 2, name: "Personalization" })).toBeTruthy();
    expect(screen.getByText(PERSONAL_LINE)).toBeTruthy();
    const steps = [...container.querySelectorAll(".pz-step")];
    expect(steps).toHaveLength(4);
    expect(steps.map((s) => s.querySelector(".pz-n")?.textContent)).toEqual(["01", "02", "03", "04"]);
    expect(steps.map((s) => s.querySelector("h3")?.textContent)).toEqual(PERSONAL_STEPS.map((p) => p.title));
    expect(steps.map((s) => s.querySelector(".pz-p")?.textContent)).toEqual(PERSONAL_STEPS.map((p) => p.text));
  });
  test("each moment plays from the app, whole, in the page's phone mockup", () => {
    const { container } = render(<OrbitPersonal kind="supporting" title="Personalization" />);
    const vs = videos(container);
    expect(vs.map((v) => v.dataset.src)).toEqual(PERSONAL_STEPS.map((p) => ORBIT_PERSONAL[p.id].src));
    for (const v of vs) expect(v.closest(".pm")).toBeTruthy();
    allOn();
    for (const v of vs) expect(v.querySelectorAll("source")).toHaveLength(2);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });
  test("nothing unbuilt, no prices and no other apps", () => {
    const { container } = render(<OrbitPersonal kind="supporting" title="Personalization" />);
    expect(container.textContent).not.toMatch(/not built|coming soon|[$£€]|Duolingo|Knowunity/i);
  });
});

describe("How it was built", () => {
  test("the line, the story of building it in code, and the repo's counts", () => {
    const { container } = render(<OrbitBuilt kind="supporting" title="How it was built" />);
    expect(screen.getByRole("heading", { level: 2, name: "How it was built" })).toBeTruthy();
    expect(screen.getByText(BUILT_LINE)).toBeTruthy();
    expect(screen.getByText(BUILT_STORY)).toBeTruthy();
    expect(container.textContent).not.toContain("overran");            // the studio's stall is Challenge 01's, told once
    // his voice (mytone.md), and his words of 8 Dec 2026: ready to hand over, so never "no handoff"
    for (const t of [BUILT_LINE, BUILT_STORY]) expect(t).not.toMatch(/—|–|\(|actually|AI-native|leverag|seamless|built for|no handoff/i);
    expect(BUILT_STORY).toMatch(/ready to hand over to developers/);
    expect(BUILT_STORY).toMatch(/Claude writing it while I directed/);
    expect(BUILT_STORY.split(/(?<=\.) /)).toHaveLength(2);   // shorter than a paragraph (Liam, 8 Dec 2026)
    expect(container.querySelector(".repo")?.textContent).toContain(`${BUILT_REPO.commits} commits`);
    expect(container.querySelector(".repo")?.textContent).toContain(`${BUILT_REPO.testFiles} test files`);
  });
  test("the studio's team at work, alone, labelled, a narrow twin for a phone; the lab moved to Character, live (round 6)", () => {
    const { container } = render(<OrbitBuilt kind="supporting" title="How it was built" />);
    const [wide, phone] = [...container.querySelectorAll(".bt-shot img")] as HTMLImageElement[];
    expect(wide.getAttribute("src")).toBe(BUILT_STUDIO_SHOT.src);
    expect(wide.classList.contains("only-d")).toBe(true);
    expect(phone.getAttribute("src")).toBe(BUILT_STUDIO_SHOT.phone.src);
    expect(phone.classList.contains("only-m")).toBe(true);
    for (const img of [wide, phone]) {
      expect(img.getAttribute("alt")).toBe(BUILT_STUDIO_SHOT.alt);
      expect(img.getAttribute("loading")).toBe("lazy");
      expect(fs.existsSync(path.join(process.cwd(), "public", img.getAttribute("src")!))).toBe(true);
    }
    expect(BUILT_STUDIO_SHOT.alt).toMatch(/Researcher/);
    expect(container.querySelectorAll(".bt-shot")).toHaveLength(1);
    expect(videos(container)).toHaveLength(0);
    expect([...container.querySelectorAll(".bt-shot figcaption .label")].map((f) => f.textContent)).toEqual([BUILT_LABELS.studio.k]);
  });
  test("the 3½ weeks as a pencil strip: the repo's commits each day, the studio's days and the moments", () => {
    const { container } = render(<OrbitBuilt kind="supporting" title="How it was built" />);
    expect(Object.values(BUILD_DAYS).reduce((a, b) => a + b, 0)).toBe(BUILT_REPO.commits);   // every commit, 12 Nov to 5 Dec
    const wide = container.querySelector(".strip-days .st-h")!;
    expect(wide.querySelectorAll(".st-bar").length).toBeGreaterThanOrEqual(Object.keys(BUILD_DAYS).length * 2);
    expect([...wide.querySelectorAll(".st-def")].map((d) => d.textContent)).toEqual(BUILD_MOMENTS.map((m) => m.text));
    expect(wide.querySelector(".st-studio")?.textContent).toBe(STUDIO_DAYS.label);
  });
});

describe("Impact's classes", () => {
  test("three classes from both tests, each playing, labelled with the app's names", () => {
    const { container } = render(<OrbitOutcomeVisual />);
    expect(videos(container).map((v) => v.dataset.src)).toEqual(ORBIT_CLASSES.map((c) => c.m.src));
    const labels = [...container.querySelectorAll("figcaption")].map((f) => f.textContent);
    expect(labels).toEqual(["Life in the UK · A long and illustrious history", "Life in the UK · The UK government", "SAT · Where two lines meet"]);
  });
});

describe("all four, under reduced motion", () => {
  test("every screen shows its poster once near, and nothing loads or plays", () => {
    reduce = true;
    const { container } = render(<>
      <OrbitPersonal kind="supporting" title="Personalization" />
      <OrbitBuilt kind="supporting" title="How it was built" />
      <OrbitOutcomeVisual />
    </>);
    allOn();
    expect(videos(container)).toHaveLength(7); // Personalization 4, Impact 3 (Built has none: the lab is live in Character)
    for (const v of videos(container)) {
      expect(v.getAttribute("poster")).toBeTruthy();
      expect(v.querySelector("source")).toBeNull();
    }
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });
  test("no she or her anywhere in their words", () => {
    const { container } = render(<>
      <OrbitPersonal kind="supporting" title="Personalization" />
      <OrbitBuilt kind="supporting" title="How it was built" />
      <OrbitOutcomeVisual />
    </>);
    const text = `${container.textContent} ${videos(container).map((v) => v.getAttribute("aria-label")).join(" ")}`;
    expect(text).not.toMatch(/\b(she|her|hers|herself)\b/i);
  });
});
