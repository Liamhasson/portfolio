// Someone looking round a site, filmed: node hero-laptop-site.mjs <the approved site's address> out.mp4
// The page moves when the fingers in the filmed plate do (1.0, 2.8, 3.4 and 5.3 s), and stops on the channel map.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const [url, out] = process.argv.slice(2);
const SECONDS = 9.2;
const LEAD = 0.8;   // trimmed off the front of the film: the villains on the map are then out again when the plate ends
const FLICKS = [[0.85, 800], [2.65, 620], [3.25, 620], [5.15, 75]].map(([at, by]) => [at + LEAD, by]);
const CURSOR = [[0, 905, 585], [20, 905, 585]];   // both fingers scroll, so the arrow rests

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist", "--hide-scrollbars", "--force-device-scale-factor=1.27"] });
const page = await (await browser.newContext({ viewport: { width: 1512, height: 866 }, deviceScaleFactor: 1.27 })).newPage();
await page.goto(url, { waitUntil: "load" });
await page.evaluate(() => {
  const arrow = document.createElement("div");
  arrow.innerHTML = '<svg width="17" height="24" viewBox="0 0 17 24"><path d="M1 1v18l4.6-4.3 3 7 3.2-1.4-3-6.8H15z" fill="#111" stroke="#fff" stroke-width="1.4"/></svg>';
  arrow.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none";
  document.body.append(arrow);
  addEventListener("mousemove", (e) => { arrow.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }, { passive: true });
});
for (const y of [900, 2200, 0]) { await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y); await page.waitForTimeout(700); }   // everything loaded before the take
await page.waitForTimeout(1500);

const dir = `${out}.frames`;
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const cdp = await page.context().newCDPSession(page), frames = [];
cdp.on("Page.screencastFrame", (f) => {
  const file = `${dir}/${String(frames.length).padStart(5, "0")}.jpg`;
  writeFileSync(file, Buffer.from(f.data, "base64")); frames.push([file, f.metadata.timestamp]);
  cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 94, everyNthFrame: 1 });
const scrolling = page.evaluate(([flicks, seconds]) => new Promise((done) => {
  const start = performance.now(); let last = 0, y = 0;
  const run = (t, at) => (t <= at ? 0 : 1 - Math.exp(-((t - at) ** 1.25) / 0.17));
  requestAnimationFrame(function step() {
    const t = (performance.now() - start) / 1000;
    for (const [at, by] of flicks) y += by * (run(t, at) - run(last, at));
    y = Math.max(0, y); last = t; scrollTo({ top: y, behavior: "instant" });
    if (t < seconds) requestAnimationFrame(step); else done();
  });
}), [FLICKS, SECONDS]);
const began = Date.now();
for (let t = 0; t < SECONDS; t = (Date.now() - began) / 1000) {
  const i = CURSOR.findLastIndex(([at]) => at <= t), [a, ax, ay] = CURSOR[i], [b, bx, by] = CURSOR[i + 1];
  const u = Math.min(1, (t - a) / Math.min(b - a, 0.8)), e = u * u * (3 - 2 * u);
  await page.mouse.move(ax + (bx - ax) * e, ay + (by - ay) * e); await page.waitForTimeout(12);
}
await scrolling; await cdp.send("Page.stopScreencast"); await browser.close();
writeFileSync(`${dir}/list.txt`, frames.map(([file, at], i) => `file '${file}'\nduration ${Math.max(0.001, (frames[i + 1]?.[1] ?? at + 0.1) - at).toFixed(4)}`).join("\n"));
execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", `${dir}/list.txt`, "-vf", "fps=60,scale=1920:1100:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-crf", "12", "-an", out]);
console.log(frames.length, "frames caught over", (frames.at(-1)[1] - frames[0][1]).toFixed(1), "s"); rmSync(dir, { recursive: true });
