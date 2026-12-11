import fs from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { AV1_LEVEL, ORBIT_PROBLEM_CLIPS, ORBIT_PROBLEM_CUES } from "@/content/case-studies/orbit-media";
import { OrbitProblem, PROBLEM_APPS } from "./problem";

/* Competitor analysis, reframed 11 Dec 2026 (Liam: compare Orbit with the apps people actually use for these tests).
   The research is products/orbit/work/researcher/competitors-reframe-2026-12-11.md. Knowunity is Liam's own recording of
   5 Dec 2026, each line exactly what its moment shows (checked frame by frame: "You get 1 free whiteboard question every
   5 days"; the board drawn with no question for the learner; "Test about this" typed, then "You've used your free
   whiteboard questions"). Every review is word for word. */
const APPS = [
  { name: "Knowunity", why: "An AI study app with SAT mocks.",
    lines: ["One free board every 5 days.", "It draws and asks nothing.", "Asking for a quiz hits the paywall."],
    source: "Knowunity · one class, recorded 5 Dec 2026", href: "https://apps.apple.com/us/app/id1484296272",
    review: { quote: "now everything is behind a paywall and the ai is very inaccurate I dont use it anymore",
      stars: "3 of 5 stars", who: "23 Oct 2026 · Knowunity, App Store", href: "https://apps.apple.com/us/app/id1484296272" } },
] as const;
const OFFICIAL = {
  why: "The one GOV.UK points to.",
  line: "20 of its latest 50 reviews say the real test didn't match.",
  quote: "5 out of the +400 multiple choice questions are in the real test.",
  who: "MsolHK · 8 Sep 2026 · Official Life in the UK Test, App Store",
  shot: "/case-studies/orbit/problem/official-store.webp",
  store: "https://apps.apple.com/gb/app/id632064672",
  gov: "https://www.gov.uk/life-in-the-uk-test",
};
const BANK = {
  why: "The biggest is rated 4.8 by 20,000 people.",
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
  const { container } = render(<OrbitProblem kind="problem" title="Competitor analysis" />);
  return container.querySelector("section")!;
}

describe("Orbit Problem", () => {
  test("Competitor analysis (Liam, 8 Dec 2026; reframed 11 Dec): one number for each test first, then its title, no statement", () => {
    const section = renderBlock();
    expect(screen.getByRole("region", { name: "Competitor analysis" })).toBe(section);
    expect(section.dataset.block).toBe("problem");
    expect(section.querySelector(".statement, .pst-text")).toBeNull();
    expect(section.textContent).not.toContain("People with a test date");
    expect([...section.querySelectorAll(".pr-stats .pr-n")].map((n) => n.textContent)).toEqual(["1 in 4", "6 in 10"]);
    // Liam, 11 Dec 2026: at least one number for each test, so Orbit reads as made for many tests
    expect([...section.querySelectorAll(".pr-stats .pr-l")].map((l) => l.textContent)).toEqual(["Life in the UK tests are failed.", "SAT takers miss a college-ready score."]);
    expect(section.textContent).not.toMatch(/Duolingo/);
    // between the statement and the competitor analysis: the numbers come before the title and the apps
    const stats = section.querySelector(".pr-stats")!, title = section.querySelector("h2")!, row = section.querySelector(".pr-row")!;
    expect(section.querySelector(".g12")!.firstElementChild).toBe(stats);
    expect(stats.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(title.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test("three columns in order: the official app, question-bank apps, Knowunity; each says in one line why it's here", () => {
    const cols = [...renderBlock().querySelectorAll(".pr-row > .pr-col")];
    expect(cols.map((c) => c.querySelector("h3")?.textContent)).toEqual(["The official app", "Question-bank apps", "Knowunity"]);
    expect(cols.map((c) => c.querySelector("h3 + .pr-why")?.textContent)).toEqual([OFFICIAL.why, BANK.why, APPS[0].why]);
  });

  test("the official app: its own store image (no recording, Liam won't buy it), whole, with alt text; the file exists", () => {
    const col = renderBlock().querySelector(".pr-row > .pr-col.official") as HTMLElement;
    const img = col.querySelector(".pr-app > img.pr-shot") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe(OFFICIAL.shot);
    expect(img.getAttribute("alt")).toMatch(/App Store image: \+400 practice questions/);
    expect([img.getAttribute("width"), img.getAttribute("height")]).toEqual(["720", "1280"]);
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(fs.existsSync(pub(OFFICIAL.shot))).toBe(true);
    expect(col.querySelector("video")).toBeNull();
  });

  test("the official app: its 50 latest reviews as dots, 20 lit, read out as one picture; one quoted; GOV.UK and the store linked", () => {
    const col = renderBlock().querySelector(".pr-row > .pr-col.official") as HTMLElement;
    const dots = within(col).getByRole("img", { name: "20 of 50 reviews" });
    expect(dots.querySelectorAll("span")).toHaveLength(50);
    expect(dots.querySelectorAll("span.on")).toHaveLength(20);
    expect(col.querySelector(".pr-dl")?.textContent).toBe(OFFICIAL.line);
    const rev = col.querySelector("figure.rev")!;
    expect(rev.querySelector("q")?.textContent).toBe(OFFICIAL.quote);
    within(rev as HTMLElement).getByRole("img", { name: "1 of 5 stars" });
    expect(visible(rev.querySelector(".who .src"))).toBe(OFFICIAL.who);
    const links = [...col.querySelectorAll(":scope > .src a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual([OFFICIAL.gov, OFFICIAL.store]);
    for (const a of links) expect(a.getAttribute("target")).toBe("_blank");
    expect(col.querySelector("video")).toBeNull();
  });

  test("each app: its recording with its three lines, verbatim, and its source linking to its store page", () => {
    const cols = [...renderBlock().querySelectorAll(".pr-row > .pr-col.app")];
    expect(PROBLEM_APPS.map((a) => a.lines)).toEqual(APPS.map((a) => a.lines));
    cols.forEach((col, i) => {
      const a = APPS[i];
      expect([...col.querySelectorAll("ol.moments li")].map((li) => li.textContent)).toEqual(a.lines);
      expect(visible(col.querySelector(":scope > .src"))).toBe(a.source);
      const link = col.querySelector(":scope > .src a")!;
      expect(link.getAttribute("href")).toBe(a.href);
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      expect(link.textContent).toBe(`${a.source}: the app's store page, opens in a new tab`);
    });
  });

  test("each recording is a muted, looping, inline video with its poster, webm before mp4; files and cues exist", () => {
    const cols = [...renderBlock().querySelectorAll(".pr-row > .pr-col.app")];
    (["knowunity"] as const).forEach((id, i) => {
      const m = ORBIT_PROBLEM_CLIPS[id];
      const v = cols[i].querySelector(".pm-screen video") as HTMLVideoElement;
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

  test("the question-bank column is the real review, quoted, with its stars, name, date and store link", () => {
    const col = renderBlock().querySelector(".pr-row > .pr-col.bank") as HTMLElement;
    const rev = col.querySelector("figure.rev")!;
    expect(rev.querySelector("q")?.textContent).toBe(BANK.quote);
    const stars = within(rev as HTMLElement).getByRole("img", { name: "1 of 5 stars" });
    expect(stars.querySelectorAll(".on")).toHaveLength(1);
    expect(visible(rev.querySelector(".who .src"))).toBe(BANK.who);
    const a = within(rev as HTMLElement).getByRole("link");
    expect(a.getAttribute("href")).toBe(BANK.href);
    expect(a.getAttribute("target")).toBe("_blank");
    expect(col.querySelector("video")).toBeNull();
  });

  test("each app's recording is in the page's phone mockup, whole (the phone's full screen), with its store review", () => {
    const cols = [...renderBlock().querySelectorAll(".pr-row > .pr-col.app")];
    cols.forEach((col, i) => {
      const pm = col.querySelector(".pr-app > .pm") as HTMLElement;
      expect(pm.dataset.fit).toBe("full");
      expect(pm.querySelector(".pm-screen video")).not.toBeNull();
      const rev = col.querySelector(".pr-app > figure.rev.sm")!;
      const r = APPS[i].review;
      expect(rev.querySelector("q")?.textContent).toBe(r.quote);
      within(rev as HTMLElement).getByRole("img", { name: r.stars });
      expect(visible(rev.querySelector(".who .src"))).toBe(r.who);
      expect(within(rev as HTMLElement).getByRole("link").getAttribute("href")).toBe(r.href);
    });
  });

  test("nothing else: no story, no fact strip, no Orbit phone; three reviews, one recording, one store image, eight links in all", () => {
    const section = renderBlock();
    expect(section.querySelector(".story, .gap3, .row2, .vis, canvas")).toBeNull();
    expect([...section.querySelectorAll("img")].map((i) => i.className)).toEqual(["pr-shot"]);
    expect(section.querySelectorAll("figure.rev")).toHaveLength(3);
    expect(section.querySelectorAll("video")).toHaveLength(1);
    // two stats, the official app's two sources and its review, the bank's review, Knowunity's source and review
    expect(within(section).getAllByRole("link")).toHaveLength(8);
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
