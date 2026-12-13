import { expect, test } from "@playwright/test";
import { collectConsoleErrors, expectNoHorizontalScroll, expectNoSeriousA11y } from "./cs-helpers";

test("Eventread's middle is the board: problem stat, the Danger Score band, the walkthrough", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/eventread");
  const problem = page.getByRole("region", { name: "Problem" });
  await expect(problem).toContainText("Two bands, one lost night.");
  await expect(problem.getByText("150", { exact: true })).toBeVisible();
  await expect(problem).toContainText("shows every night");
  const solution = page.getByRole("region", { name: "Solution" });
  await expect(solution).toContainText("The Danger Score.");
  for (const name of ["Muse - The Wow! Signal Europa Tour", "Horse Lords", "TAEMIN"]) await expect(solution.getByText(name).first()).toBeVisible();
  for (const r of ["= 1.00", "= 0.60", "= 0.16"]) await expect(solution.getByText(r).first()).toBeVisible();
  await expect(solution).toContainText("relevance is.");
  const how = page.getByRole("region", { name: "How it works" });
  for (const h of ["Search, then save it as an act", "Follow the date you booked", "Plan a tour as one run"]) await expect(how.getByRole("heading", { level: 3, name: h })).toBeVisible();
  await expect(how.getByText("Under the hood", { exact: true })).toBeVisible();
  await expect(how.locator("video")).toHaveCount(2);
  await expect(how.locator("img")).toHaveCount(2);
  expect(errors).toEqual([]);
  await expectNoSeriousA11y(page);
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

test("followed dates and the tour line up: both screenshots start on the same line", async ({ page }) => {
  await page.goto("/eventread");
  const tops = await page.evaluate(() => [...document.querySelectorAll(".w-col .w-tray")].map((t) => t.getBoundingClientRect().top));
  expect(tops).toHaveLength(2);
  expect(Math.abs(tops[0] - tops[1])).toBeLessThan(1);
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
  await expect(ds).toContainText("One product, one language.");
  for (const from of ["From Vercel", "From Ramp", "From Cal.com"]) await expect(ds.getByText(from, { exact: true })).toBeVisible();
  for (const h of ["Type", "Colour", "Month view"]) await expect(ds.getByRole("heading", { level: 3, name: h })).toBeVisible();
  await expect(ds.getByText("Core components", { exact: true })).toBeVisible();
  for (const c of ["Save tour", "Edit inputs", "Follow this date"]) await expect(ds.getByText(c, { exact: true })).toBeVisible();
  await expect(ds).toContainText("and a CI test that fails if an old style comes back.");
  const challenges = page.getByRole("region", { name: "Challenges" });
  await expect(challenges.getByRole("heading", { level: 3 })).toHaveCount(2);
  await expect(challenges).not.toContainText("One product, two visual languages");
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
