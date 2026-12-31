import { expect, test } from "@playwright/test";
import { collectConsoleErrors, expectNoHorizontalScroll, expectNoSeriousA11y } from "./cs-helpers";

test("Eventread's middle tells its story: the lost night, the Danger Score, the product step by step, its two sources", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/eventread");
  const problem = page.getByRole("region", { name: "Problem" });
  await expect(problem).toContainText("fell on the same night as an arena show.");
  await expect(problem.getByRole("img", { name: /on stage/ })).toBeVisible();
  const solution = page.getByRole("region", { name: "Solution" });
  await expect(solution).toContainText("The Danger Score marks every competing show Safe, Threat or Critical.");
  for (const name of ["Muse - The Wow! Signal Europa Tour", "Horse Lords", "TAEMIN"]) await expect(solution.getByText(name).first()).toBeVisible();
  await expect(solution.locator(".calc.app:visible .row .badge")).toHaveText(["Critical", "Threat", "Safe"]);
  const how = page.getByRole("region", { name: "How it works" });
  await expect(how.getByRole("tab")).toHaveCount(4);
  await expect(how.getByRole("img", { name: /436 more were only on JamBase/ })).toBeVisible();
  expect(errors).toEqual([]);
  await expectNoSeriousA11y(page);
});

test("the step demo: a click or an arrow key picks a step and it stays; only that step can be reached", async ({ page }) => {
  await page.goto("/eventread");
  const how = page.getByRole("region", { name: "How it works" });
  await how.getByRole("tab", { name: /Follow the date/ }).click();
  await expect(how.getByRole("tab", { selected: true })).toHaveAccessibleName(/Follow the date/);
  await expect(how.getByRole("tabpanel")).toHaveCount(1);
  await expect(how.getByRole("tabpanel").getByRole("img")).toHaveAccessibleName(/Followed dates/);
  await page.keyboard.press("ArrowRight");
  await expect(how.getByRole("tab", { selected: true })).toHaveAccessibleName(/Plan a tour/);
  await expect(how.getByRole("tab", { selected: true })).toBeFocused();
  await expect(how.locator(".flow")).not.toHaveAttribute("data-auto", "true");
});

test("the step demo moves on by itself while it is on screen, and never under reduced motion", async ({ page }) => {
  await page.goto("/eventread");
  const how = page.getByRole("region", { name: "How it works" });
  await how.locator(".flow-stage").scrollIntoViewIfNeeded();
  await expect(how.getByRole("tab", { selected: true })).toHaveAccessibleName(/Search again/, { timeout: 12000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await how.locator(".flow-stage").scrollIntoViewIfNeeded();
  await expect(how.locator(".flow")).not.toHaveAttribute("data-auto", "true");
  await expect(how.getByRole("tab", { selected: true })).toHaveAccessibleName(/Save a search/);
});

test("Eventread's hero plays the search-to-calendar film, one film per layout", async ({ page }) => {
  for (const [width, height, want] of [[1440, 900, "hero-flow.mp4"], [820, 1180, "hero-flow.mp4"], [390, 844, "hero-flow-phone.mp4"]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/eventread");
    const playing = () => page.evaluate(() => [...document.querySelectorAll<HTMLVideoElement>("header video")].filter((v) => v.currentTime > 0 && !v.paused).map((v) => v.currentSrc.split("/").pop()));
    await expect.poll(playing).toEqual([want]);
    // the other layout's film is never fetched
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLVideoElement>("header video")].filter((v) => v.getAttribute("src")).length)).toBe(1);
  }
});

test("under reduced motion Eventread's hero is the calendar, still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/eventread");
  const img = page.locator("header .tray img");
  await expect(img).toBeVisible();
  expect(await img.evaluate((i: HTMLImageElement) => i.currentSrc)).toContain("hero-flow-still.jpg");
  await expect(page.locator("header video").first()).toBeHidden();
});

test("Eventread's videos are only fetched near the screen", async ({ page }) => {
  const mp4: string[] = [];
  page.on("request", (r) => { if (r.url().endsWith(".mp4")) mp4.push(r.url()); });
  await page.goto("/eventread");
  await page.waitForLoadState("networkidle");
  const walkthrough = () => mp4.filter((u) => u.includes("/flow-"));
  expect(walkthrough()).toEqual([]); // the walkthrough is far below the fold; the hero's film is on screen
  await page.getByRole("region", { name: "How it works" }).scrollIntoViewIfNeeded();
  await expect.poll(() => walkthrough().length).toBeGreaterThan(0);
});

test("Eventread at 390: the band runs edge to edge with the phone calculator, nothing scrolls sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/eventread");
  await expectNoHorizontalScroll(page);
  const band = page.getByRole("region", { name: "Solution" });
  const box = (await band.boundingBox())!;
  expect(box.x).toBeLessThanOrEqual(0.5);
  expect(box.width).toBeGreaterThanOrEqual(389);
  await expect(band.getByText("Cap", { exact: true }).first()).toBeVisible(); // the phone variant's short labels
  await expectNoSeriousA11y(page);
});

test("the walkthrough's recordings fill their crops as on the board (the site's base styles don't cap them)", async ({ page }) => {
  await page.goto("/eventread");
  const crops = await page.evaluate(() => [...document.querySelectorAll(".crop")].map((c) => {
    const v = c.querySelector("video")!;
    return { video: v.getBoundingClientRect().width, want: c.getBoundingClientRect().width * 1728 / Number(getComputedStyle(c).getPropertyValue("--w")) };
  }));
  expect(crops).toHaveLength(2);
  for (const c of crops) expect(Math.abs(c.video - c.want)).toBeLessThan(2);
});

test("on a phone the hero's film fills its tray", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/eventread");
  const r = await page.evaluate(() => {
    const tray = document.querySelector("header .tray")!.getBoundingClientRect(), v = document.querySelector("header .film-phone video")!.getBoundingClientRect();
    return { w: v.width / tray.width, shape: v.height / v.width };
  });
  expect(r.w).toBeGreaterThan(0.9);
  expect(r.shape).toBeCloseTo(1200 / 780, 1);
});

test("Eventread's design system is its own section: three references, the core components; challenge 03 folded in", async ({ page }) => {
  await page.goto("/eventread");
  const ds = page.getByRole("region", { name: "Design system" });
  await expect(ds).toContainText("Colour only ever means risk.");
  for (const from of ["From Vercel", "From Ramp", "From Cal.com"]) await expect(ds.getByText(from, { exact: true })).toBeVisible();
  for (const h of ["Type", "Colour", "Month view"]) await expect(ds.getByRole("heading", { level: 3, name: h, exact: true })).toBeVisible();
  await expect(ds.getByText("Core components", { exact: true })).toBeVisible();
  for (const c of ["Save tour", "Edit inputs", "Follow this date"]) await expect(ds.getByText(c, { exact: true })).toBeVisible();
  const challenges = page.getByRole("region", { name: "Challenges" });
  await expect(challenges.getByRole("heading", { level: 3 })).toHaveCount(2);
  const order = await page.evaluate(() => [...document.querySelectorAll("article.cs section h2")].map((h) => h.textContent));
  expect(order.indexOf("Design system")).toBe(order.indexOf("How it works") + 1);
});

test("on a phone the challenges stack in one column (Liam, 2026-10-27)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/eventread");
  const [a, b] = await page.locator(".chs.two > li").evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { y: r.top, w: r.width }; }));
  expect(b.y).toBeGreaterThan(a.y);
  expect(a.w).toBeGreaterThan(300);
});
