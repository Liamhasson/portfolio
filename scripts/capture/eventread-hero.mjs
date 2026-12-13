// Records Eventread's main flow for the case study's hero: the search filled in (January 2027, Berlin, Rock, 500–1,500),
// the month's calendar arriving, then three nights opened, one of each level: 29 Jan Critical, 11 Jan Threat, 13 Jan
// Safe. The real app on its live listings, nothing staged: it stops if a source is down or a night changed its level.
// CDP screencast at 2x (3x for the phone); Playwright's recordVideo is 1x and soft. Headless.
// Usage: OUT=dir node scripts/capture/eventread-hero.mjs desktop|phone
//   -> $OUT/ev-<cut>/f*.jpg, list.txt (ffmpeg concat, each frame at its real duration), marks.json (seconds from the
//      first frame: when each step happened, to trim the waiting and to cut the posters)
// The edit (trim, loop, encodes, posters): scripts/capture/eventread-hero-cut.mjs
import { chromium } from "playwright";
import fs from "node:fs";

const cut = process.argv[2];
if (!["desktop", "phone"].includes(cut)) throw new Error("cut: desktop | phone");
const phone = cut === "phone";
const OUT = process.env.OUT;
if (!OUT) throw new Error("set OUT to a scratch folder");
const NIGHTS = [["29", "critical"], ["11", "threat"], ["13", "safe"]];

// desktop: the shape the hero's tray shows (1216 x 556 units), wide enough for the whole month under the app's fixed bar;
// phone: the calendar and the night's verdict together, plus that bar (BAR, cut off in the edit)
const BAR = 65;
const viewport = phone ? { width: 390, height: BAR + 600 } : { width: 1728, height: 790 };
const scale = phone ? 3 : 2;
const browser = await chromium.launch({ headless: true, args: [`--force-device-scale-factor=${scale}`] });
const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale });
const page = await ctx.newPage();

const dir = `${OUT}/ev-${cut}`;
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const cdp = await ctx.newCDPSession(page);
const stamps = [], marks = {};
let recording = false;
cdp.on("Page.screencastFrame", async (f) => {
  if (recording) {
    stamps.push(f.metadata.timestamp);
    fs.writeFileSync(`${dir}/f${String(stamps.length).padStart(5, "0")}.jpg`, Buffer.from(f.data, "base64"));
  }
  await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
const mark = (name) => { marks[name] = Date.now() / 1000; };
const wait = (ms) => page.waitForTimeout(ms);

/** The pointer, drawn over the page: an arrow in the app's ink, or a fingertip on the phone. The real mouse follows it,
 *  so hovers and clicks are the page's own. */
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
let at = { x: 0, y: 0 };
async function addPointer(x, y) {
  await page.evaluate(({ x, y, phone }) => {
    const c = document.createElement("div");
    c.id = "pointer";
    c.innerHTML = phone
      ? '<div style="width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(26,26,46,.28);border:1.5px solid rgba(255,255,255,.9)"></div>'
      : '<svg width="30" height="30" viewBox="0 0 24 24" style="display:block;margin:-3px 0 0 -5px"><path d="M4 2.5 L4 18.6 L8.2 14.9 L10.9 21 L13.7 19.8 L11 13.8 L16.6 13.4 Z" fill="#1a1a2e" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, { position: "fixed", left: "0", top: "0", zIndex: 2147483647, pointerEvents: "none", opacity: "0", transition: "opacity 250ms", transform: `translate(${x}px, ${y}px)` });
    c.firstChild.style.transition = "transform 110ms ease-out";
    c.firstChild.style.transformOrigin = phone ? "50% 50%" : "10% 5%";
    document.body.appendChild(c);
  }, { x, y, phone });
  at = { x, y };
  await page.mouse.move(x, y);
}
const show = (on) => page.evaluate((on) => { document.getElementById("pointer").style.opacity = on ? "1" : "0"; }, on);
async function moveTo(x, y, ms = 600) {
  const from = { ...at }, t0 = Date.now();
  for (;;) {
    const t = Math.min(1, (Date.now() - t0) / ms), k = ease(t);
    const px = from.x + (x - from.x) * k, py = from.y + (y - from.y) * k;
    await page.evaluate(([px, py]) => { document.getElementById("pointer").style.transform = `translate(${px}px, ${py}px)`; }, [px, py]);
    await page.mouse.move(px, py);
    if (t >= 1) break;
    await wait(12);
  }
  at = { x, y };
}
async function press(act = async () => { await page.mouse.down(); await page.mouse.up(); }) {
  const size = (s) => page.evaluate((s) => { document.getElementById("pointer").firstChild.style.transform = `scale(${s})`; }, s);
  await size(0.82); await wait(90);
  await act();
  await size(1);
}
/** Where to press on an element: its centre, or a share of its width. */
const spot = async (loc, kx = 0.5, ky = 0.5) => { const b = await loc.first().boundingBox(); return [b.x + b.width * kx, b.y + b.height * ky]; };
const go = async (loc, ms, kx, ky) => { await moveTo(...(await spot(loc, kx, ky)), ms); };
/** The page scrolled as a hand would, eased, until `top` is the first line in view. */
const scrollTo = (top, ms) => page.evaluate(({ top, ms }) => new Promise((done) => {
  const from = scrollY, t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - t0) / ms), k = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    window.scrollTo(0, from + (top - from) * k);
    if (t < 1) requestAnimationFrame(step); else done();
  };
  requestAnimationFrame(step);
}), { top, ms });
const topOf = (loc) => loc.first().evaluate((el) => el.getBoundingClientRect().top + scrollY);

// ---------- 1 the search ----------
await page.goto("https://eventread.vercel.app/", { waitUntil: "networkidle" });
await wait(1500); // the page's own entrance, done
await addPointer(phone ? 300 : 1420, phone ? 560 : 560);
recording = true;
mark("start");
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 94, maxWidth: viewport.width * scale, maxHeight: viewport.height * scale, everyNthFrame: 1 });
await wait(1700);
mark("scroll");
await show(true);
const when = page.getByRole("button", { name: /e\.g\. 18 Nov/ });
// the whole form and its button in view
await scrollTo((await topOf(page.getByText("When?"))) - 33 - BAR - (phone ? 18 : 24), 1100);
await go(when, 450, 0.6); await press();
await page.getByRole("button", { name: "Next month" }).waitFor();
await wait(330);
await go(page.getByRole("button", { name: "Next month" }), 450); await press();
const whole = page.getByRole("button", { name: /Whole month — January 2027/ });
await whole.waitFor(); await wait(180);
await go(whole, 420); await press();
await wait(330);
const city = page.getByPlaceholder("e.g. Berlin, Germany");
await go(city, 420, 0.4); await press();
await page.keyboard.type("Berlin", { delay: 65 });
const option = page.locator("li button, [role=option]").filter({ hasText: "Berlin" }).filter({ hasText: "Germany" });
await option.first().waitFor({ timeout: 15000 });
mark("cityListed");
await wait(200);
await go(option, 380, 0.3); await press();
await wait(220);
const genre = page.getByPlaceholder("e.g. Rock");
await go(genre, 380, 0.4); await press();
await page.keyboard.type("Rock", { delay: 65 });
const rock = page.locator("li button").filter({ hasText: /^Rock$/ });
await rock.first().waitFor(); await wait(160);
await go(rock, 320, 0.2); await press();
await wait(200);
// the room size is the system's own list, which a recording can't show: the value lands on the press
const cap = page.locator("select").first();
await go(cap, 380, 0.4); await press(() => cap.selectOption({ label: "500–1,500" }));
await wait(380);
const check = page.getByRole("button", { name: "Check for Conflicts" });
await go(check, 450); await wait(120);
mark("check");
await press();

// ---------- 2 the calendar arrives ----------
await page.waitForURL(/\/results/);
mark("results");
if (!phone) await moveTo(900, 560, 800); // off the panel, between the two columns
await page.getByText("live data").first().waitFor({ timeout: 40000 });
await page.waitForFunction(() => !document.body.innerText.includes("Checking") && document.querySelectorAll("button.aspect-square .sr-only").length > 27, null, { timeout: 40000 });
mark("loaded");
const body = await page.locator("body").innerText();
if (/couldn't be reached|sample data|Something broke|Not checked/i.test(body)) throw new Error("Eventread did not load cleanly");
if (!body.includes("Powered by JamBase")) throw new Error("JamBase missing");
const day = (d) => page.locator("button.aspect-square").filter({ hasText: new RegExp(`^${d}`) });
for (const [d, level] of NIGHTS) {
  const is = (await day(d).first().locator(".sr-only").textContent()).replace(", ", "");
  if (is !== level) throw new Error(`${d} Jan is ${is}, not ${level}: pick another night`);
}
await wait(700);
// the calendar's card from its top edge, the night's panel beside it (under it on the phone)
const card = page.locator("h3").filter({ hasText: "January 2027" }).locator("xpath=../..");
await scrollTo((await topOf(card)) - BAR - (phone ? 12 : 27), 900);
mark("calendar");
await wait(350);

// ---------- 3 red, orange, green ----------
for (const [d, level] of NIGHTS) {
  await go(day(d), 700, phone ? 0.5 : 0.55, phone ? 0.55 : 0.62);
  await press();
  mark(level);
  if (phone) { await wait(260); await show(false); } // the fingertip lifts, so the night's dot is seen
  await wait(level === "safe" ? 2600 : 1900);
  if (phone && level !== "safe") await show(true);
}
mark("end");
await cdp.send("Page.stopScreencast");
recording = false;
await wait(200);
const t0 = stamps[0];
fs.writeFileSync(`${dir}/list.txt`, stamps.map((t, i) => `file 'f${String(i + 1).padStart(5, "0")}.jpg'\nduration ${((stamps[i + 1] ?? marks.end) - t).toFixed(4)}`).join("\n") + `\nfile 'f${String(stamps.length).padStart(5, "0")}.jpg'\n`);
fs.writeFileSync(`${dir}/marks.json`, JSON.stringify(Object.fromEntries(Object.entries(marks).map(([k, v]) => [k, +(v - t0).toFixed(3)])), null, 2));
console.log(cut, stamps.length, "frames", fs.readFileSync(`${dir}/marks.json`, "utf8"));
await browser.close();
