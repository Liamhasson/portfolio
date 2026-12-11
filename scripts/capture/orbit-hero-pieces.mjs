// The hero's cards: pieces of the app's own Today screen, as the swell loop shows it (Liam, 5 Dec: only what is on the
// shown screen). Served locally from the snapshot (public/case-studies/orbit/app, the app's code at SNAPSHOT_COMMIT, orbit-pin.mjs) with the
// app's own page shell (index.html at that commit, read from the Orbit repo with `git show`, never a change there),
// at 390x844, on Today (?screen=home, the same link the swell loop was recorded from), at rest.
// For each piece: its rect and its words, measured from the DOM, then lined up with the loop's own Today frame (the
// recording was made on the preview, whose type can sit up to a pixel apart), and a picture of the piece alone (3x,
// transparent around it): the card IS the element it lands on, so its landing hands over to the video seamlessly.
// A picture covers whole CSS px (the rect's start floored, its end ceiled: whole device px at 3x), so its box is not the
// rect's: each rect carries its picture's box (img: offset from the rect and size, app px), and the card draws the
// picture there, at 1:1, never stretched into the rect.
// Headless Chrome on the GPU.
// Usage: node scripts/capture/orbit-hero-pieces.mjs
//   -> public/case-studies/orbit/hero-pieces/<id>.webp and public/case-studies/orbit/loops/swell.rects.json
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { SNAPSHOT_COMMIT } from "./orbit-pin.mjs";

const APP = "public/case-studies/orbit/app";
const OUT = "public/case-studies/orbit/hero-pieces";
const RECTS = "public/case-studies/orbit/loops/swell.rects.json";
const LOOP = "public/case-studies/orbit/loops/swell.mp4";
const ORBIT_REPO = process.env.ORBIT_REPO ?? `${process.env.HOME}/Documents/Case studies assets/My AI Agent/products/orbit/build`;
const TODAY_AT = 0.5;   // s into the loop: Today, at rest
const SCALE = 3;
// the pieces of Today, in the app's own markup
const PIECES = [
  { id: "title", sel: "p.say" },
  { id: "class-card", sel: ".up-next" },
  { id: "test-chip", sel: ".test-chip" },
  { id: "path-card", sel: ".path-strip" },
];

const shell = execFileSync("git", ["-C", ORBIT_REPO, "show", `${SNAPSHOT_COMMIT}:index.html`], { encoding: "utf8" });
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/" || url.pathname === "/index.html") { res.writeHead(200, { "content-type": "text/html" }); return res.end(shell); }
  const file = path.join(APP, path.normalize(url.pathname).replace(/^([/\\])+/, ""));
  if (!file.startsWith(APP) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

// the loop's Today frame, 780 x 1688 (the app at 2x)
const frame = spawnSync("ffmpeg", ["-loglevel", "error", "-ss", String(TODAY_AT), "-i", LOOP, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 64 << 20 });
if (frame.status !== 0) throw new Error(frame.stderr.toString());
const video = { data: frame.stdout, width: 780, height: 1688 };

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
try {
  fs.mkdirSync(OUT, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await page.goto(`${base}/?screen=home`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2500);   // his line has written itself; Today is at rest
  const shot = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rects = [];
  for (const p of PIECES) {
    const m = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      const r = el.getBoundingClientRect();
      const leaves = [...el.querySelectorAll("*")].filter((e) => !e.children.length && e.innerText?.trim()).map((e) => e.innerText.replace(/\s+/g, " ").trim());
      return { x: r.x, y: r.y, w: r.width, h: r.height, text: el.innerText.replace(/\s+/g, " ").trim(), parts: leaves.length ? leaves : [el.innerText.replace(/\s+/g, " ").trim()] };
    }, p.sel);
    // line the piece up with the recording: the shift (in 2x px) where this page's piece best matches the loop's
    const bx = Math.round(m.x * 2), by = Math.round(m.y * 2), bw = Math.round(m.w * 2), bh = Math.round(m.h * 2);
    let best = { d: Infinity, dx: 0, dy: 0 };
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      let d = 0;
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        const a = ((by + y) * shot.info.width + bx + x) * 3, b = ((by + y + dy) * video.width + bx + x + dx) * 3;
        d += Math.abs(shot.data[a] - video.data[b]) + Math.abs(shot.data[a + 1] - video.data[b + 1]) + Math.abs(shot.data[a + 2] - video.data[b + 2]);
      }
      d /= bw * bh * 3;
      if (d < best.d) best = { d, dx, dy };
    }
    const r1 = (v) => Math.round(v * 10) / 10;
    rects.push({ id: p.id, x: r1(m.x + best.dx / 2), y: r1(m.y + best.dy / 2), w: r1(m.w), h: r1(m.h), text: m.text, parts: m.parts, onScreen: true });
    console.log(`${p.id}: [${r1(m.x)}, ${r1(m.y)}, ${r1(m.w)}, ${r1(m.h)}], lined up with the loop by (${best.dx / 2}, ${best.dy / 2}) px (mean difference ${best.d.toFixed(2)})`);
  }
  // each piece alone: everything else hidden, the page's ground clear
  const pieces = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SCALE });
  await pieces.goto(`${base}/?screen=home`, { waitUntil: "networkidle" });
  await pieces.evaluate(() => document.fonts.ready);
  await pieces.waitForTimeout(2500);
  await pieces.addStyleTag({ content: "html,body{background:transparent!important} body *{visibility:hidden!important} [data-piece],[data-piece] *{visibility:visible!important}" });
  for (const [i, p] of PIECES.entries()) {
    const r = await pieces.evaluate((sel) => {
      document.querySelectorAll("[data-piece]").forEach((e) => e.removeAttribute("data-piece"));
      const el = document.querySelector(sel); el.setAttribute("data-piece", "");
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    }, p.sel);
    await pieces.waitForTimeout(100);
    const clip = { x: Math.floor(r.x), y: Math.floor(r.y), width: Math.ceil(r.x + r.w) - Math.floor(r.x), height: Math.ceil(r.y + r.h) - Math.floor(r.y) };
    const png = await pieces.screenshot({ clip, omitBackground: true, animations: "disabled" });
    const info = await sharp(png).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(`${OUT}/${p.id}.webp`);
    if (info.width !== clip.width * SCALE || info.height !== clip.height * SCALE) throw new Error(`${p.id}: picture ${info.width}x${info.height}, clip ${clip.width}x${clip.height}`);
    const r3 = (v) => Math.round(v * 1000) / 1000;
    rects[i].img = { dx: r3(clip.x - r.x), dy: r3(clip.y - r.y), w: clip.width, h: clip.height };
    console.log(`  ${OUT}/${p.id}.webp ${info.width}x${info.height} ${(info.size / 1024).toFixed(1)} KB, box ${JSON.stringify(rects[i].img)}`);
  }
  fs.writeFileSync(RECTS, JSON.stringify(rects, null, 2) + "\n");
  console.log(`wrote ${RECTS}`);
} finally {
  await browser.close();
  server.close();
}
