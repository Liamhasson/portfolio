import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { CompetitorClip, OrbitProblem } from "./problem";

/* The approved board (docs/prototypes/orbit-mockups.html, 3 PROBLEM) is the wording; every fact traces to the
   researcher's files (products/orbit/work/researcher/, outside this repo):
   - competitors-2026-11-26.md, "What's safe to say":
       "Knowunity asks for your exam date and builds a day-by-day study plan. ..."
       "Duolingo says its streak uses loss aversion. ..."
   - evidence.md: review #1 (Life in the UK - 2026, App Store GB) and the Knowunity section's "Feedback on mistakes". */
// Liam's story (5 Dec, round 2): no interview, no job
const STORY = [
  "It began as a remake of Knowunity's whiteboard.",
  "I took the idea further and made it my own.",
];
const GAP = [
  { name: "Knowunity", fact: "Asks for your exam date and builds a day-by-day plan.", src: "Knowunity help: study plans · checked 26 Nov 2026",
    href: "https://knowunity.co.uk/help/ai-and-study-tools/study-plans-and-the-timetable",
    safe: "Knowunity asks for your exam date and builds a day-by-day study plan." },
  { name: "Duolingo", fact: "Says its own streak runs on loss aversion.", src: "Duolingo blog: the streak · checked 26 Nov 2026",
    href: "https://blog.duolingo.com/how-duolingo-streak-builds-habit/",
    safe: "Duolingo says its streak uses loss aversion." },
  { name: "Orbit", fact: "One test, one date, and a plan that ends there.", src: "Today: the test, its date, on time", href: null, safe: null },
];
const REVIEWS = [
  { quote: "Went through over 400 questions on here just to barely see any in the actual test.",
    stars: 1, who: "Sasco876 · 12 Dec 2024 · Life in the UK - 2026, App Store",   // the app as evidence.md names it (a hyphen)
    href: "https://apps.apple.com/gb/app/id1556292798", app: "Life in the UK - 2026" },
  { quote: "when we get a question wrong I'd rather it explain and maybe give us a practice question rather than saying wrong or incorrect",
    stars: 4, who: "Dory0366 · 26 May 2026 · Knowunity, App Store",
    href: "https://apps.apple.com/us/app/id1484296272", app: "Knowunity" },
];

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
  test("a Problem section, titled, with the two story lines in order", () => {
    const section = renderBlock();
    expect(screen.getByRole("region", { name: "Problem" })).toBe(section);
    expect(section.dataset.block).toBe("problem");
    const story = [...section.querySelectorAll(".story p")].map((p) => p.textContent);
    expect(story).toEqual(STORY);
  });

  test("the gap: three columns, Knowunity, Duolingo, Orbit, each the board's fact and source exactly", () => {
    const section = renderBlock();
    const cols = within(section).getAllByRole("listitem").filter((li) => li.classList.contains("col"));
    expect(cols).toHaveLength(3);
    cols.forEach((col, i) => {
      const g = GAP[i];
      expect(within(col).getByRole("heading", { level: 3 }).textContent).toBe(g.name);
      expect(col.querySelector(".fact")?.textContent).toBe(g.fact);
      expect(visible(col.querySelector(".src"))).toBe(g.src);
    });
  });

  test("each competitor fact is the safe list's line, shortened, never a new claim", () => {
    for (const g of GAP.filter((x) => x.safe)) {
      // every content word of the fact (bar the board's light connectives) is in its safe-list line
      const light = new Set(["says", "its", "own", "runs", "on", "asks", "builds", "a", "and", "for", "your"]);
      const safe = g.safe!.toLowerCase();
      for (const w of g.fact.toLowerCase().replace(/[.,]/g, "").split(" ")) if (!light.has(w)) expect(safe).toContain(w);
    }
  });

  test("Orbit's phone on Today is a looping video in a frame, in the row under the strip, before the reviews; no canvas", () => {
    const section = renderBlock();
    // the row below the strip: the phone (Orbit's column) first, then the reviews (reading order = the phone layout's order)
    const row = section.querySelector(".gap3 + .row2")!;
    expect(row).not.toBeNull();
    expect([...row.children].map((e) => e.className)).toEqual(["vis", "reviews"]);
    const v = row.querySelector(".vis video") as HTMLVideoElement;
    expect(v.getAttribute("poster")).toBe("/case-studies/orbit/problem-today.jpg");
    expect([...v.querySelectorAll("source")].map((x) => x.getAttribute("src"))).toEqual(["/case-studies/orbit/problem-today.webm", "/case-studies/orbit/problem-today.mp4"]);
    expect(v.getAttribute("aria-label")).toMatch(/Today/);
    expect(section.querySelector("canvas, img")).toBeNull();
  });

  test("two real store reviews, quoted, with stars, name and date as recorded", () => {
    const section = renderBlock();
    const revs = [...section.querySelectorAll(".row2 .reviews figure.rev")] as HTMLElement[];
    expect(revs).toHaveLength(2);
    revs.forEach((rev, i) => {
      const r = REVIEWS[i];
      expect(rev.querySelector("q")?.textContent).toBe(r.quote);
      const stars = within(rev).getByRole("img", { name: `${r.stars} of 5 stars` });
      expect(stars.querySelectorAll(".on")).toHaveLength(r.stars);
      expect(stars.querySelectorAll(".off")).toHaveLength(5 - r.stars);
      expect(visible(rev.querySelector(".who .src"))).toBe(r.who);
    });
  });

  test("the story is Liam's own: no interview, no job, anywhere in the block", () => {
    const text = renderBlock().textContent ?? "";
    expect(text).not.toMatch(/interview/i);
    expect(text).not.toMatch(/\bjob\b/i);
  });

  test("every outside source is a link to it, opening in a new tab; Orbit's own line stays plain", () => {
    const section = renderBlock();
    const cols = within(section).getAllByRole("listitem").filter((li) => li.classList.contains("col"));
    cols.forEach((col, i) => {
      const a = col.querySelector(".src a");
      if (!GAP[i].href) { expect(a).toBeNull(); expect(col.querySelector(".src")?.tagName).toBe("P"); return; }
      expect(a?.getAttribute("href")).toBe(GAP[i].href);
      expect(a?.getAttribute("target")).toBe("_blank");
      expect(a?.getAttribute("rel")).toBe("noopener noreferrer");
      expect(within(col).getByRole("link").textContent).toMatch(/opens in a new tab$/);
    });
    const revs = [...section.querySelectorAll("figure.rev")] as HTMLElement[];
    revs.forEach((rev, i) => {
      const a = within(rev).getByRole("link");
      expect(a.getAttribute("href")).toBe(REVIEWS[i].href);
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toBe("noopener noreferrer");
      // honest: the app's page on the App Store, where the review lives (no link opens one review)
      expect(a.textContent).toBe(`${REVIEWS[i].app}, App Store: the app's store page, opens in a new tab`);
    });
    expect(within(section).getAllByRole("link")).toHaveLength(4);
  });

  test("no prices or percentages anywhere in the block", () => {
    const text = renderBlock().textContent ?? "";
    for (const bad of ["%", "£", "$", "€"]) expect(text).not.toContain(bad);
  });

  test("the K and D clip slots render nothing while their src is empty: no box, no words, no video", () => {
    const section = renderBlock();
    // the strip holds no clip yet (the only video in the block is Orbit's own loop, in the row below)
    expect(section.querySelector(".gap3 .slot, .gap3 .clip, .gap3 video")).toBeNull();
    expect(section.textContent).not.toMatch(/slot|clip/i);
    const { container } = render(<CompetitorClip clip={{ src: "", poster: "", label: "Knowunity" }} />);
    expect(container.innerHTML).toBe("");
  });

  test("once a clip has a src, it is a muted, looping, inline video with its poster", () => {
    const { container } = render(<CompetitorClip clip={{ src: "/x/k.mp4", poster: "/x/k.jpg", label: "Knowunity's study plan" }} />);
    const v = container.querySelector("video")!;
    expect(v).not.toBeNull();
    expect(v.muted).toBe(true);
    expect(v.loop).toBe(true);
    expect(v.hasAttribute("playsinline")).toBe(true);
    expect(v.getAttribute("poster")).toBe("/x/k.jpg");
    expect(v.getAttribute("aria-label")).toBe("Knowunity's study plan");
  });

  test("text budget: at most 60 of Liam's own words (titles, sources and review quotes not counted)", () => {
    const section = renderBlock().cloneNode(true) as HTMLElement;
    section.querySelectorAll("h2, .src, figure.rev").forEach((e) => e.remove());
    const texts: string[] = [];
    const walk = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) texts.push(walk.currentNode.textContent ?? "");
    const n = words(texts.join(" "));
    expect(n).toBeGreaterThan(40);   // the story and the three facts are all there
    expect(n).toBeLessThanOrEqual(60);
  });
});
