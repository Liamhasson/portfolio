// The Solution's still (reduced motion, no WebGL2): its one phone, as the layout below 1100 px draws it (the hero's phone
// layout's lean, PhoneStage), on the reel's poster. Taken from this site's page (`next build && next start`, or the dev
// server), headless Chrome on the GPU, 390 x 844 at 2x; the reel is kept from playing and the float is held at its
// start, so the phone shows the poster, at rest. Only the phone is drawn, on a clear ground: the picture is the phone's
// box (.sol-pin), whole.
// Usage: node scripts/capture/orbit-solution-stills.mjs [base=http://localhost:3000]
//   -> public/case-studies/orbit/solution/reel.webp (780 x 1120: orbit-media.ts ORBIT_SOLUTION_STILL)
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const OUT = "public/case-studies/orbit/solution";
const ONLY_PHONES = `
  html, body { background: transparent !important; }
  body * { visibility: hidden !important; }
  .sol-pin, .sol-pin * { visibility: visible !important; }
  .sol-pin .phone-stage-still { visibility: hidden !important; }`;

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  // the reel never starts: the phone keeps its poster; every frame is told it is time 0, so the float holds its start
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf(() => cb(0));
  });
  await page.goto(`${base}/orbit`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: ONLY_PHONES });
  const box = page.locator(".sol-pin");
  await box.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const s = document.querySelector(".sol-pin .phone-stage");
    return s?.dataset.mode === "3d" && s.querySelector("video")?.poster;
  }, null, { timeout: 20000 });
  // the poster decoded and the phone drawn
  await page.evaluate(async () => { const img = new Image(); img.src = document.querySelector(".sol-pin video").poster; await img.decode(); });
  await page.waitForTimeout(800);
  const png = await box.screenshot({ omitBackground: true });
  const meta = await sharp(png).metadata();
  await sharp(png).webp({ quality: 88, alphaQuality: 90, effort: 6 }).toFile(`${OUT}/reel.webp`);
  console.log("reel", `${meta.width}x${meta.height}`, `${(fs.statSync(`${OUT}/reel.webp`).size / 1024).toFixed(0)}K`);
} finally {
  await browser.close();
}
