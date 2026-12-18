import { describe, expect, test } from "vitest";
import { liveProjects } from "@/lib/projects";
import { validateCaseStudy } from "@/lib/case-studies/validate";
import { cyvore } from "./cyvore";
import { PROBLEM_STATEMENT, cyvoreNew } from "./cyvore-new";
import { eventread } from "./eventread";
import { marniCame } from "./marni-came";
import { nordicLogic } from "./nordic-logic";
import { ORBIT_TOOLS, orbit } from "./orbit";
import { pulse } from "./pulse";
import { challengeTexts } from "@/lib/case-studies/types";

const studies = [cyvoreNew, orbit, nordicLogic, eventread, cyvore, marniCame, pulse];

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

  test("Cyvore's quote is the home-page wording", () => {
    expect(cyvore.outcome.quote?.text).toBe(
      "We weren't looking for a designer. Liam reached us and thanks to his work, we closed our funding round.",
    );
  });

  test.each(studies)("$slug has a peek image for the next-project block", (study) => {
    expect(study.peek.src).toMatch(new RegExp(`^/case-studies/${study.slug}/`));
    expect(study.peek.alt.length).toBeGreaterThan(10);
    expect(study.peek.width).toBeGreaterThan(0);
    expect(study.peek.height).toBeGreaterThan(0);
  });

  test("Eventread runs longer by Liam's call (2026-10-11: keep it as it is, ~9.3 screens): its own cap, real numbers", () => {
    const total = Object.values(eventread.budget).reduce((a, n) => a + n, 0);
    expect(eventread.screenCap).toBe(9.5);
    expect(total).toBeGreaterThan(9);
    expect(cyvore.screenCap).toBeUndefined();
    expect(pulse.screenCap).toBeUndefined();
  });

  test("Orbit runs to 14 screens, reports counts, never a quote mark around a simulated tester, and keeps off the Don't-say list", () => {
    const total = Object.values(orbit.budget).reduce((a, n) => a + n, 0);
    expect(orbit.screenCap).toBe(14);
    expect(Math.round(total * 10) / 10).toBe(13.7);   // 8 Dec 2026: the problem statement's own screen
    // round 5: the build's and the ideation's challenges, the studio (engineering) and keeping AI on the plan (design)
    expect(orbit.challenges.map((c) => c.kind)).toEqual(["engineering", "design"]);
    const text = JSON.stringify(orbit);
    expect(text).toContain("8 of 8");
    expect(text).not.toMatch(/\d+%/);
    expect(text).not.toMatch(/langdock/i);
    expect(orbit.atAGlance.tools).toEqual(ORBIT_TOOLS);
  });

  test("Cyvore · New website: one challenge, its title led by its key words, and only what Cyvore said", () => {
    expect(cyvoreNew.challenges.map((c) => c.kind)).toEqual(["stakeholder"]);
    for (const c of cyvoreNew.challenges) expect(c.title.startsWith(c.key!)).toBe(true);
    expect(cyvoreNew.outcome.quote).toEqual({ text: "Looks good, everyone's happy … it's fire.", name: "Business development manager", title: "Cyvore" });
    // the brand felt serious and scary; "generic" cut (Liam, 18 Dec 2026)
    const statement = PROBLEM_STATEMENT.map((p) => p.lead + p.key + p.rest).join("");
    expect(statement).toContain("because the brand felt serious and scary.");
    expect(JSON.stringify(cyvoreNew) + statement).not.toMatch(/\d+%|generic/i);
  });

  test("Pulse reports counts, not percentages", () => {
    const text = [...pulse.challenges.flatMap(challengeTexts), ...pulse.outcome.lines].join(" ");
    expect(text).toContain("4 of 6");
    expect(text).toContain("5 of 6");
    expect(text).toContain("6 of 6");
    expect(text).not.toMatch(/\d+%/);
  });
});
