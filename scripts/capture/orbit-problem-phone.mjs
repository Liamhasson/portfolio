// Problem's Orbit column: the hero's own phone (PhoneStage: the WebGL body, the one-colour glass, the status bar, the
// island, the sheen) playing the `today` loop (Today at rest, nothing tapped: orbit-clip.mjs today), baked into a plain
// video, so the Problem block mounts no renderer of its own. Taken from the live hero of a production build of this site
// (`next build && next start`), headless Chrome on the GPU, on a paused clock, in the hero's PHONE layout (its rest pose
// is the lighter lean: yaw -8, pitch 8; hero-orbit.ts ORBIT_STAGE.phone) at its largest size (u = 1.6 px, a 1000 px wide
// page), 3x: the screen's words stay sharp at the page's closest framing (the body is drawn at the renderer's own 2x cap).
// The intro is skipped (as a scroll does) and the idle settles; then the phone holds still. Only the phone is drawn, on the
// page's panel ground (#151a30, opaque: no alpha video): Orbit, the cards, the words are hidden. The hero's screen is
// switched to the today loop and stepped frame by frame (each frame: seek, wait until it is presented, screenshot), and
// the frames are encoded by scripts/encode-video.sh (limited range, BT.709, sRGB transfer, like every loop).
// The picture: the phone's width plus margins, at the panel's shape (0.885: 416 x 470 at 1440), from just above the
// phone's top. The page frames it (cover) and zooms toward Orbit and the class card as the block scrolls by.
// Usage: node scripts/capture/orbit-problem-phone.mjs [base=http://localhost:3000] [debugDir]
//   -> public/case-studies/orbit/problem-today.{mp4,webm,jpg}; its size goes in orbit-media.ts (ORBIT_PROBLEM_LOOP).
//   Scratch frames go to test-results/orbit-problem/. With debugDir: the first frame as a PNG.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const base = process.argv[2] ?? "http://localhost:3000";
const debugDir = process.argv[3];
const LOOP = "/case-studies/orbit/loops/today.mp4";
const OUT = "public/case-studies/orbit/problem-today";
const SCRATCH = "test-results/orbit-problem";
const FPS = 30;
const VIEW = { width: 1000, height: 1100 };   // the phone layout (< 1100 px) at its cap, u = 1.6 px
const DPR = 3;
const GROUND = "#151a30";                     // the panel the video sits in
const ASPECT = 416 / 470;                     // the panel's shape at 1440 (width / height)
const SIDE = 1.3;                             // the picture's width, x the glass's
const ABOVE = 0.05;                           // ground above the phone's top, x the glass's height
const ONLY_PHONE = `
  html, body { background: ${GROUND} !important; }
  body * { visibility: hidden !important; }
  .hero-stage, .hero-stage * { visibility: visible !important; }`;

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${cmd}: ${r.stderr || r.stdout}`);
  return r.stdout;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

fs.rmSync(SCRATCH, { recursive: true, force: true });
fs.mkdirSync(SCRATCH, { recursive: true });
const duration = Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `public${LOOP}`]).trim());
const frames = Math.round(duration * FPS);

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
try {
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: DPR });
  const page = await ctx.newPage();
  await page.clock.install({ time: 0 });
  await page.goto(`${base}/orbit`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.clock.pauseAt(60_000);   // from here time moves only when it is run
  const tick = async (ms) => { for (let left = ms; left > 0; left -= 16) await page.clock.runFor(Math.min(16, left)); };
  let ready = false;
  for (let i = 0; i < 400 && !ready; i++) {
    await tick(16);
    ready = await page.evaluate(() => document.querySelector(".hero-scene")?.dataset.ready === "yes");
    if (!ready && i % 20 === 19) await page.waitForTimeout(50);   // real work: module loads, decoding
  }
  if (!ready) throw new Error("the hero never got ready");
  const layout = await page.evaluate(() => getComputedStyle(document.querySelector(".hero-scene")).getPropertyValue("--hero-layout").trim());
  if (layout !== "phone") throw new Error(`expected the hero's phone layout, got ${layout}`);
  // skip the intro the way a visitor does (a scroll), then back to the top; the idle settles, then time stops
  await page.evaluate(() => { window.scrollTo(0, 200); window.dispatchEvent(new Event("scroll")); });
  await tick(64);
  await page.evaluate(() => window.scrollTo(0, 0));
  for (let i = 0; i < 10; i++) { await tick(250); await page.waitForTimeout(60); }
  const state = await page.evaluate(() => { const e = document.querySelector(".hero-scene"); return `${e.dataset.ready}/${e.dataset.screen}`; });
  if (state !== "yes/on") throw new Error(`the phone is not at rest on Today (${state})`);
  // the stage sits under the hero's words: the viewport grows to hold it while the page is still told the screen's height
  await page.evaluate((h) => Object.defineProperty(window, "innerHeight", { get: () => h, configurable: true }), VIEW.height);
  await page.setViewportSize({ width: VIEW.width, height: 2600 });
  await tick(500);

  // the hero's screen plays the today loop instead of the swell (the src attribute wins over its <source>s)
  await page.evaluate((src) => new Promise((done, fail) => {
    const v = document.querySelector(".hero-screen");
    v.pause(); v.loop = false;
    v.addEventListener("loadeddata", done, { once: true });
    v.addEventListener("error", () => fail(new Error("the today loop did not load")), { once: true });
    v.src = src; v.load();
  }), LOOP);
  await page.addStyleTag({ content: ONLY_PHONE });

  // the picture's box, from the glass as drawn (CSS px, page coordinates)
  const g = await page.evaluate(() => {
    const r = document.querySelector(".phone-glass").getBoundingClientRect();
    return { x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height };
  });
  const even = (n) => Math.round(n * DPR / 2) * 2 / DPR;   // whole, even device px
  const width = even(g.w * SIDE), height = even(width / ASPECT);
  const clip = { x: even(g.x + g.w / 2 - width / 2), y: even(g.y - g.h * ABOVE), width, height };
  console.log(`glass ${g.w.toFixed(0)}x${g.h.toFixed(0)} css; picture ${Math.round(clip.width * DPR)}x${Math.round(clip.height * DPR)} px; ${frames} frames`);

  // frame by frame: seek, wait until that frame is presented (requestVideoFrameCallback; the paused clock never runs it
  // because it is not a timer), then photograph. A frame that is never presented stops the bake: nothing silent.
  for (let i = 0; i < frames; i++) {
    const t = (i + 0.5) / FPS;
    const shown = page.evaluate((t) => new Promise((done) => {
      const v = document.querySelector(".hero-screen");
      v.requestVideoFrameCallback(() => done(true));
      v.currentTime = t;
    }), t);
    const ok = await Promise.race([shown, sleep(4000).then(() => false)]);
    if (!ok) throw new Error(`frame ${i} (${t.toFixed(3)} s) was never presented`);
    await page.screenshot({ clip, path: `${SCRATCH}/f${String(i).padStart(4, "0")}.png` });
  }
  await ctx.close();
} finally {
  await browser.close();
}

// a lossless master (RGB), then the site's encodes; the poster is the first frame
run("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", `${SCRATCH}/f%04d.png`, "-c:v", "png", `${SCRATCH}/master.mov`]);
const w = Number(run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width", "-of", "csv=p=0", `${SCRATCH}/master.mov`]).trim());
process.stdout.write(run("bash", ["scripts/encode-video.sh", `${SCRATCH}/master.mov`, OUT, String(w), "0", "0"]));
if (debugDir) { fs.mkdirSync(debugDir, { recursive: true }); fs.copyFileSync(`${SCRATCH}/f0000.png`, path.join(debugDir, "bake-first-frame.png")); }
