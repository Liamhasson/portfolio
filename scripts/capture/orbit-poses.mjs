// Renders Orbit's 12 moods as transparent PNGs from the public preview's character page (the same commit as
// public/case-studies/orbit/app). Headless Chrome on the GPU, 2x. Every mood is clicked the way the page's own pills
// do it, given 2.4 s to settle, and photographed with a transparent background. All twelve are then cropped to ONE
// shared box (the union of everything any mood draws, plus a margin) so they line up in a grid.
// Usage: node scripts/capture/orbit-poses.mjs   -> public/case-studies/orbit/poses/<mood>.png
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
import { assertPinned } from "./orbit-pin.mjs";

const PREVIEW = "https://orbit-git-studio-learning-app-liamhasson-2414s-projects.vercel.app";
const OUT = "public/case-studies/orbit/poses";
// the app's MOODS order, with the labels on the character page's pills
const POSES = [["calm", "Calm"], ["search", "Searching"], ["think", "Thinking"], ["combo", "Combo"], ["explain", "Explain"], ["proud", "Proud"],
  ["sleep", "Sleeping"], ["wrong", "Wrong"], ["focus", "Again"], ["stuck", "Stuck"], ["shelter", "Still stuck"], ["recovered", "Got it"]];
const MARGIN = 12; // px at 2x

await assertPinned(PREVIEW);
const browsers = [];
const launch = async () => { const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] }); browsers.push(b); return b; };
try {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 520, height: 760 }, deviceScaleFactor: 2 });
  await page.goto(`${PREVIEW}/character.html`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  // transparent ground; the pills and his line stay in the layout (his place is worked out from them) but are not drawn
  await page.addStyleTag({ content: "html,body{background:transparent!important} .moods,.say,.corner{opacity:0!important;pointer-events:none!important}" });

  const raws = [];
  for (const [mood, label] of POSES) {
    const found = await page.evaluate((label) => {
      const b = [...document.querySelectorAll(".moods button")].find((x) => x.innerText.trim() === label);
      if (b) b.click();
      return !!b;
    }, label);
    if (!found) throw new Error(`no pill called ${label}`);
    await page.waitForTimeout(2400);
    const buf = await page.screenshot({ omitBackground: true });
    raws.push([mood, buf]);
    console.log("shot", mood);
  }
  await browser.close();

  // Where is he? The app moves him per mood (Explain steps aside to make room for the board), so each shot is centred
  // on his body: the widest disc in the picture (a distance transform of the opaque pixels), not the loose orbs.
  function bodyCentre(data, w, h) {
    const INF = 1e9, d = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) d[i] = data[i * 4 + 3] > 128 ? INF : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!d[i]) continue; let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + 1);
      if (y > 0) { v = Math.min(v, d[i - w] + 1); if (x > 0) v = Math.min(v, d[i - w - 1] + 1.4142); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 1.4142); }
      d[i] = v;
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x; if (!d[i]) continue; let v = d[i];
      if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
      if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 1.4142); if (x > 0) v = Math.min(v, d[i + w - 1] + 1.4142); }
      d[i] = v;
    }
    let max = 0; for (let i = 0; i < w * h; i++) if (d[i] > max) max = d[i];
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < w * h; i++) if (d[i] >= max * 0.97) { sx += i % w; sy += Math.floor(i / w); n++; }
    return { cx: Math.round(sx / n), cy: Math.round(sy / n), r: max };
  }

  // each mood's extent around its body centre; one symmetric box that holds them all, so he sits in the same spot in every PNG
  const shots = [];
  let halfW = 0, halfH = 0;
  for (const [mood, buf] of raws) {
    const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const c = bodyCentre(data, info.width, info.height);
    let [x0, y0, x1, y1] = [1e9, 1e9, -1, -1];
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    halfW = Math.max(halfW, c.cx - x0, x1 - c.cx); halfH = Math.max(halfH, c.cy - y0, y1 - c.cy);
    shots.push({ mood, buf, c, w: info.width, h: info.height });
    console.log(mood, "body", c);
  }
  halfW += MARGIN; halfH += MARGIN;
  const W = halfW * 2 + 1, H = halfH * 2 + 1;
  console.log("shared box", W, "x", H);
  for (const s of shots) {
    // pad the shot so the box never runs off its edge, then cut the same box around his body
    const pad = Math.max(halfW, halfH);
    const padded = await sharp(s.buf).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    await sharp(padded).extract({ left: s.c.cx + pad - halfW, top: s.c.cy + pad - halfH, width: W, height: H }).png({ compressionLevel: 9 }).toFile(`${OUT}/${s.mood}.png`);
  }

  // ---- the comic's art (spec R8): three transparent panels, 900x1125, ART ONLY (the lettering is HTML on the page) ----
  //   1: a phone showing the AD 43 board   2: Orbit Thinking   3: Orbit Explain beside the leaning board phone
  // Orbit is re-shot at 4x so he is crisp at panel size; the phones are the board's whole-screen stills (nothing cut off).
  const COMIC = "public/case-studies/orbit/comic";
  const PW = 900, PH = 1125;
  fs.mkdirSync(COMIC, { recursive: true });
  const browser2 = await launch();
  const big = await browser2.newPage({ viewport: { width: 520, height: 760 }, deviceScaleFactor: 4 });
  await big.goto(`${PREVIEW}/character.html`, { waitUntil: "networkidle" });
  await big.waitForTimeout(1500);
  await big.addStyleTag({ content: "html,body{background:transparent!important} .moods,.say,.corner{opacity:0!important;pointer-events:none!important}" });
  async function shoot4(label) {
    await big.evaluate((label) => [...document.querySelectorAll(".moods button")].find((x) => x.innerText.trim() === label).click(), label);
    await big.waitForTimeout(2400);
    const buf = await big.screenshot({ omitBackground: true });
    const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return { buf, c: bodyCentre(data, info.width, info.height) };
  }
  const think = await shoot4("Thinking");
  const explain = await shoot4("Explain");
  await browser2.close();

  // Orbit cut out around his body (the shared pose box, at 4x), scaled, as a buffer
  async function orbitCut({ buf, c }, scale) {
    const hw = halfW * 2, hh = halfH * 2, pad = Math.max(hw, hh);
    const padded = await sharp(buf).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const cut = await sharp(padded).extract({ left: c.cx + pad - hw, top: c.cy + pad - hh, width: hw * 2 + 1, height: hh * 2 + 1 }).png().toBuffer();
    const w = Math.round((hw * 2 + 1) * scale), h = Math.round((hh * 2 + 1) * scale);
    return { buf: await sharp(cut).resize(w, h).png().toBuffer(), w, h };
  }
  const still = (f, h) => sharp(`docs/prototypes/orbit-mockups/${f}`).resize({ height: h }).png().toBuffer();
  // place layers on a canvas bigger than the panel so a layer can hang over an edge, then cut the panel out of it
  async function panel(file, layers) {
    const M = 400;
    const base = sharp({ create: { width: PW + 2 * M, height: PH + 2 * M, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });
    await base.composite(layers.map((l) => ({ input: l.input, left: l.left + M, top: l.top + M }))).png().toBuffer()
      .then((b) => sharp(b).extract({ left: M, top: M, width: PW, height: PH }).png({ compressionLevel: 9 }).toFile(`${COMIC}/${file}`));
  }
  // panel 1: the AD 43 board on a phone, centred, with the top fifth left for the lettering
  const p1 = await still("ph-board.webp", 780);
  await panel("panel-1.png", [{ input: p1, left: Math.round((PW - (await sharp(p1).metadata()).width) / 2), top: 250 }]);
  // panel 2: Orbit, Thinking
  const t = await orbitCut(think, 0.95);
  await panel("panel-2.png", [{ input: t.buf, left: Math.round((PW - t.w) / 2), top: 230 }]);
  // panel 3: Orbit explaining to the left, the leaning board phone on the right (the phone over his loose orbs)
  const e = await orbitCut(explain, 0.85);
  const p3 = await still("ph-board-lean.webp", 820);
  const p3w = (await sharp(p3).metadata()).width;
  await panel("panel-3.png", [
    { input: e.buf, left: 345 - Math.round(e.w / 2), top: 640 - Math.round(e.h / 2) },
    { input: p3, left: PW - p3w - 40, top: 235 },
  ]);
  console.log("comic panels written");

} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await Promise.all(browsers.map((b) => b.close().catch(() => {})));
}
