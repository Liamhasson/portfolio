import { expect, test, type Page } from "@playwright/test";
import { STUDIES } from "./cs-helpers";

/** Over the project cards and on the case studies the nav and the name sit on glass, with no band behind the bar
    (Liam, 2026-12-26). */
type Read = { sel: string; contrast: number };
/** The text's worst contrast on its glass, with pure black or pure white behind it, by its own colours. */
const worst = (page: Page) => page.evaluate(() => {
  const nums = (c: string) => c.match(/[\d.]+/g)!.map(Number);
  const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const out: { sel: string; contrast: number }[] = [];
  for (const [sel, pseudo] of [[".sh-name", "::before"], [".sh-pill:not(.is-active)", undefined]] as const) {
    const el = document.querySelector<HTMLElement>(sel)!;
    if (!el.offsetWidth) continue;   // (phones: the burger instead of the pills)
    const [r, g, b, a = 1] = nums(getComputedStyle(el, pseudo).backgroundColor), text = lum(nums(getComputedStyle(el).color));
    for (const behind of [0, 255]) {
      const ground = lum([r, g, b].map((v) => v * a + behind * (1 - a)));
      out.push({ sel, contrast: (Math.max(text, ground) + .05) / (Math.min(text, ground) + .05) });
    }
  }
  return out;
});
const expectReadable = (all: Read[]) => { for (const r of all) expect(r.contrast, r.sel).toBeGreaterThan(4.5); };
const glass = (page: Page) => page.evaluate(() => document.documentElement.hasAttribute("data-nav-glass"));
const tone = (page: Page) => page.evaluate(() => document.documentElement.dataset.navTone);

for (const [name, viewport] of Object.entries({ desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } })) {
  test(`${name}: the glass is on over the projects, off over the story`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/#projects");
    await expect.poll(() => glass(page), { timeout: 20_000 }).toBe(true);
    await expect(async () => expectReadable(await worst(page))).toPass({ timeout: 5_000 });   // (its 320ms fade, once the landing has settled)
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

for (const slug of STUDIES) {
  test(`${slug}: glass on every chapter, readable over anything, and no band`, async ({ page }) => {
    await page.route(/\.(mp4|webm)(\?|$)/, (r) => r.abort());
    await page.goto(`/${slug}`);
    await expect.poll(() => tone(page)).toBeTruthy();
    await expect(page.locator(".sh-scrim")).toHaveCount(0);
    const seen = new Set<string>();
    const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y < h; y += 400) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
      await page.waitForTimeout(30);
      const ground = await page.evaluate(() => document.documentElement.style.getPropertyValue("--nav-ground"));
      if (seen.has(ground)) continue;
      seen.add(ground);
      await page.waitForTimeout(400);   // (the colours' 320ms fade)
      expect(await glass(page)).toBe(true);
      expectReadable(await worst(page));
    }
  });
}
