import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";

/** The frame order: problem, signature, supporting. Eventread adds its design system as a second supporting block
    (Liam, 2026-10-11: its own section, replacing challenge 03). */
const MIDDLES: Record<string, [string, string][]> = {
  eventread: [["problem", "Problem"], ["signature", "Solution"], ["supporting", "How it works"], ["supporting", "Design system"]],
  cyvore: [["problem", "Problem"], ["signature", "Solution"], ["supporting", "How it works"]],
  // Problem built (Task 6); placeholders until the later tasks build the rest (Solution, Character, Personalization, How it was built; round 4: Personalization replaced Business)
  // 8 Dec 2026: the problem statement on a screen of its own (its title is for screen readers only), then Competitor analysis
  orbit: [["problem", "Problem statement"], ["problem", "Competitor analysis"], ["signature", "Solution"], ["supporting", "Character"], ["supporting", "Personalization"], ["supporting", "How it was built"]],
  // 18 Dec 2026: the problem, the site Cyvore had, the research, the versions; the Solution follows the Challenges (its entry)
  "cyvore-new": [["problem", "Problem statement"], ["problem", "The site Cyvore had"], ["supporting", "Research"], ["supporting", "Process"]],
  pulse: [["problem", "Problem"], ["signature", "Solution"], ["supporting", "How it works"]],
  "nordic-logic": [["problem", "Problem"], ["signature", "Solution"], ["supporting", "How it works"], ["supporting", "Brand"], ["supporting", "Dashboard"]],
  // the brand book as its middle (spec 2026-10-20 §3)
  "marni-came": [["problem", "Problem"], ["supporting", "Strategy"], ["signature", "Solution"], ["supporting", "Identity"], ["supporting", "Imagery"], ["supporting", "Applications"], ["supporting", "Website"]],
};

test.each(Object.keys(MIDDLES))("%s middle blocks follow the frame order", (slug) => {
  const source = readFileSync(path.join(__dirname, `${slug}.mdx`), "utf8");
  const kinds = [...source.matchAll(/kind="([^"]+)"/g)].map((m) => m[1]);
  const titles = [...source.matchAll(/title="([^"]+)"/g)].map((m) => m[1]);
  expect(kinds.map((k, i) => [k, titles[i]])).toEqual(MIDDLES[slug]);
});
