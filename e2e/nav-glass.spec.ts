import { expect, test, type Page } from "@playwright/test";

/** Over the project cards the nav and the name sit on dark glass, readable on any card (Liam, 2026-12-26). */
const L = `(c) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }`;
/** The worst case, a pure white card behind: the text's contrast on the glass, by its own colours (the blur can't darken white). */
const onWhite = (page: Page, sel: string, pseudo?: string) => page.evaluate(([s, p, lum]) => {
  const el = document.querySelector(s)!, L = eval(lum) as (c: number[]) => number;
  const nums = (c: string) => c.match(/[\d.]+/g)!.map(Number);
  const [r, g, b, a = 1] = nums(getComputedStyle(el, p || undefined).backgroundColor);
  const bg = [r, g, b].map((v) => v * a + 255 * (1 - a)), t = L(nums(getComputedStyle(el).color)), u = L(bg);
  return (Math.max(t, u) + .05) / (Math.min(t, u) + .05);
}, [sel, pseudo ?? "", L] as const);
const glass = (page: Page) => page.evaluate(() => document.documentElement.dataset.navGlass !== undefined);

for (const [name, viewport] of Object.entries({ desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } })) {
  test(`${name}: the glass is on over the projects, off over the story`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/#projects");
    await expect.poll(() => glass(page), { timeout: 20_000 }).toBe(true);
    await page.waitForTimeout(400);   // (its 320ms fade)
    expect(await onWhite(page, ".sh-name", "::before")).toBeGreaterThan(4.5);
    if (name === "desktop") expect(await onWhite(page, ".sh-pill:not(.is-active)")).toBeGreaterThan(4.5);
    // the name's pill ends just past the letters it shows, evenly on both sides
    const pad = await page.evaluate(() => {
      const n = document.querySelector<HTMLElement>(".sh-name")!, b = getComputedStyle(n, "::before"), box = n.getBoundingClientRect();
      const slot = document.querySelectorAll<HTMLElement>(".nm-slot")[10].getBoundingClientRect();
      return { left: -parseFloat(b.left), right: box.left + parseFloat(b.left) + parseFloat(b.width) - slot.right };
    });
    expect(Math.abs(pad.left - pad.right)).toBeLessThan(2);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect.poll(() => glass(page)).toBe(false);
  });
}

test("a case study keeps its own band, no glass", async ({ page }) => {
  await page.goto("/orbit");
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.navTone)).toBe("dark");
  expect(await glass(page)).toBe(false);
});
