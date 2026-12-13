import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const SRC = join(process.cwd(), "src");

// Google sometimes answers with font links Turbopack can't read, and the Vercel build failed until a redeploy (2026-12-13)
test("no font comes from Google at build time: every one is a committed file (next/font/local)", () => {
  const files = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((f) => /\.(ts|tsx|css|mdx)$/.test(f) && !f.endsWith("fonts.test.ts"));
  const google = files.filter((f) => /["']next\/font\/google["']|fonts\.(googleapis|gstatic)\.com/.test(readFileSync(join(SRC, f), "utf8")));
  expect(google).toEqual([]);
});
