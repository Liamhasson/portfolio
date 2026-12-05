import fs from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { AV1_LEVEL, ORBIT_PROBLEM_CLIPS, ORBIT_PROBLEM_CUES } from "@/content/case-studies/orbit-media";
import { OrbitProblem, PROBLEM_APPS, PROBLEM_LINE } from "./problem";

/* Problem, merged (docs/superpowers/specs/2026-12-06-orbit-round-3-design.md §3): the line, then three kinds of study
   app. Duolingo and Knowunity are Liam's own recordings of 5 Dec 2026, each line exactly what its moment shows (checked
   frame by frame: matching pairs 5.3 to 90.5 s; the Super pitch 138 to 155.5 s; "Let's commit to learning with a Streak
   Goal!" with gem prizes; "You get 1 free whiteboard question every 5 days"; the board drawn with no question for the
   learner; "Test about this" typed, then "You've used your free whiteboard questions"). The third column is a real
   store review (evidence.md, word for word). */
const APPS = [
  { name: "Duolingo", lines: ["85 seconds of matching word pairs.", "17 seconds selling Super.", "A streak goal that pays in gems."],
    source: "Duolingo · one lesson, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id570060128" },
  { name: "Knowunity", lines: ["One free board every 5 days.", "It draws and asks nothing.", "Asking for a quiz hits the paywall."],
    source: "Knowunity · one class, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id1484296272" },
] as const;
const REVIEW = {
  quote: "Went through over 400 questions on here just to barely see any in the actual test.",
  who: "Sasco876 · 12 Dec 2024 · Life in the UK - 2026, App Store",   // the app as evidence.md names it (a hyphen)
  href: "https://apps.apple.com/gb/app/id1556292798",
};

const pub = (p: string) => path.join(process.cwd(), "public", p);

/** What a sighted reader sees: the text, without the links' words for screen readers (.vh). */
function visible(el: Element | null) {
  const c = el!.cloneNode(true) as Element;
  c.querySelectorAll(".vh").forEach((e) => e.remove());
  return c.textContent;
}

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

  test("three columns in order: Duolingo, Knowunity, test-prep apps", () => {
    const cols = [...renderBlock().querySelectorAll(".pr-row > .pr-col")];
    expect(cols.map((c) => c.querySelector("h3")?.textContent)).toEqual(["Duolingo", "Knowunity", "Test-prep apps"]);
  });

  test("each app: its recording with its three lines, verbatim, and its source linking to its store page", () => {
    const cols = [...renderBlock().querySelectorAll(".pr-row > .pr-col")].slice(0, 2);
    expect(PROBLEM_APPS.map((a) => a.lines)).toEqual(APPS.map((a) => a.lines));
    cols.forEach((col, i) => {
      const a = APPS[i];
      expect([...col.querySelectorAll("ol.moments li")].map((li) => li.textContent)).toEqual(a.lines);
      expect(visible(col.querySelector(".src"))).toBe(a.source);
      const link = col.querySelector(".src a")!;
      expect(link.getAttribute("href")).toBe(a.href);
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      expect(link.textContent).toBe(`${a.source}: the app's store page, opens in a new tab`);
    });
  });

  test("each recording is a muted, looping, inline video with its poster, webm before mp4; files and cues exist", () => {
    const cols = [...renderBlock().querySelectorAll(".pr-row > .pr-col")].slice(0, 2);
    (["duolingo", "knowunity"] as const).forEach((id, i) => {
      const m = ORBIT_PROBLEM_CLIPS[id];
      const v = cols[i].querySelector(".screen video") as HTMLVideoElement;
      expect(v.muted).toBe(true);
      expect(v.loop).toBe(true);
      expect(v.hasAttribute("playsinline")).toBe(true);
      expect(v.getAttribute("poster")).toBe(m.poster);
      expect(v.getAttribute("aria-label")).toBe(m.alt);
      expect(v.dataset.src).toBe(m.src);
      expect(v.dataset.webm).toBe(m.src.replace(/\.mp4$/, ".webm"));
      for (const f of [m.src, m.poster!, m.src.replace(/\.mp4$/, ".webm")]) expect(fs.existsSync(pub(f)), f).toBe(true);
      // the cues: one span per line, in order, inside the loop, each with a ring on the screen
      const c = ORBIT_PROBLEM_CUES[id];
      expect(c.lines.map((l) => l.n)).toEqual([1, 2, 3]);
      for (const l of c.lines) {
        expect(l.from).toBeGreaterThanOrEqual(0);
        expect(l.to).toBeLessThanOrEqual(c.duration + 1e-6);
        expect(l.rings.length).toBeGreaterThan(0);
        for (const r of l.rings) expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= 1 && r.y + r.h <= 1).toBe(true);
      }
      expect(c.duration).toBeGreaterThan(15);
      expect(c.duration).toBeLessThan(30);
    });
  });

  test("the test-prep column is the real review, quoted, with its stars, name, date and store link", () => {
    const col = renderBlock().querySelectorAll(".pr-row > .pr-col")[2] as HTMLElement;
    const rev = col.querySelector("figure.rev")!;
    expect(rev.querySelector("q")?.textContent).toBe(REVIEW.quote);
    const stars = within(rev as HTMLElement).getByRole("img", { name: "1 of 5 stars" });
    expect(stars.querySelectorAll(".on")).toHaveLength(1);
    expect(visible(rev.querySelector(".who .src"))).toBe(REVIEW.who);
    const a = within(rev as HTMLElement).getByRole("link");
    expect(a.getAttribute("href")).toBe(REVIEW.href);
    expect(a.getAttribute("target")).toBe("_blank");
    expect(col.querySelector("video")).toBeNull();
  });

  test("nothing else: no story, no fact strip, no Orbit phone, no second review; three links in all", () => {
    const section = renderBlock();
    expect(section.querySelector(".story, .gap3, .row2, .vis, canvas, img")).toBeNull();
    expect(section.querySelectorAll("figure.rev")).toHaveLength(1);
    expect(section.querySelectorAll("video")).toHaveLength(2);
    expect(within(section).getAllByRole("link")).toHaveLength(3);
    expect(section.textContent).not.toMatch(/Orbit|remake/);
  });

  test("the learner is never she or her; no prices or percentages", () => {
    const text = renderBlock().textContent ?? "";
    expect(text).not.toMatch(/\b(she|her)\b/i);
    for (const bad of ["%", "£", "$", "€"]) expect(text).not.toContain(bad);
  });

  test("the loops' AV1 twins hold the codec their type declares", () => {
    for (const m of Object.values(ORBIT_PROBLEM_CLIPS)) {
      const b = fs.readFileSync(pub(m.src.replace(/\.mp4$/, ".webm")));
      const c = b.indexOf(Buffer.from([0x63, 0xa2])) + 3;   // CodecPrivate: the av1C record
      expect(b[c]).toBe(0x81);
      expect(b[c + 1] & 0x1f).toBe(AV1_LEVEL.loops);
    }
  });
});
