// Records Orbit himself for his index card (Liam, 2026-12-11: option B, floating between the first two phones as his own
// layer, in front of the screens): his Thinking mood from the app's character page (the lab's own motion), on a
// transparent ground, at the card's 30 fps. His clock is stepped by hand (performance.now and requestAnimationFrame
// swapped for a virtual clock once he has settled), so every frame is exactly 1/30 s on from the last, like the phones'.
// It records twice the card's length; scripts/capture/orbit-card-compose.py picks the stretch whose end meets its start.
// For this capture only, his canvas renders at the page's pixel ratio instead of the app's 2x cap, so he stays sharp big.
// Needs the site running (default http://localhost:3123; SITE=... to change it).
// Usage: node scripts/capture/orbit-card-orbit.mjs  -> test-results/work/frames-orbit-him/o_0001.png ...
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";

const SITE = process.env.SITE ?? "http://localhost:3123";
const FPS = 30;
const SECONDS = Number(process.env.SECONDS ?? 30.5);
const MOOD = "Thinking";
const DPR = 4;
const dir = "test-results/work/frames-orbit-him";
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: DPR });
await page.route("**/js/size.js", async (r) => {
  const res = await r.fetch();
  await r.fulfill({ response: res, body: (await res.text()).replace("devicePixelRatio) || 1, 2)", "devicePixelRatio) || 1, 8)") });
});
// the virtual clock: real time until __manual(), then only __step(ms) moves it
await page.addInitScript(() => {
  const rawNow = performance.now.bind(performance), rawRAF = window.requestAnimationFrame.bind(window);
  let manual = false, T = 0, queue = [];
  performance.now = () => (manual ? T : rawNow());
  window.requestAnimationFrame = (cb) => (manual ? (queue.push(cb), queue.length) : rawRAF(cb));
  window.__manual = () => { T = rawNow(); manual = true; };
  window.__step = (ms) => { T += ms; const run = queue; queue = []; run.forEach((cb) => cb(T)); };
});
await page.goto(`${SITE}/case-studies/orbit/app/character.html`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.addStyleTag({ content: "html,body{background:transparent!important} .moods,.say,.corner{opacity:0!important;pointer-events:none!important}" });
const found = await page.evaluate((l) => { const b = [...document.querySelectorAll(".moods button")].find((x) => x.innerText.trim() === l); b?.click(); return !!b; }, MOOD);
if (!found) throw new Error(`no pill called ${MOOD}`);
await page.waitForTimeout(3000);
await page.evaluate(() => window.__manual());

// where he is: a generous box round everything he draws over a few seconds, so no sphere is ever cut
let [x0, y0, x1, y1] = [1e9, 1e9, -1, -1];
for (let i = 0; i < 12; i++) {
  await page.evaluate(() => { for (let k = 0; k < 15; k++) window.__step(1000 / 30); });
  const { data, info } = await sharp(await page.screenshot({ omitBackground: true })).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < info.height; y += 2) for (let x = 0; x < info.width; x += 2) {
    if (data[(y * info.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
}
const pad = 0.45;
const w = x1 - x0, h = y1 - y0;
const clip = {
  x: Math.max(0, (x0 - w * pad) / DPR), y: Math.max(0, (y0 - h * pad) / DPR),
  width: Math.min(900, (w * (1 + 2 * pad)) / DPR), height: Math.min(900, (h * (1 + 2 * pad)) / DPR),
};
console.log("clip (css px)", clip);

const frames = Math.round(SECONDS * FPS);
for (let i = 0; i < frames; i++) {
  await page.evaluate(() => window.__step(1000 / 30));
  await page.screenshot({ path: `${dir}/o_${String(i + 1).padStart(4, "0")}.png`, omitBackground: true, clip });
}
fs.writeFileSync(`${dir}/meta.json`, JSON.stringify({ fps: FPS, dpr: DPR, clip, mood: MOOD }, null, 2));
await browser.close();
console.log("wrote", frames, "frames to", dir);
