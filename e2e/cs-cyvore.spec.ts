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
    await expect(page.locator("article video")).toHaveCount(8);
    // every film and picture of the product whole, in its own proportions (Liam, 19 Dec 2026); the photo of someone using it is framed per screen
    const cropped = () => page.locator("article .v:not(.in-use) > :is(video, img)").evaluateAll((els) => els.flatMap((e) => {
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

test("the finished site comes right after the problem; Scan My SMS closes the page", async ({ page }) => {
  await page.goto(URL);
  const tops = [];
  for (const name of ["Problem", "Solution", "Process", "Challenge", "Outcome", "Scan My SMS"]) {
    tops.push((await page.getByRole("region", { name, exact: true }).boundingBox())!.y);
  }
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  expect(tops[1]).toBeLessThan(3 * 900);   // (it was screen 18)
  await expect(page.getByRole("region", { name: "The hardest decision" })).toHaveCount(0);
});

test("the three earlier versions scroll together, at once", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(URL);
  const films = page.locator(".trio video");
  await page.locator(".trio").evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect.poll(() => films.evaluateAll((els) => els.map((v) => !(v as HTMLVideoElement).paused && (v as HTMLVideoElement).currentTime > 0.2))).toEqual([true, true, true]);
  // one length, so they stay together
  const lengths = await films.evaluateAll((els) => els.map((v) => (v as HTMLVideoElement).duration));
  expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(0.05);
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
