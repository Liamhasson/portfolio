import { expect, test } from "@playwright/test";

const loop = [
  ["cyvore-new", "Orbit", "orbit", "and a world of its own."],
  ["orbit", "Nordic Logic", "nordic-logic", "Built for one date in their calendar."],
  ["eventread", "Cyvore", "cyvore", "The Danger Score."],
  ["cyvore", "Marni Came", "marni-came", "One story, told in one screen."],
  ["marni-came", "Pulse", "pulse", "on purpose."],
  ["pulse", "Cyvore · New website", "cyvore-new", "Goal-based onboarding."],
  ["nordic-logic", "Eventread", "eventread", "Built for the sceptic."],
] as const;

for (const [slug, next, nextSlug, signature] of loop) {
  test(`/${slug} has the full frame`, async ({ page }) => {
    await page.goto(`/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("definition").first()).toBeVisible();
    await expect(page.getByRole("region", { name: "Solution" })).toContainText(signature);
    await expect(page.getByRole("region", { name: slug === "cyvore-new" ? "Challenge" : "Challenges" })).toBeVisible();
    await expect(page.getByRole("region", { name: ["orbit", "cyvore-new"].includes(slug) ? "Outcome" : "Impact" })).toBeVisible();   // the two newest name it Outcome
    await page.getByRole("link", { name: `Next project: ${next}` }).click();
    await expect(page).toHaveURL(new RegExp(`/${nextSlug}$`));
  });
}

// Orbit's Character on a phone (390 × 844, touch), round 10 (Liam, 8 Dec 2026): the 12 tiles gave way to Orbit live, his
// own character page in a frame. Left alone he goes through his moods; a finger on him still scrolls the page, and a tap
// on a mood is his.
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

  test("no frame far below the first view; left alone he moves on from Calm by himself", async ({ page }) => {
    await page.goto("/orbit");
    await expect(page.locator(".live-frame iframe")).toHaveCount(0);
    const { live } = await openLive(page);
    await expect(live.locator('.pill[data-mood="calm"]')).toHaveAttribute("aria-pressed", "true");
    await expect(live.locator('.pill[data-mood="search"]')).toHaveAttribute("aria-pressed", "true", { timeout: 8_000 });
  });

  test("a vertical swipe over Orbit scrolls the page", async ({ page }) => {
    const { frame } = await openLive(page);
    await page.evaluate(() => document.querySelector(".live-frame")!.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(300);
    const box = (await frame.boundingBox())!;
    const x = box.x + box.width / 2, y = box.y + box.height * 0.2;   // over Orbit, above the pills
    const embed = page.frames().find((f) => f.url().includes("character.html"))!;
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
    await page.waitForTimeout(5_000);                                   // longer than a mood lasts when he plays alone
    await expect(proud).toHaveAttribute("aria-pressed", "true");
  });
});
