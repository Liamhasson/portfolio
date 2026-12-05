// The Solution's stills (reduced motion, no WebGL2): each step's own phone (the layout without a pin: the hero's phone
// layout's lean, PhoneStage) on its loop's opening frame, the poster. Taken from this site's page (`next build && next
// start`, or the dev server), headless Chrome on the GPU, 390 x 844 at 2x; the loops are kept from playing, so each phone
// shows its poster. Only the phone is drawn, on a clear ground: the picture is the step's phone box (.sol-phone), whole.
// Usage: node scripts/capture/orbit-solution-stills.mjs [base=http://localhost:3000]
//   -> public/case-studies/orbit/solution/<step>.webp (780 x 1122: orbit-media.ts ORBIT_SOLUTION_STILLS)
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const OUT = "public/case-studies/orbit/solution";
const STEPS = ["guess", "board", "ask", "explain", "teach"];
const ONLY_PHONES = `
  html, body { background: transparent !important; }
  body * { visibility: hidden !important; }
  .sol-phone, .sol-phone * { visibility: visible !important; }
  .sol-phone .phone-stage-still { visibility: hidden !important; }`;

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  // the loops never start: each phone keeps its poster, the loop's opening frame
  await page.addInitScript(() => { HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; });
  await page.goto(`${base}/orbit`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: ONLY_PHONES });
  for (const id of STEPS) {
    const box = page.locator(`.sol-step[data-step="${id}"] .sol-phone`);
    await box.scrollIntoViewIfNeeded();
    await page.waitForFunction((id) => {
      const s = document.querySelector(`.sol-step[data-step="${id}"] .phone-stage`);
      const v = s?.querySelector("video");
      return s?.dataset.mode === "3d" && v && v.poster;
    }, id, { timeout: 20000 });
    // the poster decoded and the phone drawn
    await page.evaluate(async (id) => {
      const v = document.querySelector(`.sol-step[data-step="${id}"] video`);
      const img = new Image(); img.src = v.poster; await img.decode();
    }, id);
    await page.waitForTimeout(600);
    const png = await box.screenshot({ omitBackground: true });
    const meta = await sharp(png).metadata();
    await sharp(png).webp({ quality: 88, alphaQuality: 90, effort: 6 }).toFile(`${OUT}/${id}.webp`);
    console.log(id, `${meta.width}x${meta.height}`, `${(fs.statSync(`${OUT}/${id}.webp`).size / 1024).toFixed(0)}K`);
  }
} finally {
  await browser.close();
}
