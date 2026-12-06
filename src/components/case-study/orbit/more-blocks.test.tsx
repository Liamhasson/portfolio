import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ORBIT_CHALLENGE_BEFORE, ORBIT_CHALLENGE_MEDIA, ORBIT_LAB, ORBIT_PERSONAL } from "@/content/case-studies/orbit-media";
import { OrbitBuilt, BUILT_LINE, BUILT_REPO, BUILT_STUDIO_SHOT } from "./built";
import { OrbitPersonal, PERSONAL_LINE, PERSONAL_STEPS } from "./personal";
import { OrbitChallengeExtras } from "./challenge-extras";
import { OrbitOutcomeVisual, ORBIT_CLASSES } from "./outcome-visual";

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
  test("the line, the studio story and the repo's counts", () => {
    const { container } = render(<OrbitBuilt kind="supporting" title="How it was built" />);
    expect(screen.getByRole("heading", { level: 2, name: "How it was built" })).toBeTruthy();
    expect(screen.getByText(BUILT_LINE)).toBeTruthy();
    expect(container.textContent).toContain("overran its budget");
    expect(container.querySelector(".repo")?.textContent).toContain(`${BUILT_REPO.commits} commits`);
    expect(container.querySelector(".repo")?.textContent).toContain(`${BUILT_REPO.testFiles} test files`);
  });
  test("the studio's Live build page and the character lab, half and half, no phone, each labelled; the lab moves", () => {
    const { container } = render(<OrbitBuilt kind="supporting" title="How it was built" />);
    const img = container.querySelector(".bt-shot img") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe(BUILT_STUDIO_SHOT.src);
    expect(img.getAttribute("alt")).toBe(BUILT_STUDIO_SHOT.alt);
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(videos(container).map((v) => v.dataset.src)).toEqual([ORBIT_LAB.src]);
    expect(videos(container)[0].closest(".bt-shot")).toBeTruthy();
    expect(container.querySelector(".pm")).toBeNull();                    // the lab is a tool, not the app: no phone
    expect([...container.querySelectorAll("figcaption")].map((f) => f.textContent)).toEqual(["My AI studio at work", "Tuned in the lab"]);
  });
});

describe("Challenges' screens", () => {
  test("each challenge shows its before and its after, whole, each with its tag and line", () => {
    ORBIT_CHALLENGE_MEDIA.forEach((after, i) => {
      const before = ORBIT_CHALLENGE_BEFORE[i];
      const { container, unmount } = render(<OrbitChallengeExtras index={i} pair={{ before: "b line", after: "a line" }} />);
      const sides = container.querySelectorAll(".ch-shot .ch-side");
      expect(sides).toHaveLength(2);
      const [b, a] = [...sides].map((f) => f.querySelector(".pm-screen video") as HTMLVideoElement);
      expect(b.dataset.src).toBe(before.src);
      expect(b.dataset.src).toMatch(/before-\d\.mp4$/);
      expect(a.dataset.src).toBe(after.src);
      expect(a.getAttribute("aria-label")).toBe(after.alt);
      expect([...sides].map((f) => f.querySelector(".tag")?.textContent)).toEqual(["Before", "After"]);
      expect([...sides].map((f) => f.querySelector("figcaption p")?.textContent)).toEqual(["b line", "a line"]);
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
      <OrbitPersonal kind="supporting" title="Personalization" />
      <OrbitBuilt kind="supporting" title="How it was built" />
      <OrbitChallengeExtras index={0} />
      <OrbitOutcomeVisual />
    </>);
    allOn();
    expect(videos(container)).toHaveLength(10); // Personalization 4, Built 1, a challenge's before and after 2, Impact 3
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
