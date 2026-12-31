/** live: a finished case study. in-progress: a card only. */
export type ProjectStatus = "live" | "in-progress";

export interface Project {
  readonly slug: string;
  readonly name: string;
  readonly status: ProjectStatus;
  readonly tags: readonly string[];
}

/** Order = order on the home grid (Liam, 2026-10-19: Nordic Logic, Eventread, Cyvore, Pulse; 2026-10-20: Marni Came
 *  before Pulse; 2026-11-25: Cyvore's new website first, a full study since 2026-12-18; 2026-12-05: Orbit second; 2026-12-19: the older Cyvore study
 *  left and the new one took its name and address; 2026-12-30: Orbit first, then Cyvore, Eventread, Nordic Logic, the course
 *  project and the band last), and of the next-project banners at the foot of each
 *  case study. */
export const projects: readonly Project[] = [
  { slug: "orbit", name: "Orbit", status: "live", tags: ["Mobile app", "Character & motion", "Product design"] },
  { slug: "cyvore", name: "Cyvore", status: "live", tags: ["Web design", "Brand"] },
  { slug: "eventread", name: "Eventread", status: "live", tags: ["B2B", "Web design", "Designer-builder"] },
  {
    slug: "nordic-logic",
    name: "Nordic Logic",
    status: "live",
    tags: ["B2B", "Web design", "Motion", "Brand", "Design system"],
  },
  {
    slug: "pulse",
    name: "Pulse",
    status: "live",
    tags: ["Front-end development", "Usability testing", "Habit formation focused"],
  },
  {
    slug: "marni-came",
    name: "Marni Came",
    status: "live",
    tags: ["Brand identity", "Art direction", "Video", "Web design"],
  },
  {
    slug: "stub",
    name: "Stub",
    status: "in-progress",
    tags: ["Convert-focus onboarding", "Mono-line illustration", "User trust"],
  },
];

export const liveProjects: readonly Project[] = projects.filter((p) => p.status === "live");

/** The case study shown in the next-project footer. Cycles through live projects. */
export function nextProject(slug: string): Project {
  const i = liveProjects.findIndex((p) => p.slug === slug);
  if (i < 0) throw new Error(`Unknown live project: ${slug}`);
  return liveProjects[(i + 1) % liveProjects.length];
}
