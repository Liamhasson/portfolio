import { expect, test } from "@playwright/test";

const loop = [
  ["orbit", "Nordic Logic", "nordic-logic", "Built for one date in her calendar."],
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
