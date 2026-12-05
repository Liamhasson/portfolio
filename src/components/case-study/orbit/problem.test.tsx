import fs from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { AV1_LEVEL, ORBIT_PROBLEM_CLIPS, av1Type } from "@/content/case-studies/orbit-media";
import { OrbitProblem, PROBLEM_LINE } from "./problem";

/* Round 3 (docs/superpowers/specs/2026-12-06-orbit-round-3-design.md §3): the problem in one line, then Duolingo and
   Knowunity as they are, cut from Liam's own recordings of 5 Dec 2026 (the captions say only what the loops show: 67 s
   from "Lesson complete!" at 131.0 s to home at 198.0 s in his Duolingo recording; Knowunity's own "1 free whiteboard
   question every 5 days"), then the two real store reviews (evidence.md, word for word). */
const APPS = [
  { name: "Duolingo", caption: "67 seconds of rewards after one lesson.", source: "Duolingo, recorded 5 Dec 2026",
    href: "https://apps.apple.com/us/app/id570060128", clip: "duolingo" },
  { name: "Knowunity", caption: "One free board. Next one in 5 days.", source: "Knowunity, recorded 5 Dec 2026",
    href: "https://apps.apple.com/us/app/id1484296272", clip: "knowunity" },
] as const;
const REVIEWS = [
  { quote: "Went through over 400 questions on here just to barely see any in the actual test.",
    stars: 1, who: "Sasco876 · 12 Dec 2024 · Life in the UK - 2026, App Store",   // the app as evidence.md names it (a hyphen)
    href: "https://apps.apple.com/gb/app/id1556292798", app: "Life in the UK - 2026" },
  { quote: "when we get a question wrong I'd rather it explain and maybe give us a practice question rather than saying wrong or incorrect",
    stars: 4, who: "Dory0366 · 26 May 2026 · Knowunity, App Store",
    href: "https://apps.apple.com/us/app/id1484296272", app: "Knowunity" },
];

const pub = (p: string) => path.join(process.cwd(), "public", p);

/** What a sighted reader sees: the text, without the links' words for screen readers (.vh). */
function visible(el: Element | null) {
  const c = el!.cloneNode(true) as Element;
  c.querySelectorAll(".vh").forEach((e) => e.remove());
  return c.textContent;
}

const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

function renderBlock() {
  const { container } = render(<OrbitProblem kind="problem" title="Problem" />);
  return container.querySelector("section")!;
}

describe("Orbit Problem", () => {
  test("a Problem section, titled, with the problem line", () => {
    const section = renderBlock();
    expect(screen.getByRole("region", { name: "Problem" })).toBe(section);
    expect(section.dataset.block).toBe("problem");
    expect(section.querySelector(".display")?.textContent).toBe("Most study apps are designed to keep you coming back.");
    expect(PROBLEM_LINE).toBe("Most study apps are designed to keep you coming back.");
  });

  test("two apps in order, Duolingo then Knowunity: label, caption, source link", () => {
    const section = renderBlock();
    const apps = [...section.querySelectorAll(".apps .app")];
    expect(apps).toHaveLength(2);
    apps.forEach((app, i) => {
      const a = APPS[i];
      expect(within(app as HTMLElement).getByRole("heading", { level: 3 }).textContent).toBe(a.name);
      expect(app.querySelector(".cap")?.textContent).toBe(a.caption);
      expect(visible(app.querySelector(".src"))).toBe(a.source);
      const link = app.querySelector(".src a")!;
      expect(link.getAttribute("href")).toBe(a.href);
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      expect(link.textContent).toBe(`${a.source}: the app's store page, opens in a new tab`);
    });
  });

  test("each app's loop is a muted, looping, inline video with its poster, webm before mp4, and the files exist", () => {
    const section = renderBlock();
    const apps = [...section.querySelectorAll(".apps .app")];
    apps.forEach((app, i) => {
      const m = ORBIT_PROBLEM_CLIPS[APPS[i].clip];
      const v = app.querySelector(".screen video") as HTMLVideoElement;
      expect(v.muted).toBe(true);
      expect(v.loop).toBe(true);
      expect(v.hasAttribute("playsinline")).toBe(true);
      expect(v.getAttribute("poster")).toBe(m.poster);
      expect(v.getAttribute("aria-label")).toBe(m.alt);
      expect(m.alt.length).toBeGreaterThan(30);
      expect(v.dataset.src).toBe(m.src);
      expect(v.dataset.webm).toBe(m.src.replace(/\.mp4$/, ".webm"));
      expect({ w: m.width, h: m.height }).toEqual({ w: 780, h: 1688 });
      for (const f of [m.src, m.poster!, m.src.replace(/\.mp4$/, ".webm")]) expect(fs.existsSync(pub(f)), f).toBe(true);
    });
  });

  test("no story lines, no fact strip, no Orbit phone", () => {
    const section = renderBlock();
    expect(section.querySelector(".story, .gap3, .us, .row2, .vis, canvas, img")).toBeNull();
    expect(section.textContent).not.toMatch(/remake|Orbit/);
    expect(section.querySelectorAll("video")).toHaveLength(2);
  });

  test("two real store reviews, quoted, with stars, name and date as recorded, under the apps", () => {
    const section = renderBlock();
    expect(section.querySelector(".apps + .reviews")).not.toBeNull();
    const revs = [...section.querySelectorAll(".reviews figure.rev")] as HTMLElement[];
    expect(revs).toHaveLength(2);
    revs.forEach((rev, i) => {
      const r = REVIEWS[i];
      expect(rev.querySelector("q")?.textContent).toBe(r.quote);
      const stars = within(rev).getByRole("img", { name: `${r.stars} of 5 stars` });
      expect(stars.querySelectorAll(".on")).toHaveLength(r.stars);
      expect(stars.querySelectorAll(".off")).toHaveLength(5 - r.stars);
      expect(visible(rev.querySelector(".who .src"))).toBe(r.who);
      const a = within(rev).getByRole("link");
      expect(a.getAttribute("href")).toBe(r.href);
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toBe("noopener noreferrer");
      expect(a.textContent).toBe(`${r.app}, App Store: the app's store page, opens in a new tab`);
    });
    expect(within(section).getAllByRole("link")).toHaveLength(4);
  });

  test("the learner is never she or her; no prices or percentages", () => {
    const text = renderBlock().textContent ?? "";
    expect(text).not.toMatch(/\b(she|her)\b/i);
    for (const bad of ["%", "£", "$", "€"]) expect(text).not.toContain(bad);
  });

  test("the loops' AV1 twins declare the codec their files hold", () => {
    for (const m of Object.values(ORBIT_PROBLEM_CLIPS)) {
      const b = fs.readFileSync(pub(m.src.replace(/\.mp4$/, ".webm")));
      const c = b.indexOf(Buffer.from([0x63, 0xa2])) + 3;   // CodecPrivate: the av1C record
      expect(b[c]).toBe(0x81);
      expect(b[c + 1] & 0x1f).toBe(AV1_LEVEL.loops);
    }
    expect(av1Type(AV1_LEVEL.loops)).toBe('video/webm; codecs="av01.0.08M.08"');
  });

  test("text budget: at most 60 of Liam's own words (titles, sources and review quotes not counted)", () => {
    const section = renderBlock().cloneNode(true) as HTMLElement;
    section.querySelectorAll("h2, .src, figure.rev").forEach((e) => e.remove());
    const n = words(section.textContent ?? "");
    expect(n).toBeGreaterThan(15);
    expect(n).toBeLessThanOrEqual(60);
  });
});
