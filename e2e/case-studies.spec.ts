import { expect, test } from "@playwright/test";

const loop = [
  ["cyvore", "Eventread", "eventread", "still works like a normal website."],
  ["orbit", "Cyvore", "cyvore", "They teach Orbit, and put him right."],
  ["eventread", "Nordic Logic", "nordic-logic", "The Danger Score marks every competing show Safe, Threat or Critical."],
  ["marni-came", "Orbit", "orbit", "on purpose."],
  ["pulse", "Marni Came", "marni-came", "Set a goal, and leave with your first workout booked."],
  ["nordic-logic", "Pulse", "pulse", "It sells what a buyer can check."],
] as const;

for (const [slug, next, nextSlug, signature] of loop) {
  test(`/${slug} has the full frame`, async ({ page }) => {
    await page.goto(`/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("definition").first()).toBeVisible();
    await expect(page.getByRole("region", { name: "Solution" })).toContainText(signature);
    await expect(page.getByRole("region", { name: slug === "cyvore" ? "Challenge" : "Challenges" })).toBeVisible();
    await expect(page.getByRole("region", { name: slug === "marni-came" ? "Impact" : "Outcome" })).toBeVisible();   // one name everywhere (31 Dec 2026); the band has numbers to report
    await page.getByRole("link", { name: `Next project: ${next}` }).click();
    await expect(page).toHaveURL(new RegExp(`/${nextSlug}$`));
  });
}

// Orbit's Character on a phone (390 × 844, touch), round 10 (Liam, 8 Dec 2026): the 12 tiles gave way to Orbit live, his
// own lab in a frame. He waits for a tap (Liam, 23 Dec 2026), a finger on him still scrolls the page, and every button is in
// view.
test.describe("orbit: live Orbit on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  const openLive = async (page: import("@playwright/test").Page) => {
    await page.goto("/orbit");
    const frame = page.locator(".live-frame");
    await frame.scrollIntoViewIfNeeded();
    await expect(page.locator(".live-frame iframe")).toBeAttached();
    const live = page.frameLocator(".live-frame iframe");
    await expect(live.locator('.pill[data-mood="proud"]')).toBeVisible();
    return { frame, live };
  };

  test("no frame far below the first view; left alone he waits at Calm, and every button is inside the frame", async ({ page }) => {
    await page.goto("/orbit");
    await expect(page.locator(".live-frame iframe")).toHaveCount(0);
    const { frame, live } = await openLive(page);
    await expect(live.locator(".pill")).toHaveCount(16);
    const box = (await frame.boundingBox())!;
    for (const b of await live.locator(".pill").all()) {
      const r = (await b.boundingBox())!;
      expect(r.x, await b.innerText()).toBeGreaterThanOrEqual(box.x);
      expect(r.x + r.width).toBeLessThanOrEqual(box.x + box.width);
      expect(r.y).toBeGreaterThan(box.y + box.height * 0.3);
      expect(r.y + r.height).toBeLessThanOrEqual(box.y + box.height);
    }
    await page.waitForTimeout(5_000);
    await expect(live.locator('.pill[data-mood="calm"]')).toHaveAttribute("aria-pressed", "true");
  });

  test("a vertical swipe over Orbit scrolls the page", async ({ page }) => {
    const { frame } = await openLive(page);
    await page.evaluate(() => document.querySelector(".live-frame")!.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(300);
    const box = (await frame.boundingBox())!;
    const x = box.x + box.width / 2, y = box.y + box.height * 0.2;   // over Orbit, above the pills
    const embed = page.frames().find((f) => f.url().includes("lab/orbit.html"))!;
    await expect.poll(() => embed.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY)).toBe("auto");
    const before = await page.evaluate(() => scrollY);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", ty?: number) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: ty === undefined ? [] : [{ x, y: ty }] });
    await touch("touchStart", y);
    for (let i = 1; i <= 12; i++) { await touch("touchMove", y - i * 20); await page.waitForTimeout(16); }
    await touch("touchEnd");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
  });

  test('tapping "Proud" presses it, and he stays there while the visitor plays', async ({ page }) => {
    const { live } = await openLive(page);
    const proud = live.locator('.pill[data-mood="proud"]');
    await proud.tap();
    await expect(proud).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(5_000);                                   // (he never moves on by himself)
    await expect(proud).toHaveAttribute("aria-pressed", "true");
  });
});

test("orbit: the pinned phone stops with the last solution, never over the design system", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/orbit");
  for (const past of [0, 300, 700]) {
    await page.evaluate((d) => { const r = document.querySelector(".system")!.getBoundingClientRect(); scrollTo({ top: r.top + scrollY - innerHeight + d, behavior: "instant" }); }, past);
    await expect.poll(() => page.evaluate(() => document.querySelector(".jr-phone")!.getBoundingClientRect().bottom - document.querySelector(".system")!.getBoundingClientRect().top)).toBeLessThanOrEqual(0);
  }
});

for (const [slug] of loop) for (const w of [1440, 768, 390]) {
  test(`${slug} at ${w}: the next card lies over the end of the last section, clear of what it says`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(`/${slug}`);
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await expect.poll(() => page.evaluate(() => {
      const nav = document.querySelector(".f.next")!, last = nav.previousElementSibling!, card = nav.querySelector("a")!.getBoundingClientRect();
      const end = last.getBoundingClientRect().bottom;
      const words = [...last.querySelectorAll("p, a, h2, h3")].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0);
      const low = Math.max(...words.map((r) => r.bottom));
      return { over: end - card.top > 60, clear: card.top - low >= 40, wide: Math.abs(card.width - document.documentElement.clientWidth) < 1 };
    })).toEqual({ over: true, clear: true, wide: true });
  });
}
