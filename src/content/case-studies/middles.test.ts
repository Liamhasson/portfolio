import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";

/** The frame order: problem, signature, supporting. Eventread adds its design system as a second supporting block
    (Liam, 2026-10-11: its own section, replacing challenge 03). */
const MIDDLES: Record<string, [string, string][]> = {
  eventread: [["problem", "Problem"], ["signature", "Solution"], ["supporting", "How it works"], ["supporting", "Design system"]],
  // 22 Dec 2026: told as one learner's journey on a phone (Liam: "the best designed parts ... and also my reasonings")
  orbit: [["problem", "Problem"], ["signature", "Solution"], ["supporting", "Design system"]],
  // 30 Dec 2026: the context, then the finished site, then how it got there (Liam: the work comes early)
  cyvore: [["problem", "Problem"], ["signature", "Solution"], ["supporting", "Process"]],
  pulse: [["problem", "Problem"], ["signature", "Solution"]],   // (How it works follows the Challenges: pulse.entry.ts)
  // 31 Dec 2026: the product right after the Solution
  "nordic-logic": [["problem", "Problem"], ["signature", "Solution"], ["supporting", "Dashboard"], ["supporting", "How it works"], ["supporting", "Brand"]],
  // the brand book as its middle (spec 2026-10-20 §3)
  "marni-came": [["problem", "Problem"], ["supporting", "Strategy"], ["signature", "Solution"], ["supporting", "Identity"], ["supporting", "Imagery"], ["supporting", "Applications"], ["supporting", "Website"]],
};

test.each(Object.keys(MIDDLES))("%s middle blocks follow the frame order", (slug) => {
  const source = readFileSync(path.join(__dirname, `${slug}.mdx`), "utf8");
  const kinds = [...source.matchAll(/kind="([^"]+)"/g)].map((m) => m[1]);
  const titles = [...source.matchAll(/title="([^"]+)"/g)].map((m) => m[1]);
  expect(kinds.map((k, i) => [k, titles[i]])).toEqual(MIDDLES[slug]);
});
