import { describe, expect, test } from "vitest";
import { liveProjects, nextProject, projects } from "./projects";

describe("project registry", () => {
  test("home grid order matches the live site", () => {
    expect(projects.map((p) => p.slug)).toEqual([
      "orbit",
      "cyvore",
      "eventread",
      "nordic-logic",
      "pulse",
      "marni-came",
      "stub",
    ]);
  });

  test("Orbit, Cyvore, Eventread, Nordic Logic, Pulse and Marni Came are live, in that order", () => {
    expect(liveProjects.map((p) => p.slug)).toEqual(["orbit", "cyvore", "eventread", "nordic-logic", "pulse", "marni-came"]);
  });

  test("tags have no duplicates", () => {
    for (const p of projects) expect(new Set(p.tags).size).toBe(p.tags.length);
  });

  test("Orbit leads the grid, then Cyvore, a finished study since 18 Dec 2026 (Liam, 2026-12-30)", () => {
    expect(projects[0].slug).toBe("orbit"); expect(projects[1]).toMatchObject({ slug: "cyvore", name: "Cyvore", status: "live", tags: ["Web design", "Brand"] });
  });

  test("next project cycles through live projects, in their order", () => {
    expect(nextProject("orbit").slug).toBe("cyvore");
    expect(nextProject("cyvore").slug).toBe("eventread");
    expect(nextProject("eventread").slug).toBe("nordic-logic");
    expect(nextProject("nordic-logic").slug).toBe("pulse");
    expect(nextProject("pulse").slug).toBe("marni-came");
    expect(nextProject("marni-came").slug).toBe("orbit"); // (the last back to the first)
  });

  test("next project rejects in-progress or unknown slugs", () => {
    expect(() => nextProject("stub")).toThrow("Unknown live project: stub");
  });
});
