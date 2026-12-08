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
import { CORRECTED, DRIFTS, elbow, FACTS_PROOF, flowLines, REDLINE_FRAMES, REDLINES, SLOWED_NOTE } from "./drift-diagram";
import { COMMENTER, redlineLayer } from "./redline";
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

describe("Challenges' examples (round 5)", () => {
  test("the two challenges come from the build and the ideation; the second is a task flow, one AI step off to the side per drift", () => {
    expect(orbit.challenges.map((c) => c.title)).toEqual(["The AI studio stalled at the build.", "Keeping AI on the plan."]);
    const story = orbit.challenges[1];
    if (!isStoryChallenge(story) || !story.examples) throw new Error("the second challenge has examples");
    const { container } = render(<OrbitChallengeExtras index={1} examples={story.examples} />);
    // round 9 (Liam, 8 Dec 2026): the plan's steps down the page, the AI's step to the side marked Corrected with what
    // was wrong, and the corrected step back on the plan
    expect(DRIFTS.map((x) => x.id)).toEqual(["bounce", "facts", "answer"]);
    const stops = [...container.querySelectorAll(".flow .fl-stop")];
    expect(stops.map((n) => n.getAttribute("data-ex"))).toEqual(["bounce", "facts", "answer"]);
    stops.forEach((n, i) => {
      expect(n.querySelector(".fl-plan .st-stage")?.textContent).toBe(`Plan, step ${i + 1}`);
      expect(n.querySelector(".fl-plan .fl-t")?.textContent).toBe(DRIFTS[i].step);
      const ai = n.querySelector(".fl-ai")!;
      expect(ai.querySelector(".fl-who")?.textContent).toBe("AI's step");
      expect(ai.querySelector(".fl-stamp")?.textContent).toBe(CORRECTED);
      expect(ai.querySelector(".fl-k")?.textContent).toBe("What was wrong");
      expect(ai.querySelector(".ex-t")?.textContent).toBe(story.examples![i].title);
      expect(ai.querySelector(".ex-happened")?.textContent).toBe(story.examples![i].happened);
      const fix = n.querySelector(".fl-fix")!;
      expect(fix.querySelector(".st-stage")?.textContent).toBe("Back on plan");
      expect(fix.querySelector(".ex-fix")?.textContent).toBe(story.examples![i].fix);
      // the AI's step under my pencil: its marks in layers that draw with the scroll
      const r = REDLINES[DRIFTS[i].id];
      const rl = ai.querySelector(`[data-rl="${r.id}"]`)!;
      expect([...rl.querySelectorAll("img.rl-l")].map((im) => im.getAttribute("src"))).toEqual(r.marks.map((m) => redlineLayer(r.id, m.id)));
      rl.querySelectorAll("img.rl-l").forEach((im) => { expect(im.getAttribute("alt")).toBe(""); expect(im.getAttribute("aria-hidden")).toBe("true"); });
      for (const m of r.marks) expect(fs.existsSync(path.join(process.cwd(), "public", redlineLayer(r.id, m.id)))).toBe(true);
      // and my comment on it, as a Figma comment: a pin on the design and a resolved card beside it, never on the screen
      expect(rl.querySelectorAll(".rc-pin")).toHaveLength(1);
      const card = ai.querySelector(".fl-shot > .rc-card")!;
      expect(card.querySelector(".rc-who")?.textContent).toBe(COMMENTER.name);
      expect(card.querySelector(".rc-text")?.textContent).toBe(r.comment.text);
      expect(card.getAttribute("aria-label")).toBe(`Comment from ${COMMENTER.name}, resolved`);
      expect(rl.querySelector(".rc-card")).toBeNull();
      expect(r.comment.text.split(/\s+/).length).toBeLessThanOrEqual(6);
    });
    expect(container.querySelector(".st-key")?.textContent).toBe("AIMe");
    const videos = (i: number) => [...stops[i].querySelectorAll(".pm-screen video")].map((v) => (v as HTMLVideoElement).dataset.src);
    // the bounce: a still of his spheres glued in place, marked up, then the real dive with them trailing, slowed and saying so
    const glued = stops[0].querySelector(".fl-ai img.rl-pic") as HTMLImageElement;
    expect(glued.getAttribute("src")).toBe(REDLINE_FRAMES.bounce);
    expect(glued.alt).toBe(REDLINES.bounce.alt);
    expect(videos(0)).toEqual([ORBIT_DRIFT_BOUNCE.after.src]);
    expect(stops[0].querySelector(".fl-fix .dr-aside")?.textContent).toBe(SLOWED_NOTE);
    // the facts: the earlier claim struck through in pencil, the checked one with its source
    expect(FACTS_PROOF.before.lines.join(" ")).toBe(FACTS_PROOF.before.claim);
    expect(stops[1].querySelector(".fl-ai .dr-claim s")?.textContent).toBe(FACTS_PROOF.before.lines.join(""));
    expect(stops[1].querySelector(".fl-fix .dr-claim")?.textContent).toBe(FACTS_PROOF.after.claim);
    const src = stops[1].querySelector(".fl-fix a.dr-src") as HTMLAnchorElement;
    expect(src.href).toBe(FACTS_PROOF.after.source.href);
    expect(src.rel).toBe("noopener noreferrer");
    // the answer: the screen before the usability round's fix, marked up, and after it, whole in the phone
    expect(stops[2].querySelector(".fl-ai img.rl-pic")?.getAttribute("src")).toBe(REDLINE_FRAMES.answer);
    expect(videos(2)).toEqual([ORBIT_CHALLENGE_MEDIA[0].src]);
    for (const f of [...Object.values(REDLINE_FRAMES), ORBIT_DRIFT_BOUNCE.after.src, ORBIT_DRIFT_BOUNCE.after.poster!]) {
      expect(fs.existsSync(path.join(process.cwd(), "public", f))).toBe(true);
    }
  });

  test("challenge 02's lines: the AI goes sideways to its step, mine leads back to the corrected step, the flow goes on down", () => {
    const box = (l: number, t: number, w: number, h: number) => ({ l, t, r: l + w, b: t + h, cx: l + w / 2, cy: t + h / 2 });
    // wide: the AI's step to the right, the corrected step below the plan step, beside the AI's
    const wide = flowLines({ w: 1100, h: 1600, plan: box(170, 0, 210, 210), ai: box(600, 170, 500, 1100), fix: box(55, 640, 440, 900) }, false, false);
    expect(wide.ai).toEqual([[380, 105], [850, 105], [850, 170]]);           // out of the plan step, across, down into the AI's
    expect(wide.back[0][0]).toBe(600);                                      // from the AI's step's left side...
    expect(wide.back[wide.back.length - 1][0]).toBe(495);                   // ...straight across into the corrected step
    expect(wide.back[0][1]).toBe(wide.back[1][1]);
    expect(wide.plan).toEqual([[275, 210], [275, 640]]);                    // the plan's own way, straight down
    expect(wide.into).toEqual([[275, 0], [275, 0]]);
    expect(wide.on).toEqual([[275, 1540], [275, 1600]]);
    expect(wide.heads[0].dir).toEqual([0, 1]);
    expect(wide.heads[1].dir).toEqual([-1, 0]);
    // phone: stacked, the AI's step indented; first and last stops have no line in or out
    const phone = flowLines({ w: 360, h: 1800, plan: box(0, 0, 180, 120), ai: box(50, 160, 310, 800), fix: box(0, 1000, 310, 760) }, true, true);
    expect(phone.into).toBeUndefined();
    expect(phone.on).toBeUndefined();
    expect(phone.ai[0]).toEqual([180, 60]);
    expect(phone.ai[2][1]).toBe(160);
    expect(phone.back).toEqual([[205, 960], [205, 1000]]);
    expect(phone.plan[0][0]).toBe(36);                                      // the plan's way runs down the gutter, clear of the AI's step
    // the corners are round, in the pencil's own path commands
    expect(elbow([[0, 0], [100, 0], [100, 100]])).toMatch(/^M [\d. ]+ L [\d. ]+ C [\d. ]+ L [\d. ]+$/);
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
