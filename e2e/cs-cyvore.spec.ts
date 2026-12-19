import { expect, test, type Page } from "@playwright/test";
import { collectConsoleErrors, expectNoSeriousA11y } from "./cs-helpers";

/** Cyvore. */
const URL = "/cyvore";

async function scrollThrough(page: Page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 500) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(90); }
}

for (const [name, width, height] of [["desktop", 1440, 900], ["phone", 390, 844], ["tablet", 820, 1180]] as const) {
  test(`${name}: no errors, no glow, no sideways scroll, every picture loads`, async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.setViewportSize({ width, height });
    await page.goto(URL);
    await scrollThrough(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect.poll(() => page.locator("article img").evaluateAll((els) => els.filter((e) => !(e as HTMLImageElement).naturalWidth).length)).toBe(0);
    await expect(page.locator("article video")).toHaveCount(12);
    // every film and picture whole, in its own proportions (Liam, 19 Dec 2026)
    const cropped = () => page.locator("article :is(.v, .or-frame) > :is(video, img)").evaluateAll((els) => els.flatMap((e) => {
      const [w, h] = e instanceof HTMLVideoElement ? [e.videoWidth, e.videoHeight] : [(e as HTMLImageElement).naturalWidth, (e as HTMLImageElement).naturalHeight];
      const r = e.getBoundingClientRect(), f = e.parentElement!.getBoundingClientRect();
      const whole = w > 0 && Math.abs(w / h / (r.width / r.height) - 1) < 0.01 && r.right <= f.right + 1 && r.bottom <= f.bottom + 1;
      return whole ? [] : [e.getAttribute("src") ?? e.outerHTML.slice(0, 80)];
    }));
    await expect.poll(cropped, { timeout: 15000 }).toEqual([]);
    const blurred = await page.evaluate(() => [...document.querySelectorAll("article *")].filter((el) => {
      const s = getComputedStyle(el);
      return s.textShadow !== "none" || s.boxShadow.split(/,(?![^(]*\))/).some((sh) => parseFloat((sh.match(/(-?\d*\.?\d+)px/g) ?? [])[2] ?? "0") > 0);
    }).length);
    expect(blurred).toBe(0);
    await expectNoSeriousA11y(page);
    expect(errors).toEqual([]);
  });
}

test("the story runs forward: problem, the old site, research, process, challenges, solution, outcome, Scan My SMS", async ({ page }) => {
  await page.goto(URL);
  const tops = [];
  for (const el of [
    page.getByRole("region", { name: "Problem statement" }), page.getByRole("region", { name: "The site Cyvore had" }),
    page.getByRole("region", { name: "Research" }), page.getByRole("region", { name: "Process" }), page.getByRole("region", { name: "Challenge" }),
    page.getByRole("region", { name: "What the call settled" }), page.getByRole("region", { name: "Solution" }),
    page.getByRole("region", { name: "Outcome" }), page.getByRole("region", { name: "Scan My SMS" }),
  ]) tops.push((await el.boundingBox())!.y);
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
});

test("the statement's key words light in turn, and are all lit under reduced motion", async ({ page }) => {
  await page.goto(URL);
  const last = page.locator(".pst b").last();
  const colour = () => last.evaluate((el) => getComputedStyle(el).color);
  const dim = await colour();
  await page.locator(".pst").evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY));
  await expect.poll(colour).not.toBe(dim);
  const lit = await colour();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(URL);
  expect(await colour()).toBe(lit);
});

test("each version says why it made way for the next, and the Solution says what it kept", async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator(".why b")).toHaveText(["The cat I was given wasn't memorable enough.", "Then I simplified him.", "A strong site, but the mascot needed more personality.", "Memorable, but too much.", "The structure held. The look didn't."]);
  await expect(page.getByRole("region", { name: "Solution" })).toContainText("Something from every version.");
  const solution = page.getByRole("region", { name: "Solution" });
  await expect(solution.locator("h4")).toHaveText(["Back to pixel design.", "The assets, as they arrived.", "Pixel art, and a world of its own.", "Pixels for the world, not the interface.", "One office."]);
  await expect(solution.locator("video")).toHaveCount(3);
});

test("reduced motion: stills, no film plays", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(URL);
  await scrollThrough(page);
  expect(await page.locator("article video").evaluateAll((els) => els.filter((v) => !(v as HTMLVideoElement).paused).length)).toBe(0);
});

test("the link preview is the approved homepage", async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/case-studies\/cyvore-new\/peek\.jpg$/);
});
