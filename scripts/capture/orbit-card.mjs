// Records Orbit's index card (Liam, 2026-12-23: the old one still showed the navy app): Today, the app's first screen and the SAT
// maths class, each whole in the case study's own phone, on its bright ground. The three films loop on the same length
// (13.83 s), so the card's loop has no seam. Frame-stepped: each phone shows one numbered still of its film at a time.
// Needs the site running (SITE, default http://localhost:3123) and FRAMES, a folder with today/, welcome/ and slope/, each the
// film's pictures at 30 a second (0001.jpg ...): ffmpeg -i film.mp4 -vf fps=30 -q:v 2 FRAMES/today/%04d.jpg
// Usage: FRAMES=... OUT=... node scripts/capture/orbit-card.mjs   (MAX=1: a test picture), then, in OUT:
//   ffmpeg -framerate 30 -i f_%04d.png -vf "scale=1280:800:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p" \
//     -c:v libx264 -preset slow -crf 24 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -g 60 -an public/work/orbit-app.mp4
// The poster (orbit-app.jpg) is the first picture. The laptop's screen: blender/lookdev/capture_index.mjs, then desk3d-screen-posters.py and desk3d-half.py.
import { chromium } from "@playwright/test";
import fs from "node:fs";

const SITE = process.env.SITE ?? "http://localhost:3123", { FRAMES, OUT } = process.env;
if (!FRAMES || !OUT) throw new Error("FRAMES and OUT are needed");
const LENGTH = 415;
// where each film is when the card begins: Orbit among everything there is to learn, and the line just turned
const PHONES = [{ id: "today", w: 292, from: 0 }, { id: "welcome", w: 338, from: 135 }, { id: "slope", w: 292, from: 160 }];
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
await page.route("**/__card/**", (r) => r.fulfill({ body: fs.readFileSync(`${FRAMES}/${r.request().url().split("/__card/")[1]}`), contentType: "image/jpeg" }));
await page.goto(`${SITE}/orbit`, { waitUntil: "load" });
await page.evaluate((phones) => {
  const pm = document.querySelector(".quiet-first .pm"), stage = document.createElement("div");
  stage.className = "card-stage"; stage.dataset.world = "orbit";
  for (const { id, w } of phones) {
    const li = document.createElement("div"), p = pm.cloneNode(true), img = new Image();
    li.style.width = `${w}px`; img.id = `card-${id}`; img.style.cssText = "display:block;width:100%;height:100%";
    p.querySelectorAll("video, .jr-still, .pm-island").forEach((e) => e.remove()); p.querySelector(".pm-screen").prepend(img);
    li.append(p); stage.append(li);
  }
  document.body.append(stage);
  const css = document.createElement("style");
  css.textContent = `body > :not(.card-stage) { display: none !important; } html, body { overflow: hidden !important; }
    .card-stage { --u: 1px; position: fixed; inset: 0; display: flex; justify-content: center; align-items: center; gap: 62px;
      background: radial-gradient(60% 70% at 78% 12%, #ffc98d, transparent), linear-gradient(#fbe7ce, #f7cf9e) !important; }`;
  document.head.append(css);
}, PHONES);

// (PART=1/4: the first of four parts, so four can run at once)
const [part, parts] = (process.env.PART ?? "1/1").split("/").map(Number);
const frames = Math.min(LENGTH, Number(process.env.MAX ?? Infinity));
for (let i = part - 1; i < frames; i += parts) {
  await page.evaluate(([set]) => Promise.all(set.map(([id, n]) => { const im = document.getElementById(`card-${id}`); im.src = `/__card/${id}/${String(n).padStart(4, "0")}.jpg`; return im.decode(); })),
    [PHONES.map(({ id, from }) => [id, ((from + i) % LENGTH) + 1])]);
  await page.screenshot({ path: `${OUT}/f_${String(i + 1).padStart(4, "0")}.png` });
}
await browser.close();
console.log(`part ${part} of ${parts}: done`);
