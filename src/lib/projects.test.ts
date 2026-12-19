import { describe, expect, test } from "vitest";
import { liveProjects, nextProject, projects } from "./projects";

describe("project registry", () => {
  test("home grid order matches the live site", () => {
    expect(projects.map((p) => p.slug)).toEqual([
      "cyvore",
      "orbit",
      "nordic-logic",
      "eventread",
      "marni-came",
      "pulse",
      "stub",
    ]);
  });

  test("Cyvore, Orbit, Nordic Logic, Eventread, Marni Came and Pulse are live, in that order", () => {
    expect(liveProjects.map((p) => p.slug)).toEqual(["cyvore", "orbit", "nordic-logic", "eventread", "marni-came", "pulse"]);
  });

  test("tags have no duplicates", () => {
    for (const p of projects) expect(new Set(p.tags).size).toBe(p.tags.length);
  });

  test("Cyvore leads the grid, a finished study since 18 Dec 2026", () => {
    expect(projects[0]).toMatchObject({ slug: "cyvore", name: "Cyvore", status: "live", tags: ["Web design", "Brand"] });
  });

  test("next project cycles through live projects, in their order", () => {
    expect(nextProject("orbit").slug).toBe("nordic-logic");
    expect(nextProject("nordic-logic").slug).toBe("eventread");
    expect(nextProject("eventread").slug).toBe("marni-came");
    expect(nextProject("marni-came").slug).toBe("pulse");
    expect(nextProject("pulse").slug).toBe("cyvore"); // (the last back to the first)
    expect(nextProject("cyvore").slug).toBe("orbit");
  });

  test("next project rejects in-progress or unknown slugs", () => {
    expect(() => nextProject("stub")).toThrow("Unknown live project: stub");
  });
});
