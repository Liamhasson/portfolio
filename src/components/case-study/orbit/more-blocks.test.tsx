import fs from "node:fs";
import path from "node:path";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ORBIT_CHALLENGE_MEDIA, ORBIT_DRIFT_BOUNCE, ORBIT_PERSONAL } from "@/content/case-studies/orbit-media";
import { orbit } from "@/content/case-studies/orbit";
import { isStoryChallenge } from "@/lib/case-studies/types";
import { OrbitBuilt, BUILT_LABELS, BUILT_LINE, BUILT_REPO, BUILT_STORY, BUILT_STUDIO_SHOT } from "./built";
import { BUILD_DAYS, BUILD_MOMENTS, STUDIO_DAYS } from "./build-strip";
import { OrbitPersonal, PERSONAL_LINE, PERSONAL_STEPS } from "./personal";
import { OrbitChallengeExtras } from "./challenge-extras";
import { DRIFTS, FACTS_PROOF, REDLINE_FRAMES, REDLINES, SLOWED_NOTE } from "./drift-diagram";
import { redlineLayer } from "./redline";
import { BUILD_DEF, STALL_NOTES, STALL_STAGES, STALL_TRIES, STUDIO_CARD } from "./stall-diagram";
import { drawProgress } from "./draw-on-scroll";

const second = orbit.challenges[1];
const EXAMPLES = isStoryChallenge(second) ? second.examples ?? [] : [];
import { OrbitOutcomeVisual, ORBIT_CLASSES } from "./outcome-visual";

vi.mock("next/font/google", () => ({ Caveat: () => ({ className: "caveat", variable: "or-hand", style: { fontFamily: "Caveat" } }) }));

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
    expect(BUILT_STORY).not.toMatch(/—|–|\(|actually|AI-native|leverag/);  // his voice (mytone.md)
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

describe("Challenges' examples (round 5)", () => {
  test("the two challenges come from the build and the ideation; the second is a road down the page, one stop per drift", () => {
    expect(orbit.challenges.map((c) => c.title)).toEqual(["The AI studio stalled at the build.", "Keeping AI on the plan."]);
    const story = orbit.challenges[1];
    if (!isStoryChallenge(story) || !story.examples) throw new Error("the second challenge has examples");
    const { container } = render(<OrbitChallengeExtras index={1} examples={story.examples} />);
    // round 7 (Liam, 8 Dec 2026): one stop per example, down the page, each with the road, what went wrong, a big proof and the fix
    expect(DRIFTS.map((x) => x.id)).toEqual(["bounce", "facts", "answer"]);
    const stops = [...container.querySelectorAll(".drift .dr-stop")];
    expect(stops.map((n) => n.getAttribute("data-ex"))).toEqual(["bounce", "facts", "answer"]);
    stops.forEach((n, i) => {
      expect(n.querySelector(".ex-t")?.textContent).toBe(story.examples![i].title);
      expect(n.querySelector(".ex-happened")?.textContent).toBe(story.examples![i].happened);
      expect(n.querySelector(".ex-fix")?.textContent).toBe(story.examples![i].fix);
      expect(n.querySelector(".st-drift .st-stage")?.textContent).toBe("Off plan");
      expect(n.querySelector(".st-fixed .st-stage")?.textContent).toBe("Back on plan");
      // the road in pencil: its two edges, the AI easing off it and my line bringing it back, each drawn with the scroll
      const road = n.querySelector(".dr-road svg")!;
      expect(road.querySelectorAll(".st-plan path").length).toBeGreaterThanOrEqual(4);
      expect(road.querySelectorAll(".st-try").length).toBeGreaterThanOrEqual(4);
      expect(road.querySelectorAll(".st-mine").length).toBeGreaterThanOrEqual(2);
      road.querySelectorAll("[data-d]").forEach((p) => expect(p.getAttribute("pathLength")).toBe("1"));
      // each proof is a before and an after
      expect([...n.querySelectorAll(".dr-pair .ch-side .tag")].map((t) => t.textContent)).toEqual(["Before", "After"]);
    });
    expect(container.querySelector(".st-key")?.textContent).toBe("AIMe");
    expect(container.querySelector(".dr-start")?.textContent).toBe("The plan");
    // round 8 (Liam, 8 Dec 2026: Redline, "a pencil sketching over the design"): each before is the AI's version under my
    // pencil, its marks in layers that draw with the scroll and its notes in the app's hand
    stops.forEach((n, i) => {
      const r = REDLINES[DRIFTS[i].id];
      const rl = n.querySelector(`.before [data-rl="${r.id}"]`)!;
      expect([...rl.querySelectorAll("img.rl-l")].map((im) => im.getAttribute("src"))).toEqual(r.marks.map((m) => redlineLayer(r.id, m.id)));
      rl.querySelectorAll("img.rl-l").forEach((im) => { expect(im.getAttribute("alt")).toBe(""); expect(im.getAttribute("aria-hidden")).toBe("true"); });
      expect([...rl.querySelectorAll(".rl-note")].map((t) => t.textContent)).toEqual(r.notes.map((t) => t.text));
      for (const m of r.marks) expect(fs.existsSync(path.join(process.cwd(), "public", redlineLayer(r.id, m.id)))).toBe(true);
      // the notes are captions, six words at most
      for (const t of r.notes) expect(t.text.split(/\s+/).length).toBeLessThanOrEqual(6);
    });
    const videos = (i: number) => [...stops[i].querySelectorAll(".pm-screen video")].map((v) => (v as HTMLVideoElement).dataset.src);
    // the bounce: a still of his spheres glued in place, marked up, then the real dive with them trailing, slowed and saying so
    const glued = stops[0].querySelector(".before img.rl-pic") as HTMLImageElement;
    expect(glued.getAttribute("src")).toBe(REDLINE_FRAMES.bounce);
    expect(glued.alt).toBe(REDLINES.bounce.alt);
    expect(videos(0)).toEqual([ORBIT_DRIFT_BOUNCE.after.src]);
    expect(stops[0].querySelector(".after .dr-aside")?.textContent).toBe(SLOWED_NOTE);
    // the facts: the earlier claim struck through in pencil, the checked one with its source
    expect(FACTS_PROOF.before.lines.join(" ")).toBe(FACTS_PROOF.before.claim);
    expect(stops[1].querySelector(".before .dr-claim s")?.textContent).toBe(FACTS_PROOF.before.lines.join(""));
    expect(stops[1].querySelector(".after .dr-claim")?.textContent).toBe(FACTS_PROOF.after.claim);
    const src = stops[1].querySelector(".after a.dr-src") as HTMLAnchorElement;
    expect(src.href).toBe(FACTS_PROOF.after.source.href);
    expect(src.rel).toBe("noopener noreferrer");
    // the answer: the screen before the usability round's fix, marked up, and after it, whole in the phone
    expect(stops[2].querySelector(".before img.rl-pic")?.getAttribute("src")).toBe(REDLINE_FRAMES.answer);
    expect(videos(2)).toEqual([ORBIT_CHALLENGE_MEDIA[0].src]);
    for (const f of [...Object.values(REDLINE_FRAMES), ORBIT_DRIFT_BOUNCE.after.src, ORBIT_DRIFT_BOUNCE.after.poster!]) {
      expect(fs.existsSync(path.join(process.cwd(), "public", f))).toBe(true);
    }
  });

  test("challenge 01 is a diagram: the studio's stages, its tries at the build hitting a wall, my line round it, and its Budget card", () => {
    const { container } = render(<OrbitChallengeExtras index={0} />);
    const wide = container.querySelector(".stall .st-h")!;
    const stages = [...wide.querySelectorAll(".st-stage")].map((s) => s.textContent);
    expect(stages).toEqual([...STALL_STAGES.map((s) => s.name), "Build", STALL_NOTES.built]);
    // each stage says what it is, in the app's hand
    expect([...wide.querySelectorAll(".st-def")].map((n) => n.textContent)).toEqual([...STALL_STAGES.map((s) => s.def), BUILD_DEF]);
    // in pencil: every line is two or three passes, each drawn with the scroll
    expect(wide.querySelectorAll(".st-try").length).toBeGreaterThanOrEqual(STALL_TRIES.length * 2);
    expect(wide.querySelectorAll("g.st-x")).toHaveLength(STALL_TRIES.filter((t) => t.blocked).length);
    expect(wide.querySelectorAll(".st-mine").length).toBeGreaterThanOrEqual(2);
    wide.querySelectorAll("[data-d]").forEach((p) => expect(p.getAttribute("pathLength")).toBe("1"));
    expect([...wide.querySelectorAll(".st-note")].map((n) => n.textContent)).toEqual([STALL_NOTES.research, STALL_NOTES.wall, STALL_NOTES.mine]);
    // the phone's layout carries the same pieces
    const tall = container.querySelector(".stall .st-v")!;
    expect(tall.querySelectorAll(".st-try").length).toBe(wide.querySelectorAll(".st-try").length);
    expect(tall.querySelectorAll(".st-l")).toHaveLength(wide.querySelectorAll(".st-l").length);
    // the studio's own numbers, on its card
    const img = container.querySelector(".st-card img")!;
    expect(img.getAttribute("src")).toBe(STUDIO_CARD.src);
    expect(img.getAttribute("alt")).toMatch(/9\.32 million/);
    expect(container.querySelector(".st-card figcaption")?.textContent).toBe(STUDIO_CARD.label);
  });

  test("the diagram draws with the scroll, and stays whole under reduced motion", () => {
    expect(drawProgress(900, 500, 1000)).toBe(0);            // still below the reading line
    expect(drawProgress(720 - 425 / 2, 500, 1000)).toBeCloseTo(0.5);
    expect(drawProgress(-200, 500, 1000)).toBe(1);
    reduce = true;
    const { container } = render(<OrbitChallengeExtras index={0} />);
    expect((container.querySelector(".stall") as HTMLElement).style.getPropertyValue("--p")).toBe("1");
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
      <OrbitChallengeExtras index={1} examples={EXAMPLES} />
      <OrbitOutcomeVisual />
    </>);
    allOn();
    expect(videos(container)).toHaveLength(9); // Personalization 4, Challenge 02 2 (the bounce and the answer state after; each before is a marked-up still), Impact 3 (Built has none: the lab is live in Character)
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
