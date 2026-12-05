import { describe, expect, test } from "vitest";
import { liveProjects, nextProject, projects } from "./projects";

describe("project registry", () => {
  test("home grid order matches the live site", () => {
    expect(projects.map((p) => p.slug)).toEqual([
      "cyvore-new",
      "orbit",
      "nordic-logic",
      "eventread",
      "cyvore",
      "marni-came",
      "pulse",
      "stub",
    ]);
  });

  test("Orbit, Nordic Logic, Eventread, Cyvore, Marni Came and Pulse are live, in that order (Liam, 5 Dec 2026: Orbit first)", () => {
    expect(liveProjects.map((p) => p.slug)).toEqual(["orbit", "nordic-logic", "eventread", "cyvore", "marni-came", "pulse"]);
  });

  test("tags have no duplicates", () => {
    for (const p of projects) expect(new Set(p.tags).size).toBe(p.tags.length);
  });

  test("the Cyvore new website teaser leads the grid, outside the finished studies (Liam, 2026-11-25)", () => {
    expect(projects[0]).toMatchObject({ slug: "cyvore-new", name: "Cyvore · New website", status: "preview", tags: ["Web design", "Brand"] });
    expect(liveProjects.map((p) => p.slug)).not.toContain("cyvore-new");
  });

  test("the teaser opens onto the first finished study and no study leads to it", () => {
    expect(nextProject("cyvore-new").slug).toBe("orbit");
    for (const p of liveProjects) expect(nextProject(p.slug).slug).not.toBe("cyvore-new");
  });

  test("next project cycles through live projects, in their order", () => {
    expect(nextProject("orbit").slug).toBe("nordic-logic");
    expect(nextProject("nordic-logic").slug).toBe("eventread");
    expect(nextProject("eventread").slug).toBe("cyvore");
    expect(nextProject("cyvore").slug).toBe("marni-came");
    expect(nextProject("marni-came").slug).toBe("pulse");
    expect(nextProject("pulse").slug).toBe("orbit"); // (the last back to the first)
  });

  test("next project rejects in-progress or unknown slugs", () => {
    expect(() => nextProject("stub")).toThrow("Unknown live project: stub");
  });
});
