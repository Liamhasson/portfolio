import { describe, expect, test } from "vitest";
import { liveProjects } from "@/lib/projects";
import { validateCaseStudy } from "@/lib/case-studies/validate";
import { VERSIONS, cyvore } from "./cyvore";
import { eventread } from "./eventread";
import { marniCame } from "./marni-came";
import { nordicLogic } from "./nordic-logic";
import { ORBIT_TOOLS, orbit } from "./orbit";
import { pulse } from "./pulse";
import { challengeTexts } from "@/lib/case-studies/types";

const studies = [orbit, cyvore, eventread, nordicLogic, pulse, marniCame];

describe("case-study content", () => {
  test.each(studies)("$slug fits the frame", (study) => {
    expect(validateCaseStudy(study)).toEqual([]);
  });

  test("one study per live project, same order", () => {
    expect(studies.map((s) => s.slug)).toEqual(liveProjects.map((p) => p.slug));
  });

  test("each study's title matches its live project's name", () => {
    for (const study of studies) {
      const project = liveProjects.find((p) => p.slug === study.slug);
      expect(project?.name).toBe(study.title);
    }
  });

  test.each(studies)("$slug has a peek image for the next-project block", (study) => {
    expect(study.peek.src).toMatch(new RegExp(`^/case-studies/${study.slug}(-new)?/`));   // (Cyvore's media: cyvore-new)
    expect(study.peek.alt.length).toBeGreaterThan(10);
    expect(study.peek.width).toBeGreaterThan(0);
    expect(study.peek.height).toBeGreaterThan(0);
  });

  test("Eventread: rebuilt from the storyboard, its own cap, and its budget inside it", () => {
    const total = Object.values(eventread.budget).reduce((a, n) => a + n, 0);
    expect(eventread.screenCap).toBe(11);
    expect(total).toBeLessThanOrEqual(eventread.screenCap!);
    expect(pulse.screenCap).toBeUndefined();
  });

  test("Orbit runs to 16 screens, reports counts, never a quote mark around a simulated tester, and keeps off the Don't-say list", () => {
    const total = Object.values(orbit.budget).reduce((a, n) => a + n, 0);
    expect(orbit.screenCap).toBe(16);
    expect(total).toBeLessThanOrEqual(orbit.screenCap!);
    expect(orbit.challenges.map((c) => c.kind)).toEqual(["design", "design", "design"]);
    expect(orbit.challengeCap).toBeUndefined();
    const text = JSON.stringify(orbit);
    expect(text).toContain("No real users yet.");
    expect(text).not.toMatch(/\d+%/);
    expect(text).not.toMatch(/langdock/i);
    expect(orbit.atAGlance.tools).toEqual(ORBIT_TOOLS);
  });

  test("Cyvore: one challenge, its title led by its key words, and only what Cyvore said", () => {
    expect(cyvore.challenges.map((c) => c.kind)).toEqual(["stakeholder"]);
    for (const c of cyvore.challenges) expect(c.title.startsWith(c.key!)).toBe(true);
    expect(cyvore.outcome.quote).toEqual({ text: "Looks good, everyone’s happy … it’s fire.", name: "Business development manager", title: "Cyvore" });
    expect(JSON.stringify([cyvore, VERSIONS])).not.toMatch(/\d+%|generic/i);   // ("generic" cut: Liam, 18 Dec 2026)
  });

  test("Nordic Logic: each story told once, no invented rate on the page, and the company, not a first name", () => {
    expect(nordicLogic.challenges.map((c) => c.kind)).toEqual(["stakeholder", "design"]);
    expect(JSON.stringify(nordicLogic)).not.toMatch(/2\.1[23]%|Emil/);
  });

  test("Pulse reports counts, not percentages", () => {
    const text = [...pulse.challenges.flatMap(challengeTexts), ...pulse.outcome.lines].join(" ");
    expect(text).toContain("4 of 6");
    expect(text).toContain("5 of 6");
    expect(text).toContain("6 of 6");
    expect(text).not.toMatch(/\d+%/);
  });
});
