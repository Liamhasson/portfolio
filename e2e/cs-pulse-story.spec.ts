import { expect, test, type Page } from "@playwright/test";

/** The Pulse board's test hook (docs/prototypes/pulse-mockups/onboarding-story.js). */
/** Where the scripted user is on the screen on show: seconds into its play, the steps done, the tap times. */
type Step = { screen: number; t: number; done: string[]; tap: boolean; taps: number[]; playing: boolean };
type PulseState = {
  beat: number; settled: boolean; visible: number[]; caption: number; stage: number;
  fills: number[]; step: Step; static?: boolean; screens?: number;
};
type PulseApi = { state(): PulseState; scrollToBeat(beat: number, within?: number): void };
declare global {
  interface Window { __pulseStories: Record<string, PulseApi> }
}

/** The story plays six of the app's twelve screens (onboarding-story.ts PLAYED); a "beat" is a place in this list. */
const PLAYED = [2, 3, 5, 7, 8, 9];
const at = (screen: number) => PLAYED.indexOf(screen);
const CAPTIONS = [
  "Pick the goals that matter to you.",
  "Choose the activities; the plan follows.",
  "The best matches for your activities.",
  "A slot that fits, with what’s still free.",
  "Everything in one place before you book.",
  "Booked, and one tap to your calendar.",
];

const story = (page: Page, name = "desktop") => ({
  state: () => page.evaluate((n) => window.__pulseStories[n].state(), name),
  go: async (beat: number, within = 0.5) => {
    await page.evaluate(([n, b, w]) => window.__pulseStories[n].scrollToBeat(b, w), [name, beat, within] as const);
    await page.waitForFunction(([n, b]) => {
      const s = window.__pulseStories[n].state();
      return s.beat === b && s.settled;
    }, [name, beat] as const);
  },
});
/** The app's screen n (1-based) in the story. */
const fig = (page: Page, n: number, name = "desktop") => page.locator(`.ob[data-story="${name}"] .ob-screen[data-screen="${n}"]`);
const pressed = (page: Page, n: number, sel: string) => fig(page, n).locator(sel);
/** Waits for the scripted user to have done a step on the screen on show (it plays on its own clock). */
const doneWith = (page: Page, name: string, story = "desktop") =>
  page.waitForFunction(([s, n]) => window.__pulseStories[s].state().step.done.includes(n), [story, name] as const, { timeout: 8000 });
const opacityOf = (l: ReturnType<Page["locator"]>) => l.evaluate((e) => parseFloat(getComputedStyle(e).opacity));

test.describe("pulse board", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/pulse", { waitUntil: "load" });
    await page.waitForFunction(() => window.__pulseStories?.desktop);
  });

  test("the story's six screens carry the approved captions, in order", async ({ page }) => {
    const story = page.locator('.ob[data-story="desktop"]');
    await expect(story.locator(".ob-screen")).toHaveCount(6);
    await expect(story.locator(".ob-cap")).toHaveText(CAPTIONS);
  });

  test("scrolling steps through the screens; the caption and stage follow", async ({ page }) => {
    for (const [beat, stage] of [[0, 0], [1, 0], [3, 1], [5, 1]] as const) {
      await story(page).go(beat);
      const s = await story(page).state();
      expect(s.visible).toEqual([beat]);
      expect(s.caption).toBe(beat);
      expect(s.stage).toBe(stage);
    }
  });

  test("the stage bar fills: finished stages full, the current one partial", async ({ page }) => {
    await story(page).go(3, 0.99);
    const s = await story(page).state();
    expect(s.fills[0]).toBe(1);
    expect(s.fills[1]).toBeGreaterThan(0.4);
    expect(s.fills[1]).toBeLessThan(0.6);
  });

  test("a fast scroll never shows two screens at rest and never flashes one it passes", async ({ page }) => {
    await story(page).go(0);
    const jumps = await page.evaluate(async () => {
      const api = window.__pulseStories.desktop;
      const els = [...document.querySelectorAll('.ob[data-story="desktop"] .ob-screen')] as HTMLElement[];
      const read = () => els.map((e) => parseFloat(getComputedStyle(e).opacity));
      let prev = read();
      let worst = 0;
      let on = true;
      const tick = () => {
        const now = read();
        now.forEach((o, i) => { if (prev[i] < 0.05 && o > 0.9) worst++; });
        prev = now;
        if (on) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      for (const b of [1, 2, 3, 4, 5]) { api.scrollToBeat(b, 0.5); await new Promise((r) => setTimeout(r, 30)); }
      await new Promise((r) => setTimeout(r, 1200));
      on = false;
      return worst;
    });
    expect(jumps).toBe(0);
    expect((await story(page).state()).visible).toEqual([5]);
  });

  test("captions never overlap: the old one is gone before the new one shows", async ({ page }) => {
    await story(page).go(1);
    const both = await page.evaluate(async () => {
      const caps = [...document.querySelectorAll('.ob[data-story="desktop"] .ob-cap')] as HTMLElement[];
      window.__pulseStories.desktop.scrollToBeat(2, 0.5);
      let worst = 0;
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 20));
        const shown = caps.filter((c) => parseFloat(getComputedStyle(c).opacity) > 0.15).length;
        worst = Math.max(worst, shown);
      }
      return worst;
    });
    expect(both).toBe(1);
  });

  test("no console errors while the whole onboarding plays", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    for (let b = 0; b < 6; b++) { await story(page).go(b); await page.waitForTimeout(400); }
    await story(page).go(at(8));
    await doneWith(page, "Book now");
    expect(errors).toEqual([]);
  });

  test("the story's screens are the coded app, display only", async ({ page }) => {
    const ob = page.locator('.ob[data-story="desktop"]');
    await expect(ob.locator(".ob-screen .pa-screen")).toHaveCount(6);
    await expect(ob.locator(".ob-screen img[src*='onb-']")).toHaveCount(0);
    const live = await ob.locator(".ob-screen").evaluateAll((els) => els.filter((e) => !e.querySelector(".pa[inert]")).length);
    expect(live).toBe(0);
    await expect(ob.locator(".ob-chrome .pa-progress")).toHaveCount(1); // one Back / Skip / bar layer over the screens
    await expect(ob.getByRole("button", { name: "Tap through it yourself" })).toBeVisible();
  });

  test("screen 2 rests untouched first, then the goals are ticked at a person's pace", async ({ page }) => {
    const goal = (g: string) => pressed(page, 2, `[data-goal="${g}"]`);
    const cont = pressed(page, 2, ".pa-cta");
    await story(page).go(at(2));
    // (the story's first screen: it is on show, settled, before the scroll reaches it; its play starts once it is pinned)
    await expect.poll(async () => (await story(page).state()).step.playing, { intervals: [16] }).toBe(true);
    const arrived = Date.now();
    expect((await story(page).state()).step).toMatchObject({ screen: 2, done: [], playing: true });
    await expect(goal("Get stronger")).toHaveAttribute("aria-pressed", "false");
    await expect(goal("Stay active")).toHaveAttribute("aria-pressed", "false");
    await expect(cont).toHaveAttribute("aria-disabled", "true");
    await doneWith(page, "Get stronger");
    expect(Date.now() - arrived).toBeGreaterThan(1000); // it rests, untouched, before the first tap
    await doneWith(page, "Continue");
    await expect(goal("Get stronger")).toHaveAttribute("aria-pressed", "true");
    await expect(goal("Stay active")).toHaveAttribute("aria-pressed", "true");
    await expect(cont).not.toHaveAttribute("aria-disabled", "true");
  });

  test("the rhythm is the clock's, not the scroll's: arriving deep in a screen's scroll still starts it untouched", async ({ page }) => {
    await story(page).go(at(2), 0.97);
    expect((await story(page).state()).step.done).toEqual([]);
    await expect(pressed(page, 2, '[data-goal="Get stronger"]')).toHaveAttribute("aria-pressed", "false");
  });

  test("scrolling back to a screen plays it again from untouched", async ({ page }) => {
    await story(page).go(at(2));
    await doneWith(page, "Continue");
    await story(page).go(at(3));
    await story(page).go(at(2));
    expect((await story(page).state()).step.done).toEqual([]);
    await expect(pressed(page, 2, '[data-goal="Get stronger"]')).toHaveAttribute("aria-pressed", "false");
    await doneWith(page, "Stay active");
  });

  test("left alone, a screen's last tap moves the story on, as the tap would in the app", async ({ page }) => {
    await story(page).go(at(2));
    const y0 = await page.evaluate(() => scrollY);
    await page.waitForFunction(() => window.__pulseStories.desktop.state().beat === 1, undefined, { timeout: 8000 });
    const s = await story(page).state();
    expect(s.caption).toBe(1);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(y0); // the scroll keeps up, so a scroll after carries on from here
    await expect(fig(page, 2).locator('[data-goal="Stay active"]')).toHaveAttribute("aria-pressed", "true"); // left as the user left it
    await page.waitForFunction(() => window.__pulseStories.desktop.state().beat === 2, undefined, { timeout: 8000 });
  });

  test("the story doesn't move the page while the tap-through prototype is open", async ({ page }) => {
    await story(page).go(at(2));
    await page.locator('.ob[data-story="desktop"] [data-proto-open]').click();
    const y = await page.evaluate(() => scrollY);
    await page.waitForTimeout(4500);
    expect(await page.evaluate(() => scrollY)).toBe(y);
    expect((await story(page).state()).beat).toBe(0);
  });

  test("the last screen stays: nothing plays or moves on after it", async ({ page }) => {
    await story(page).go(5);
    await page.waitForTimeout(3000);
    const s = await story(page).state();
    expect(s.beat).toBe(5);
    expect(s.step).toMatchObject({ screen: 9, done: [], playing: false });
  });

  test("nothing plays while the story is off screen; it starts when the phone pins", async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(2500);
    expect((await story(page).state()).step).toMatchObject({ screen: 2, done: [], playing: false });
    await story(page).go(0);
    await doneWith(page, "Get stronger");
  });

  test("screen 3: Strength is open; HIIT, then Hyrox, are ticked", async ({ page }) => {
    await story(page).go(at(3));
    await expect(pressed(page, 3, ".pa-cat-head").first()).toHaveAttribute("aria-expanded", "true");
    for (const c of ["HIIT", "Hyrox"]) await expect(pressed(page, 3, `[data-chip="${c}"]`)).toHaveAttribute("aria-pressed", "false");
    await expect(pressed(page, 3, ".pa-cta")).toHaveAttribute("aria-disabled", "true");
    await doneWith(page, "Continue");
    for (const c of ["HIIT", "Hyrox"]) await expect(pressed(page, 3, `[data-chip="${c}"]`)).toHaveAttribute("aria-pressed", "true");
    await expect(pressed(page, 3, ".pa-cta")).not.toHaveAttribute("aria-disabled", "true");
  });

  test("the tap mark presses on the control just before it changes, and is gone at rest", async ({ page }) => {
    await story(page).go(at(2));
    const mark = fig(page, 2).locator(".pa-tap");
    expect(await opacityOf(mark)).toBe(0);
    await page.waitForFunction(() => {
      const st = window.__pulseStories.desktop.state().step;
      return st.tap && st.done.length === 0 && parseFloat(getComputedStyle(document.querySelectorAll('.ob[data-story="desktop"] .ob-screen')[0].querySelector(".pa-tap")!).opacity) > 0.5;
    });
    const m = (await mark.boundingBox())!, t = (await pressed(page, 2, '[data-goal="Get stronger"]').boundingBox())!;
    const cx = m.x + m.width / 2, cy = m.y + m.height / 2;
    expect(cx > t.x && cx < t.x + t.width && cy > t.y && cy < t.y + t.height).toBe(true);
    await page.waitForFunction(() => window.__pulseStories.desktop.state().beat === 1, undefined, { timeout: 8000 }); // it moved on
    expect(await opacityOf(mark)).toBe(0);
  });

  test("screen 7: the slots wait, dimmed, until Mon 1st is tapped, then light up", async ({ page }) => {
    const maya = pressed(page, 7, '[data-slot="3"]');
    await story(page).go(at(7));
    await expect(pressed(page, 7, '[data-day="Mon, Dec 1"]')).toHaveAttribute("aria-pressed", "false");
    await expect(maya).toHaveAttribute("aria-disabled", "true");
    await expect.poll(() => opacityOf(maya)).toBeLessThan(0.7);
    await doneWith(page, "Mon 1st");
    await expect(pressed(page, 7, '[data-day="Mon, Dec 1"]')).toHaveAttribute("aria-pressed", "true");
    await expect(maya).not.toHaveAttribute("aria-disabled", "true");
    await expect.poll(() => opacityOf(maya)).toBeGreaterThan(0.95);
    await expect(pressed(page, 7, '[data-slot="0"]')).toHaveAttribute("aria-disabled", "true"); // fully booked stays off
  });

  test("screen 8: the Book now knob slides on its own, the finger riding it", async ({ page }) => {
    const MAX = 345 - 52 - 2;
    await story(page).go(at(8));
    const knobX = () => pressed(page, 8, ".pa-knob").evaluate((k) => new DOMMatrix(getComputedStyle(k).transform).m41);
    expect(await knobX()).toBeLessThan(1);
    await page.waitForFunction((max) => {
      const k = document.querySelectorAll('.ob[data-story="desktop"] .ob-screen')[4].querySelector(".pa-knob")!;
      const x = new DOMMatrix(getComputedStyle(k).transform).m41;
      return x > max * 0.2 && x < max * 0.8 && window.__pulseStories.desktop.state().step.tap;
    }, MAX);
    await doneWith(page, "Book now");
    expect(await knobX()).toBeGreaterThan(MAX - 1);
  });

  test("the picks carry through: time, confirmation, booked", async ({ page }) => {
    await story(page).go(at(7));
    await expect(fig(page, 7)).toContainText("Burn Club · HIIT");
    await story(page).go(at(8));
    for (const t of ["HIIT", "Burn Club · Berlin", "Mon, Dec 1", "11:00 – 11:45", "Maya T."]) await expect(fig(page, 8)).toContainText(t);
    await story(page).go(at(9));
    await expect(fig(page, 9)).toContainText("HIIT at Burn Club · Mon, Dec 1 · 11:00");
  });

  test("Back, Skip and the bar hold still while the story's screen slides", async ({ page }) => {
    await story(page).go(1, 0.5);
    const drift = await page.evaluate(async () => {
      const ob = document.querySelector('.ob[data-story="desktop"]')!;
      const parts = [".pa-back", ".pa-progress"].map((s) => ob.querySelector(`.ob-chrome ${s}`)!);
      const start = parts.map((el) => el.getBoundingClientRect().x);
      window.__pulseStories.desktop.scrollToBeat(2, 0.1);
      let worst = 0;
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        parts.forEach((el, k) => { worst = Math.max(worst, Math.abs(el.getBoundingClientRect().x - start[k])); });
      }
      return worst;
    });
    expect(drift).toBeLessThan(0.5);
  });

  test("what is seen stays within 10 screens (pinned scroll not counted)", async ({ page }) => {
    const screens = await page.evaluate(() => {
      const frames = [...document.querySelectorAll("article.cs .f")];
      const u = frames[0].getBoundingClientRect().width / 1440;
      const track = document.querySelector('.ob[data-story="desktop"] .ob-track') as HTMLElement;
      const pin = document.querySelector('.ob[data-story="desktop"] .ob-pin') as HTMLElement;
      const total = frames.reduce((s, f) => s + f.getBoundingClientRect().height, 0) - (track.offsetHeight - pin.offsetHeight);
      return total / (900 * u);
    });
    expect(screens).toBeLessThanOrEqual(10);
  });

  test("the phone tells the same onboarding (the page's one story at 390)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/pulse", { waitUntil: "load" });
    await page.waitForFunction(() => window.__pulseStories?.desktop);
    await story(page).go(at(7));
    const s = await story(page).state();
    expect(s.visible).toEqual([at(7)]);
    expect(s.caption).toBe(at(7));
    await expect(page.locator('.ob[data-story="desktop"] .ob-screen .pa-screen')).toHaveCount(6);
    await doneWith(page, "Mon 1st");
    await expect(fig(page, 7).locator('[data-day="Mon, Dec 1"]')).toHaveAttribute("aria-pressed", "true");
  });

  test("after the story moves on by itself, a scroll carries on from there (smooth scrolling included)", async ({ page }) => {
    await story(page).go(at(2));
    await page.waitForFunction(() => window.__pulseStories.desktop.state().beat === 1, undefined, { timeout: 8000 });
    const y = await page.evaluate(() => scrollY);
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 120);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y);
    expect((await story(page).state()).beat).toBeGreaterThanOrEqual(1);
  });

  test("a late font still lands the tap mark on its control", async ({ page }) => {
    await page.route("**/*.woff2", async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
    await page.goto("/pulse", { waitUntil: "load" });
    await page.waitForFunction(() => window.__pulseStories?.desktop);
    await story(page).go(at(2));
    const mark = fig(page, 2).locator(".pa-tap");
    await page.waitForFunction(() => {
      const st = window.__pulseStories.desktop.state().step;
      return st.tap && st.done.length === 0 && parseFloat(getComputedStyle(document.querySelectorAll('.ob[data-story="desktop"] .ob-screen')[0].querySelector(".pa-tap")!).opacity) > 0.5;
    });
    const m = (await mark.boundingBox())!, t = (await pressed(page, 2, '[data-goal="Get stronger"]').boundingBox())!;
    const cx = m.x + m.width / 2, cy = m.y + m.height / 2;
    expect(cx > t.x && cx < t.x + t.width && cy > t.y && cy < t.y + t.height).toBe(true);
  });

  test("resizing across 1100px while pinned keeps one screen and no errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await story(page).go(3);
    await page.setViewportSize({ width: 820, height: 900 });
    await page.waitForTimeout(600);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(800);
    expect((await story(page).state()).visible).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  test("without JavaScript the first screen and its caption are there", async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const p = await ctx.newPage();
    await p.goto(`${baseURL}/pulse`);
    const sol = p.getByRole("region", { name: "Solution" });
    await expect(sol.getByText(CAPTIONS[0]).first()).toBeVisible();
    await expect(sol.locator(".ob-screen").first().getByText("What brings you here?")).toBeVisible();
    await ctx.close();
  });
});

test.describe("pulse board, reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("a still grid of the story's screens with their captions, nothing pinned", async ({ page }) => {
    await page.goto("/pulse", { waitUntil: "load" });
    await page.waitForFunction(() => window.__pulseStories?.desktop);
    const s = await page.evaluate(() => window.__pulseStories.desktop.state());
    expect(s).toMatchObject({ static: true, screens: 6 });
    const story = page.locator('.ob[data-story="desktop"]');
    expect(await story.locator(".ob-pin").evaluate((el) => getComputedStyle(el).position)).toBe("static");
    const visible = await story.locator(".ob-screen").evaluateAll((els) => els.filter((e) => parseFloat(getComputedStyle(e).opacity) > 0.9).length);
    expect(visible).toBe(6);
    // each screen as it ends: its picks made, no tap marks
    for (const g of ["Get stronger", "Stay active"]) await expect(story.locator(`.ob-screen [data-goal="${g}"]`)).toHaveAttribute("aria-pressed", "true");
    for (const c of ["HIIT", "Hyrox"]) await expect(story.locator(`.ob-screen [data-chip="${c}"]`)).toHaveAttribute("aria-pressed", "true");
    await expect(story.locator('.ob-screen [data-workout="HIIT"]')).toHaveAttribute("aria-pressed", "true");
    await expect(story.locator('.ob-screen [data-day="Mon, Dec 1"]')).toHaveAttribute("aria-pressed", "true");
    await expect(story.locator(".pa-tap")).toHaveCount(0);
    const knob = await story.locator(".ob-screen .pa-knob").evaluate((k) => new DOMMatrix(getComputedStyle(k).transform).m41);
    expect(knob).toBeGreaterThan(345 - 52 - 3);
  });
});
