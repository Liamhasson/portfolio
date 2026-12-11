// Composes the hero's still (the reduced-motion and no-WebGL2 fallback: the phone on Today, Orbit calm in front of it) from
// the live hero itself, so the still is exactly its final frame. Runs against a production build of this site
// (`next build && next start`), headless Chrome on the GPU, 2x, on a paused clock: the intro is skipped (as a scroll
// does), then the idle runs a moment so Orbit has landed and settled. Only the scene is drawn (Liam's words and the
// page's ground are hidden), with a transparent background, cropped to the still's own box (.hero-still in orbit.css).
// Usage: node scripts/capture/orbit-hero-still.mjs [base=http://localhost:3000]
//   -> public/case-studies/orbit/hero.webp (desktop) and hero-phone.webp (phones); the sizes go in orbit-media.ts.
import { chromium } from "playwright";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3000";
const OUT = "public/case-studies/orbit";
// the hero is sized in the board's units (1/1440 or 1/390 of the width). Orbit's resting spot also answers to the first
// view (hero-orbit.ts), so the page is laid out at a real screen's height (`view`); then, for the still's taller box,
// the viewport grows while the page is still told the screen's height (the hero finds his spot again whenever the
// viewport's height changes: it must not here, the still is that screen's composition).
const SHOTS = [
  { name: "desktop", file: "hero.webp", view: { width: 1440, height: 900 }, viewport: { width: 1440, height: 1400 } },
  { name: "phone", file: "hero-phone.webp", view: { width: 390, height: 844 }, viewport: { width: 390, height: 1400 } },
];
const ONLY_SCENE = `
  html, body { background: transparent !important; }
  body * { visibility: hidden !important; }
  .hero-scene, .hero-scene * { visibility: visible !important; }
  .hero-scene .hero-phone-hit { visibility: hidden !important; }`;

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
try {
  for (const s of SHOTS) {
    const ctx = await browser.newContext({ viewport: s.view, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.clock.install({ time: 0 });
    await page.goto(`${base}/orbit`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.clock.pauseAt(60_000);   // from here time moves only when it is run
    const run = async (ms) => { for (let left = ms; left > 0; left -= 16) await page.clock.runFor(Math.min(16, left)); };
    let ready = false;
    for (let i = 0; i < 400 && !ready; i++) {
      await run(16);
      ready = await page.evaluate(() => document.querySelector(".hero-scene")?.dataset.ready === "yes");
      if (!ready && i % 20 === 19) await page.waitForTimeout(50);   // real work: module loads, decoding
    }
    if (!ready) throw new Error(`${s.name}: the hero never got ready`);
    // skip the intro the way a visitor does (a scroll), then back to the top
    await page.evaluate(() => { window.scrollTo(0, 200); window.dispatchEvent(new Event("scroll")); });
    await run(64);
    await page.evaluate(() => window.scrollTo(0, 0));
    for (let i = 0; i < 10; i++) { await run(250); await page.waitForTimeout(60); }   // Orbit lands and settles into Calm
    const state = await page.evaluate(() => { const e = document.querySelector(".hero-scene"); return `${e.dataset.screen}/${e.dataset.orbit}/${document.querySelector(".hero-orbit-box").style.zIndex}`; });
    if (state !== "on/front/3") throw new Error(`${s.name}: not at the end (${state})`);
    await page.evaluate((h) => Object.defineProperty(window, "innerHeight", { get: () => h, configurable: true }), s.view.height);
    await page.setViewportSize(s.viewport);
    await run(500);
    // the screen on Today (its loop runs on real time, not the paused clock): the loop's opening second
    await page.evaluate(() => new Promise((done) => {
      const v = document.querySelector(".hero-screen");
      v.pause(); v.addEventListener("seeked", done, { once: true }); v.currentTime = 0.5;
    }));
    await page.addStyleTag({ content: ONLY_SCENE });
    const clip = await page.evaluate(() => {
      const pic = document.querySelector(".hero-still");
      pic.hidden = false; pic.style.visibility = "hidden";
      const r = pic.getBoundingClientRect();
      pic.hidden = true; pic.style.visibility = "";
      return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height };
    });
    await page.waitForTimeout(150);
    const png = await page.screenshot({ clip, omitBackground: true });
    const info = await sharp(png).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile(`${OUT}/${s.file}`);
    console.log(`${s.name}: ${OUT}/${s.file} ${info.width}x${info.height} ${(info.size / 1024).toFixed(0)} KB`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
