// Problem's Orbit column: the hero's own phone (PhoneStage: the WebGL body, the one-colour glass, the status bar, the
// island, the sheen) on Today, as a still picture, so the Problem block mounts no renderer of its own. Taken from the live
// hero of a production build of this site (`next build && next start`), headless Chrome on the GPU, 2x (the renderer's
// own cap), on a paused clock, in the hero's phone layout: its rest pose is the lighter lean (yaw -8, pitch 8;
// hero-orbit.ts ORBIT_STAGE.phone). The intro is skipped (as a scroll does), the idle runs a moment, the loop is held on
// its opening frame (Today, at rest: the swell's Today frame). Only the phone is drawn: Orbit, the cards, the words and
// the page's ground are hidden. The picture is cut to what the phone draws (its contact shadow included) plus a margin,
// on a transparent ground.
// Usage: node scripts/capture/orbit-problem-phone.mjs [base=http://localhost:3000] [debugDir]
//   -> public/case-studies/orbit/problem-today.webp; its size goes in orbit-media.ts (ORBIT_PROBLEM_PHONE).
//   With debugDir: also the raw PNG and a zoom of each corner of the phone, for the whole-screen check.
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const base = process.argv[2] ?? "http://localhost:3000";
const debugDir = process.argv[3];
const OUT = "public/case-studies/orbit/problem-today.webp";
const VIEW = { width: 390, height: 844 };
const MARGIN = 8;      // px around what the phone draws
const HEIGHT = 1000;   // the picture's height (px): about 2x its largest place on the page (430 board units at 1440)
const ONLY_PHONE = `
  html, body { background: transparent !important; }
  body * { visibility: hidden !important; }
  .hero-stage, .hero-stage * { visibility: visible !important; }`;

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
try {
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2 });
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
  if (!ready) throw new Error("the hero never got ready");
  const layout = await page.evaluate(() => getComputedStyle(document.querySelector(".hero-scene")).getPropertyValue("--hero-layout").trim());
  if (layout !== "phone") throw new Error(`expected the hero's phone layout, got ${layout}`);
  // skip the intro the way a visitor does (a scroll), then back to the top; the idle settles
  await page.evaluate(() => { window.scrollTo(0, 200); window.dispatchEvent(new Event("scroll")); });
  await run(64);
  await page.evaluate(() => window.scrollTo(0, 0));
  for (let i = 0; i < 10; i++) { await run(250); await page.waitForTimeout(60); }
  const state = await page.evaluate(() => { const e = document.querySelector(".hero-scene"); return `${e.dataset.ready}/${e.dataset.screen}`; });
  if (state !== "yes/on") throw new Error(`the phone is not at rest on Today (${state})`);
  // the stage sits under the hero's words, below the first view: the viewport grows to hold it while the page is still
  // told the screen's height (the hero places itself again when the viewport's height changes; it must not here)
  await page.evaluate((h) => Object.defineProperty(window, "innerHeight", { get: () => h, configurable: true }), VIEW.height);
  await page.setViewportSize({ width: VIEW.width, height: 1800 });
  await run(500);
  // the loop's opening frame: Today, at rest (the loop runs on real time, not the paused clock)
  await page.evaluate(() => new Promise((done) => {
    const v = document.querySelector(".hero-screen");
    v.pause(); v.addEventListener("seeked", done, { once: true }); v.currentTime = 0.5;
  }));
  await page.addStyleTag({ content: ONLY_PHONE });
  await page.waitForTimeout(200);
  const clip = await page.evaluate(() => {
    const r = document.querySelector(".hero-stage").getBoundingClientRect();
    return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height };
  });
  const png = await page.screenshot({ clip, omitBackground: true });
  await ctx.close();

  // cut to what is drawn (alpha above a trace), plus a margin
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [x0, y0, x1, y1] = [info.width, info.height, -1, -1];
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) throw new Error("nothing was drawn");
  if (x0 === 0 || y0 === 0 || x1 === info.width - 1 || y1 === info.height - 1) throw new Error(`the phone touches the stage's edge (${x0},${y0} ${x1},${y1} in ${info.width}x${info.height})`);
  const box = {
    left: Math.max(0, x0 - MARGIN), top: Math.max(0, y0 - MARGIN),
    width: Math.min(info.width, x1 + MARGIN + 1) - Math.max(0, x0 - MARGIN), height: Math.min(info.height, y1 + MARGIN + 1) - Math.max(0, y0 - MARGIN),
  };
  const cut = await sharp(png).extract(box).png().toBuffer();
  const out = await sharp(cut).resize({ height: Math.min(HEIGHT, box.height), kernel: "lanczos3" })
    .webp({ quality: 88, alphaQuality: 90, effort: 6, smartSubsample: true }).toFile(OUT);
  console.log(`${OUT} ${out.width}x${out.height} ${(out.size / 1024).toFixed(0)} KB (cut ${box.width}x${box.height} from ${info.width}x${info.height})`);

  if (debugDir) {
    fs.mkdirSync(debugDir, { recursive: true });
    fs.writeFileSync(path.join(debugDir, "phone-raw.png"), cut);
    // each corner of the phone, 3x, on the page's ground, for the whole-screen check (nothing under the glass's corners)
    const Z = 160, W = box.width, H = box.height;   // the body ends at about 0.89 of the picture (the shadow below)
    const ground = await sharp(cut).flatten({ background: "#151a30" }).png().toBuffer();
    for (const [name, left, top] of [["tl", 0, 0], ["tr", W - Z, 0], ["bl", 0, Math.round(H * 0.89) - Z], ["br", W - Z, Math.round(H * 0.89) - Z]]) {
      await sharp(ground).extract({ left, top, width: Z, height: Z }).resize(Z * 3, Z * 3, { kernel: "nearest" }).toFile(path.join(debugDir, `corner-${name}.png`));
    }
  }
} finally {
  await browser.close();
}
