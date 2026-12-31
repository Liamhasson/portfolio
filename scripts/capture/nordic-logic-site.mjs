// Records the live Nordic Logic site for its case study: the home page arriving in a window tall enough for the whole
// portal under it, the portal clicked through page by page, "Where the money hides" and "What this costs" used by a
// cursor, and three phone screens. (2026-12-06: the site parked its 3D hero film on Dec 5. The hero is now the title, a
// typed "No …" line and the client portal, still and clickable; the hero clip records that, the portal clip is new.)
// The real site, nothing staged; PostHog blocked so no visit reaches it. Chrome on the GPU (the dots and the 3D Why
// cards), CDP screencast at 2x (Playwright's recordVideo is 1x and soft). The cursor is the site's own, from the portal
// demo: Liam's purple arrow, eased the same way (850 ms, cubic-bezier(.45,0,.2,1)).
// Usage: [OUT=dir] node scripts/capture/nordic-logic-site.mjs hero|card|portal|money|pricing|phones|dots|peek
//   card   -> the home page's first screen (1440x900) for the index card and the laptop: no cursor, two whole cycles of
//             the line after the arrival, so a loop can start and end on a settled frame (its poster)
//   clips  -> $OUT/frames-nl-<clip>/list.txt (ffmpeg concat list, each frame at its real duration). The hero also
//             writes words.json: when each "No …" word finished typing, to cut a loop of exactly one cycle.
//   phones -> $OUT/nl-phone-{hero,breakdown,pricing}.png
//   dots   -> the dot grid alone (the page hidden over its canvas), 740x462 at 2x, the pointer drawing a figure eight
//             twice; loop.json marks the second pass, which closes on its own start (Brand's texture card)
//   peek   -> $OUT/nl-peek.png: the home page's title, line and buttons over the portal, framed 1.3:1 with room either
//             side, for the next-project card (shown cover-cropped from the top in a 1.3:1 frame on desktop)
// OUT defaults to test-results/work, Playwright's output folder, which the e2e suite empties: point it at a scratch
// folder. The cuts and encodes that made public/case-studies/nordic-logic/*.mp4 are in the commit messages.
import { chromium } from "playwright";
import fs from "node:fs";

const SITE = "https://nordic-logic.vercel.app/";
const clip = process.argv[2];
if (!["hero", "card", "portal", "money", "pricing", "phones", "dots", "peek"].includes(clip)) throw new Error("clip: hero | card | portal | money | pricing | phones | dots | peek");
const OUT = process.env.OUT ?? "test-results/work";
fs.mkdirSync(OUT, { recursive: true });

/** In the page: the "No …" word on screen when it is whole (the site's ErrorPill.tsx list), else null. */
const wholeWord = () => {
  const w = document.querySelector('[aria-hidden="true"][class*="ErrorPill_lead"] [class*="ErrorPill_word"]')?.textContent ?? "";
  return ["setup fee", "monthly fee", "minimum", "add-on fees", "fee unless we recover"].includes(w) ? w : null;
};

const gpu = ["--use-angle=metal", "--ignore-gpu-blocklist"];
// the screencast ignores deviceScaleFactor; the 2x has to be forced on the browser
const browser = await chromium.launch({ channel: "chrome", headless: true, args: clip === "phones" ? gpu : [...gpu, "--force-device-scale-factor=2"] });

if (clip === "phones") {
  // An iPhone 15's CSS size at 3x. On a phone the hero ends on a crop of the portal (PhonePortal), not all of it.
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.route(/\/ingest\//, (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(SITE, { waitUntil: "networkidle" });
  // a whole word on the line, never one half typed: wait for the next word to land, then shoot while it holds
  const now = await page.evaluate(wholeWord);
  await page.waitForFunction(`(${wholeWord})() && (${wholeWord})() !== ${JSON.stringify(now)}`, null, { polling: 30, timeout: 30000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/nl-phone-hero.png` });
  if (process.env.HERO_ONLY) { await browser.close(); process.exit(0); }
  for (const [id, name] of [["breakdown", "breakdown"], ["pricing", "pricing"]]) {
    await page.evaluate((id) => {
      const el = document.getElementById(id);
      const sec = el.closest("section") ?? el;
      // (the breakdown sits lower, so the picture does not end on the dark section under it)
      window.scrollTo(0, sec.getBoundingClientRect().top + window.scrollY - (id === "breakdown" ? 152 : 24));
    }, id);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/nl-phone-${name}.png` });
  }
  await browser.close();
  process.exit(0);
}

if (clip === "peek") {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1320 }, deviceScaleFactor: 2 });
  await ctx.route(/\/ingest\//, (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(SITE, { waitUntil: "networkidle" });
  // "setup fee" whole on the line, the first word, as the title reads in the case study's own still
  await page.waitForFunction(`(${wholeWord})() === "setup fee"`, null, { polling: 30, timeout: 60000 });
  await page.waitForTimeout(600);
  const h1 = await page.locator("h1").first().boundingBox();
  const w = h1.width + 2 * 96;
  const clipBox = { x: h1.x - 96, y: h1.y - 56, width: w, height: w / 1.3 };
  await page.screenshot({ path: `${OUT}/nl-peek.png`, clip: clipBox });
  console.log("peek", JSON.stringify(clipBox));
  await browser.close();
  process.exit(0);
}

const dir = `${OUT}/frames-nl-${clip}`;
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
// The hero needs the whole portal in frame (its bottom sits at 1265 px at 1440 wide). The portal clip scrolls the
// portal 24 px under the nav and is cropped to its window later: crop=2304:1566:288:194 at 2x. The two sections are
// cropped to 16:10 under the nav (88 px when it turns Onyx over "Where the money hides"), the same 16:10 as the case
// study's denial film: crop=2824:1765:28:180 at 2x.
const NAV = 73;
const viewport = clip === "dots" ? { width: 740, height: 462 } : clip === "hero" ? { width: 1440, height: 1320 } : clip === "card" ? { width: 1440, height: 900 } : { width: 1440, height: NAV + 900 };
const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2 });
await ctx.route(/\/ingest\//, (r) => r.abort());
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
const stamps = [];
let recording = false;
cdp.on("Page.screencastFrame", async (f) => {
  if (recording) {
    stamps.push(f.metadata.timestamp);
    fs.writeFileSync(`${dir}/f${String(stamps.length).padStart(5, "0")}.jpg`, Buffer.from(f.data, "base64"));
  }
  await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
const start = async () => {
  recording = true;
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: viewport.width * 2, maxHeight: viewport.height * 2, everyNthFrame: 1 });
};

/** The site's cursor, drawn over the page; the real mouse follows it so hovers and clicks are the page's own. */
const MOVE = 850;
async function addCursor(x, y) {
  await page.evaluate(({ x, y, MOVE }) => {
    const c = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    c.id = "nl-cursor";
    c.setAttribute("width", "40"); c.setAttribute("height", "40"); c.setAttribute("viewBox", "0 0 40 40");
    c.innerHTML = '<path d="M4 4 L36 17 L21 21 L16 36 Z" fill="#a24fe0" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>';
    Object.assign(c.style, {
      position: "fixed", left: "-4px", top: "-4px", zIndex: 2147483647, pointerEvents: "none", opacity: "0",
      filter: "drop-shadow(0 3px 6px rgba(12,17,22,.25))", transform: `translate(${x}px, ${y}px)`,
      transition: `transform ${MOVE}ms cubic-bezier(0.45, 0, 0.2, 1), opacity 300ms`,
    });
    document.body.appendChild(c);
  }, { x, y, MOVE });
  await page.mouse.move(x, y);
  at = { x, y };
}
const cursorShow = (on) => page.evaluate((on) => { document.getElementById("nl-cursor").style.opacity = on ? "1" : "0"; }, on);
// cubic-bezier(.45,0,.2,1) sampled for the real mouse, so the page's hover follows the drawn tip
function ease(t) {
  let lo = 0, hi = 1, u = t;
  for (let i = 0; i < 20; i++) { u = (lo + hi) / 2; const x = 3 * 0.45 * u * (1 - u) ** 2 + 3 * 0.2 * u * u * (1 - u) + u ** 3; if (x < t) lo = u; else hi = u; }
  return 3 * 0 * u * (1 - u) ** 2 + 3 * 1 * u * u * (1 - u) + u ** 3;
}
let at = { x: 0, y: 0 };
async function moveTo(x, y, ms = MOVE) {
  await page.evaluate(({ x, y, ms }) => {
    const c = document.getElementById("nl-cursor");
    c.style.transitionDuration = `${ms}ms, 300ms`;
    c.style.transform = `translate(${x}px, ${y}px)`;
  }, { x, y, ms });
  const from = { ...at };
  const t0 = Date.now();
  for (;;) {
    const t = Math.min(1, (Date.now() - t0) / ms);
    const k = ease(t);
    await page.mouse.move(from.x + (x - from.x) * k, from.y + (y - from.y) * k);
    if (t >= 1) break;
    await page.waitForTimeout(16);
  }
  at = { x, y };
}
const centre = (loc) => loc.first().evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
const click = async () => { await page.mouse.down(); await page.mouse.up(); };

await page.goto("about:blank");
if (clip === "hero" || clip === "card") {
  // When each word finished typing, on the screencast's clock (seconds since the epoch).
  await page.addInitScript(() => {
    window.__words = [];
    let last = null;
    const tick = () => {
      const w = document.querySelector('[aria-hidden="true"][class*="ErrorPill_lead"] [class*="ErrorPill_word"]')?.textContent ?? "";
      const whole = ["setup fee", "monthly fee", "minimum", "add-on fees", "fee unless we recover"].includes(w) ? w : null;
      if (whole && whole !== last) window.__words.push([whole, Date.now() / 1000]);
      last = whole;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await start();
  await page.goto(SITE, { waitUntil: "networkidle" });
  if (!(await page.locator("body").innerText()).includes("Your carriers owe you.")) throw new Error("hero did not load");
  // One gesture, during the first two words: the cursor comes in over the dots on the right, rests on the main button
  // (its hover is the page's own), and leaves over the dots on the left. Then nothing but the line, to a full cycle.
  if (clip === "hero") {
    await addCursor(1330, 560);
    await page.waitForTimeout(1800);
    await cursorShow(true);
    await moveTo(1010, 470, 1700);
    const cta = await centre(page.locator("#hero-cta a").first());
    await moveTo(cta.x + 30, cta.y + 8, 1500);
    await page.waitForTimeout(2200);
    await moveTo(260, 560, 2400);
    await cursorShow(false);
  }
  // until "setup fee" has been typed a second time (the card: a third), plus a hold
  await page.waitForFunction((n) => window.__words.filter(([w]) => w === "setup fee").length >= n, clip === "card" ? 3 : 2, { polling: 100, timeout: 90000 });
  await page.waitForTimeout(2500);
  fs.writeFileSync(`${dir}/words.json`, JSON.stringify(await page.evaluate(() => window.__words)));
} else if (clip === "dots") {
  await page.goto(SITE, { waitUntil: "networkidle" });
  // only the fixed dot canvas shows: the page above it is hidden, the paper colour stays
  await page.addStyleTag({ content: "body * { visibility: hidden !important; } canvas.fixed { visibility: visible !important; }" });
  await page.mouse.move(-20, 231);
  await page.waitForTimeout(1500);
  const T = 8000;
  const at = (ms) => {
    const a = (2 * Math.PI * ms) / T;
    return { x: 370 + 250 * Math.sin(a), y: 231 + 130 * Math.sin(2 * a) };
  };
  await start();
  const marks = [];
  for (let pass = 0; pass < 2; pass++) {
    marks.push(Date.now() / 1000);
    const t0 = Date.now();
    for (;;) {
      const ms = Date.now() - t0;
      if (ms >= T) break;
      const p = at(ms);
      await page.mouse.move(p.x, p.y);
      await page.waitForTimeout(8);
    }
  }
  marks.push(Date.now() / 1000);
  fs.writeFileSync(`${dir}/loop.json`, JSON.stringify(marks));
  await page.waitForTimeout(300);
} else if (clip === "portal") {
  await page.goto(SITE, { waitUntil: "networkidle" });
  // the portal 24 px under the 73 px nav (which stays on top) in a 973 px window: all 783 px of it in frame
  await page.evaluate((top) => {
    const w = document.querySelector('[class*="Portal_window"]');
    window.scrollTo(0, w.getBoundingClientRect().top + window.scrollY - top);
  }, NAV + 24);
  await page.waitForTimeout(3000); // (the site eases even a scripted scroll)
  const box = await page.locator('[class*="Portal_window"]').first().boundingBox();
  if (Math.abs(box.y - (NAV + 24)) > 1) throw new Error(`the portal sits at ${box.y}, not ${NAV + 24}`);
  const win = page.locator('[class*="Portal_window"]').first();
  const nav = (name) => centre(win.getByRole("button", { name, exact: true }).or(win.getByRole("link", { name, exact: true })));
  const content = await centre(win.locator('[class*="Portal_content"]'));
  const REST = { x: 1236, y: 845 };
  await addCursor(REST.x, REST.y);
  await page.waitForTimeout(1500);
  await start();
  await page.waitForTimeout(1400); // Overview, at rest: the loop's first and last frame
  await cursorShow(true);
  const go = async (name, hold) => {
    const p = await nav(name);
    await moveTo(p.x - 20, p.y + 2);
    await page.waitForTimeout(160);
    await click();
    await page.waitForTimeout(hold);
  };
  const scrollContent = async (dy, steps = 12) => {
    await moveTo(content.x + 120, content.y + 120, 700);
    for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await page.waitForTimeout(40); }
  };
  await go("Disputes", 1500);
  await scrollContent(520);
  await page.waitForTimeout(1300);
  await go("Savings", 1500);
  await scrollContent(170, 8);
  await page.waitForTimeout(1400);
  await go("Documents", 2000);
  await go("Report a claim", 2000);
  await go("Contact", 1100);
  const faq = await centre(win.getByText("How do I read my savings?", { exact: true }));
  await moveTo(faq.x - 140, faq.y + 2);
  await page.waitForTimeout(160);
  await click();
  await page.waitForTimeout(2200);
  await go("Overview", 900);
  await moveTo(REST.x, REST.y);
  await cursorShow(false);
  await page.waitForTimeout(1400);
} else {
  await page.goto(SITE, { waitUntil: "networkidle" });
  const id = clip === "money" ? "money" : "pricing";
  // Centres the section's heading-to-last-row block in the 900 px under the nav (measured 2026-10-26: money 3216-3867,
  // pricing 4823-5580, section tops 3106 and 4713). Only scrolled; nothing on the page is changed.
  await page.evaluate(({ id, back }) => {
    const el = document.getElementById(id);
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - back);
  }, { id, back: id === "money" ? 88 : 19 });
  await page.waitForTimeout(3000); // reveals done, row one open / calculator at its default
  // The calculator's drag starts and ends on the x that gives its default back (pressing the track sets the value under
  // the pointer), so the loop closes on the same $500,000 it opens on. Found before recording starts.
  let slider;
  if (clip === "pricing") {
    const range = page.locator('#pricing input[type="range"]').first();
    const box = await range.boundingBox();
    const value = await range.evaluate((el) => ({ v: +el.value, min: +el.min, max: +el.max }));
    const xAt = (v) => box.x + 10 + ((v - value.min) / (value.max - value.min)) * (box.width - 20);
    const y = box.y + box.height / 2;
    const read = () => range.evaluate((el) => +el.value);
    let grab = null;
    for (let dx = 0; dx <= 24 && grab === null; dx++) {
      for (const x of dx ? [xAt(value.v) + dx, xAt(value.v) - dx] : [xAt(value.v)]) {
        await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.up();
        if ((await read()) === value.v) { grab = x; break; }
      }
    }
    if (grab === null) throw new Error("no x on the slider gives its default back");
    slider = { grab, y: y + 6, up: xAt(value.v + (value.max - value.v) * 0.55), down: xAt(value.min + (value.v - value.min) * 0.35) };
  }
  await addCursor(1370, 930);
  await page.waitForTimeout(2500);
  await start();
  await page.waitForTimeout(600);
  await cursorShow(true);
  if (clip === "money") {
    for (const key of ["fuel", "duplicate", "address", "residential", "dim"]) {
      const p = await centre(page.locator(`[aria-controls="money-${key}"]`));
      await moveTo(p.x - 40, p.y + 4);
      await page.waitForTimeout(150);
      await click();
      await page.waitForTimeout(2300);
    }
  } else {
    await moveTo(slider.grab, slider.y);
    await page.waitForTimeout(250);
    await page.mouse.down();
    await moveTo(slider.up, slider.y, 1800);
    await page.waitForTimeout(900);
    await moveTo(slider.down, slider.y, 2200);
    await page.waitForTimeout(900);
    await moveTo(slider.grab, slider.y, 1400);
    await page.mouse.up();
    await page.waitForTimeout(1600);
  }
  await moveTo(1370, 930);
  await cursorShow(false);
  await page.waitForTimeout(1200);
}
await cdp.send("Page.stopScreencast");
await browser.close();
// the screencast only sends a frame when something changes: give each its real duration
const first = clip === "hero" || clip === "card" ? stamps.findIndex((_, i) => fs.statSync(`${dir}/f${String(i + 1).padStart(5, "0")}.jpg`).size > 40000) : 0; // skip about:blank
const list = stamps.slice(first).map((t, i, a) => `file 'f${String(first + i + 1).padStart(5, "0")}.jpg'\nduration ${((a[i + 1] ?? t + 1 / 30) - t).toFixed(4)}`);
fs.writeFileSync(`${dir}/list.txt`, list.join("\n") + "\n");
fs.writeFileSync(`${dir}/t0.txt`, String(stamps[first]));
console.log(clip, "frames", stamps.length - first, "seconds", (stamps.at(-1) - stamps[first]).toFixed(1), `-> ${dir}/list.txt`);
