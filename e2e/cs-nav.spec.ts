import { expect, test, type Page } from "@playwright/test";

/** The site nav, as on the boards (Liam, 2026-10-11): light under the pointer, colours matched to what's behind it. */
const tone = (page: Page) => page.evaluate(() => document.documentElement.dataset.navTone);
const navVar = (page: Page, v: string) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), v);

test("over Eventread's paper the nav is light, over its navy band it turns dark", async ({ page }) => {
  await page.goto("/eventread");
  await expect.poll(() => tone(page)).toBe("light");
  expect(await navVar(page, "--nav-ink")).toBe("#1a1a2e");
  await page.evaluate(() => {
    const band = document.querySelector("article .f.navy")!.getBoundingClientRect();
    window.scrollTo(0, scrollY + band.top + 200); // the navy band under the nav
  });
  await expect.poll(() => tone(page)).toBe("dark");
});

test("Pulse's deep navy makes it dark, in Pulse's own colours; the home is dark in the site's", async ({ page }) => {
  await page.goto("/pulse");
  await expect.poll(() => tone(page)).toBe("dark");
  expect(await navVar(page, "--nav-canvas")).toBe("#eef3fa");
  await page.goto("/");
  await expect.poll(() => tone(page)).toBe("dark");
  expect(await navVar(page, "--nav-canvas")).toBe("#f7fafc");
});

test("the light follows the pointer inside a pill", async ({ page }) => {
  await page.goto("/cyvore");
  const pill = page.getByRole("link", { name: "Projects", exact: true });
  const box = (await pill.boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + box.height / 2);
  await page.mouse.move(box.x + 14, box.y + box.height / 2);
  await expect.poll(() => pill.evaluate((el) => el.style.getPropertyValue("--x"))).toBe("14px");
  await page.mouse.move(box.x + box.width - 10, box.y + box.height / 2, { steps: 4 });
  await expect.poll(() => pill.evaluate((el) => parseFloat(el.style.getPropertyValue("--x")))).toBeGreaterThan(box.width - 14);
});

test("About and Contact go nowhere yet", async ({ page }) => {
  await page.goto("/pulse");
  const url = page.url();
  // marked aria-disabled, so Playwright won't click it unforced; a visitor still can, and nothing happens
  await page.getByRole("button", { name: "About, coming soon" }).click({ force: true });
  await page.getByRole("button", { name: "Contact, coming soon" }).click({ force: true });
  await page.waitForTimeout(300);
  expect(page.url()).toBe(url);
});

test("on a case study Projects is the filled pill, and Back goes to the projects index", async ({ page }) => {
  await page.goto("/eventread");
  const projects = (await page.getByRole("link", { name: "Projects", exact: true }).boundingBox())!;
  await expect.poll(() => page.evaluate(() => document.querySelector(".sh-nav .hl")!.classList.contains("on"))).toBe(true);
  const left = await page.evaluate(() => document.querySelector(".sh-nav .hl i")!.getBoundingClientRect().left);
  expect(Math.abs(left - projects.x)).toBeLessThan(1.5);
  await expect(page.getByRole("link", { name: "Back to projects" })).toHaveAttribute("href", "/#projects");
});

test("keyboard focus shows the outline", async ({ page }) => {
  await page.goto("/cyvore");
  await page.getByRole("link", { name: "Projects", exact: true }).focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => { const s = getComputedStyle(document.activeElement!); return `${s.outlineStyle} ${s.outlineWidth}`; });
  expect(outline).toBe("solid 2px");
});

test("the Back button stays put while the page scrolls", async ({ page }) => {
  await page.goto("/eventread");
  const top = () => page.evaluate(() => Math.round(document.querySelector(".sh-back")!.getBoundingClientRect().top));
  await page.waitForTimeout(900); // the entrance (rise 8px, 600ms) has settled
  const before = await top();
  await page.evaluate(() => window.scrollTo(0, 2000));
  await page.waitForTimeout(200);
  expect(await top()).toBe(before);
});

/** The nav keeps one look all the way down a study; it changes only where a chapter as wide as the page has another
    colour, never for a button, a card or a film passing under it (Liam, 2026-12-23). */
const CHAPTERS: Record<string, string[]> = {
  orbit: ["dark"], "marni-came": ["dark"], pulse: ["dark"],
  eventread: ["light", "dark", "light"], "nordic-logic": ["light", "dark", "light"], cyvore: ["light", "dark", "light"],
};
for (const [slug, chapters] of Object.entries(CHAPTERS)) {
  test(`${slug}: the nav changes only with the page's own chapters`, async ({ page }) => {
    await page.route(/\.(mp4|webm)(\?|$)/, (r) => r.abort());   // (the films don't matter here, and decoding them is slow)
    await page.goto(`/${slug}`);
    await expect.poll(() => tone(page)).toBe(chapters[0]);
    const { tones, strays } = await page.evaluate(async () => {
      const root = document.documentElement, tones: string[] = [], strays = new Set<string>();
      const pages = new Set([...document.querySelectorAll<HTMLElement>("article.cs, article.cs .f")]
        .filter((e) => e.getBoundingClientRect().width >= root.clientWidth - 1)
        .map((e) => getComputedStyle(e).backgroundColor.match(/\d+/g)!.slice(0, 3).join(" ")));
      for (let y = 0; y < root.scrollHeight - innerHeight; y += 40) {
        window.scrollTo({ top: y, behavior: "instant" });
        await new Promise(requestAnimationFrame);
        await new Promise((r) => setTimeout(r));
        if (tones.at(-1) !== root.dataset.navTone) tones.push(root.dataset.navTone!);
        const ground = root.style.getPropertyValue("--nav-ground");
        if (!pages.has(ground)) strays.add(ground);
      }
      return { tones, strays: [...strays] };
    });
    expect(strays).toEqual([]);
    expect(tones).toEqual(chapters);
  });
}

test("Back stays on a study entered from the home page: the home's own styles never reach it (Liam, 2026-12-31)", async ({ page }) => {
  await page.goto("/");
  const link = page.locator('a[href="/eventread"]').first();
  await link.waitFor({ state: "attached" });
  await link.evaluate((a: HTMLAnchorElement) => a.click());   // (the site's own way in, so the home's styles stay loaded)
  await page.waitForURL("**/eventread");
  const back = page.getByRole("link", { name: "Back to projects" });
  await expect(back).toBeVisible();
  await page.waitForTimeout(1200);   // past its entrance
  expect(await back.evaluate((el) => [getComputedStyle(el).opacity, getComputedStyle(el).position])).toEqual(["1", "fixed"]);
});
