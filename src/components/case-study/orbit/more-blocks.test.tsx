import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ORBIT_CHALLENGE_MEDIA, ORBIT_LAB, ORBIT_LOOPS, ORBIT_MORE } from "@/content/case-studies/orbit-media";
import { OrbitBuilt, BUILT_LINE, BUILT_REPO } from "./built";
import { OrbitBusiness, BUSINESS_FLOW, BUSINESS_FORK, BUSINESS_LINES, BUSINESS_TAG } from "./business";
import { OrbitChallengeExtras } from "./challenge-extras";
import { OrbitOutcomeVisual, ORBIT_CLASSES } from "./outcome-visual";

/* Round 3's last blocks: Business, How it was built, each challenge's screen and Impact's three classes. Every one shows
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

describe("Business", () => {
  test("labelled not built yet, its two lines and the flow to test day and after", () => {
    const { container } = render(<OrbitBusiness kind="supporting" title="Business" />);
    expect(screen.getByRole("heading", { level: 2, name: "Business" })).toBeTruthy();
    expect(screen.getByText(BUSINESS_TAG)).toBeTruthy();
    expect(BUSINESS_TAG).toBe("Not built yet");
    for (const l of BUSINESS_LINES) expect(container.textContent).toContain(l);
    const flow = screen.getByRole("list", { name: "From their test date to test day" });
    expect(within(flow).getAllByRole("listitem").map((li) => li.firstChild?.textContent).slice(0, 3)).toEqual([...BUSINESS_FLOW]);
    for (const f of BUSINESS_FORK) expect(within(flow).getByText(f)).toBeTruthy();
    expect(container.querySelector(".node.hot")?.textContent).toBe("Test day: How did it go?");
  });
  test("the date step plays beside it, from the app", () => {
    const { container } = render(<OrbitBusiness kind="supporting" title="Business" />);
    const [v] = videos(container);
    expect(v.dataset.src).toBe(ORBIT_MORE.date.src);
    expect(v.getAttribute("poster")).toBeNull();            // not fetched with the page
    allOn();
    expect(v.getAttribute("poster")).toBe(ORBIT_MORE.date.poster);
    expect(v.querySelectorAll("source")).toHaveLength(2);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });
});

describe("How it was built", () => {
  test("the line, the studio story and the repo's counts", () => {
    const { container } = render(<OrbitBuilt kind="supporting" title="How it was built" />);
    expect(screen.getByRole("heading", { level: 2, name: "How it was built" })).toBeTruthy();
    expect(screen.getByText(BUILT_LINE)).toBeTruthy();
    expect(container.textContent).toContain("overran its budget");
    expect(container.querySelector(".repo")?.textContent).toContain(`${BUILT_REPO.commits} commits`);
    expect(container.querySelector(".repo")?.textContent).toContain(`${BUILT_REPO.testFiles} test files`);
  });
  test("the lab and the app, side by side, both moving, each labelled", () => {
    const { container } = render(<OrbitBuilt kind="supporting" title="How it was built" />);
    expect(videos(container).map((v) => v.dataset.src)).toEqual([ORBIT_LAB.src, ORBIT_LOOPS.ask.src]);
    expect([...container.querySelectorAll("figcaption")].map((f) => f.textContent)).toEqual(["Tuned in the lab", "Then used in the app"]);
  });
});

describe("Challenges' screens", () => {
  test("each challenge shows its fix's loop, whole, on the panel", () => {
    ORBIT_CHALLENGE_MEDIA.forEach((m, i) => {
      const { container, unmount } = render(<OrbitChallengeExtras index={i} />);
      const v = container.querySelector(".ch-shot .pm-screen video") as HTMLVideoElement;
      expect(v.dataset.src).toBe(m.src);
      expect(v.getAttribute("aria-label")).toBe(m.alt);
      unmount();
    });
    const { container } = render(<OrbitChallengeExtras index={7} />);
    expect(container.innerHTML).toBe("");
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
      <OrbitBusiness kind="supporting" title="Business" />
      <OrbitBuilt kind="supporting" title="How it was built" />
      <OrbitChallengeExtras index={0} />
      <OrbitOutcomeVisual />
    </>);
    allOn();
    expect(videos(container)).toHaveLength(7);
    for (const v of videos(container)) {
      expect(v.getAttribute("poster")).toBeTruthy();
      expect(v.querySelector("source")).toBeNull();
    }
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });
  test("no she or her anywhere in their words", () => {
    const { container } = render(<>
      <OrbitBusiness kind="supporting" title="Business" />
      <OrbitBuilt kind="supporting" title="How it was built" />
      <OrbitOutcomeVisual />
    </>);
    const text = `${container.textContent} ${videos(container).map((v) => v.getAttribute("aria-label")).join(" ")}`;
    expect(text).not.toMatch(/\b(she|her|hers|herself)\b/i);
  });
});
