import { expect, test } from "@playwright/test";

const loop = [
  ["orbit", "Nordic Logic", "nordic-logic", "Built for one date in their calendar."],
  ["eventread", "Cyvore", "cyvore", "The Danger Score."],
  ["cyvore", "Marni Came", "marni-came", "One story, told in one screen."],
  ["marni-came", "Pulse", "pulse", "on purpose."],
  ["pulse", "Orbit", "orbit", "Goal-based onboarding."],
  ["nordic-logic", "Eventread", "eventread", "Built for the sceptic."],
] as const;

for (const [slug, next, nextSlug, signature] of loop) {
  test(`/${slug} has the full frame`, async ({ page }) => {
    await page.goto(`/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("definition").first()).toBeVisible();
    await expect(page.getByRole("region", { name: "Solution" })).toContainText(signature);
    await expect(page.getByRole("region", { name: "Challenges" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Impact" })).toBeVisible();
    await page.getByRole("link", { name: `Next project: ${next}` }).click();
    await expect(page).toHaveURL(new RegExp(`/${nextSlug}$`));
  });
}

// Orbit's Character on a phone (390 × 844, touch), round 3: the live embed left the page (Open D). His moods move on
// their own when scrolled to, and a small link opens his character page, where a visitor plays with him.
test.describe("orbit: Character on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the moods play once on screen, each on its poster first", async ({ page }) => {
    await page.goto("/orbit");
    const first = page.locator(".moods .mood video").first();
    expect(await first.getAttribute("poster")).toBeNull();   // nothing fetched far below the first view
    await page.locator(".moods").scrollIntoViewIfNeeded();
    await expect(first).toHaveAttribute("poster", /poses\/calm\.jpg$/);
    await expect.poll(() => first.evaluate((v: HTMLVideoElement) => !v.paused && v.readyState >= 2), { timeout: 10_000 }).toBe(true);
  });

  test("Play with Orbit opens his character page in a new tab", async ({ page }) => {
    await page.goto("/orbit");
    const link = page.getByRole("link", { name: /Play with Orbit/ });
    await expect(link).toHaveAttribute("href", "/case-studies/orbit/app/character.html");
    await expect(link).toHaveAttribute("target", "_blank");
    const res = await page.request.get("/case-studies/orbit/app/character.html");
    expect(res.status()).toBe(200);
  });
});
