// Records Orbit's index card: the Outcome's three classes (board, government, sat), each whole in the page's one phone
// mockup, side by side on Orbit's night, as the case study shows them. Frame-stepped (every video paused and seeked to
// each frame's time) so the loop is exact: it runs as long as the longest class, and the shorter ones start again inside
// it with a hard cut, one way, never there and back.
// Needs the site running (default http://localhost:3123; SITE=... to change it).
// Usage: node scripts/capture/orbit-card.mjs  -> test-results/work/frames-orbit/f_0001.png ...
// Then:
//   ffmpeg -y -framerate 30 -i test-results/work/frames-orbit/f_%04d.png -vf "scale=1280:800:flags=lanczos,format=yuv420p" \
//     -c:v libx264 -preset slow -crf 24 -movflags +faststart -an public/work/orbit.mp4
//   ffmpeg -y -i test-results/work/frames-orbit/f_0001.png -vf "scale=1280:800:flags=lanczos" -q:v 3 public/work/orbit.jpg
import { chromium } from "playwright";
import fs from "node:fs";

const SITE = process.env.SITE ?? "http://localhost:3123";
const FPS = 30;
// where each class starts, in seconds into its own loop (board, government, sat): the government class opens on an empty
// board, so the card starts it with its first part already drawn
const START = (process.env.START ?? "0,4,0").split(",").map(Number);
const dir = "test-results/work/frames-orbit";
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
await page.goto(`${SITE}/orbit`, { waitUntil: "networkidle" });
const ov = page.locator(".ov");
await ov.scrollIntoViewIfNeeded();
await page.waitForFunction(() => document.querySelectorAll(".ov video").length === 3, null, { timeout: 20000 });

// the stage: the three phones alone, centred on the night (the case study's own mockup and styles)
await page.evaluate(() => {
  const list = document.querySelector(".ov");
  const stage = document.createElement("div");
  stage.className = "ov-stage";
  stage.dataset.world = "orbit";
  document.body.appendChild(stage);
  stage.appendChild(list);
  const css = document.createElement("style");
  css.textContent = `
    body > :not(.ov-stage) { display: none !important; }
    html, body { background: #0d1020 !important; overflow: hidden !important; }
    .ov-stage { position: fixed; inset: 0; display: grid; place-items: center; background: #0d1020; }
    .ov-stage .ov { display: flex !important; gap: 64px; margin: 0 !important; padding: 0; list-style: none; align-self: center !important; justify-self: center !important; grid-column: auto !important; grid-row: auto !important; }
    .ov-stage .ov li { width: 322px; }
    .ov-stage figcaption { display: none !important; }`;
  document.head.appendChild(css);
});

// every video ready and paused, then stepped frame by frame
const durations = await page.evaluate(async () => {
  const vs = [...document.querySelectorAll(".ov-stage video")];
  await Promise.all(vs.map((v) => (v.readyState >= 2 ? null : new Promise((r) => { v.addEventListener("loadeddata", r, { once: true }); v.load(); }))));
  vs.forEach((v) => { v.pause(); v.loop = false; });
  return vs.map((v) => v.duration);
});
if (durations.some((d) => !(d > 1))) throw new Error(`a class did not load: ${durations}`);
const length = Math.max(...durations);
const frames = Math.min(Math.round(length * FPS), Number(process.env.MAX ?? Infinity));   // (MAX=1: a test frame)
console.log("durations", durations.map((d) => d.toFixed(2)), "->", frames, "frames");

for (let i = 0; i < frames; i++) {
  const t = i / FPS;
  await page.evaluate(async ([t, start]) => {
    const vs = [...document.querySelectorAll(".ov-stage video")];
    await Promise.all(vs.map((v, k) => {
      // (a hair inside each frame, so a seek never lands on the frame before)
      const to = Math.min(((t + start[k]) % v.duration) + 0.001, v.duration - 0.001);
      return new Promise((r) => { v.addEventListener("seeked", r, { once: true }); v.currentTime = to; });
    }));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, [t, START]);
  await page.screenshot({ path: `${dir}/f_${String(i + 1).padStart(4, "0")}.png` });
}
await browser.close();
console.log("wrote", frames, "frames to", dir);
