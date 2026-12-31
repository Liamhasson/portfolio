// Captures the live Eventread on a phone, for the case study's ending: the search, a month in London, a night in it.
// Usage: node scripts/capture/eventread-phone.mjs [out dir] [night, e.g. 2027-02-13]
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const [OUT = "public/case-studies/eventread", day = "2027-02-13"] = process.argv.slice(2);
const q = new URLSearchParams({ city: "London", country: "United Kingdom", countryCode: "GB", placeId: "cs-london", lat: "51.5074", lon: "-0.1278", date: `${day.slice(0, 7)}-01`, day, range: "month", genre: "Rock", capacity: "1000" });
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const open = async (path) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  page.setDefaultTimeout(20000);
  await page.goto(`https://eventread.vercel.app${path}`, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  return page;
};
const shot = (page, n) => page.screenshot({ path: `${OUT}/phone-${n}.jpg`, type: "jpeg", quality: 84 });
const to = async (page, text) => {
  await page.getByText(text).filter({ visible: true }).last().evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 92));
  await page.waitForTimeout(700);
};
await Promise.all([
  open("/").then((p) => shot(p, "search")),
  (async () => {
    const p = await open(`/results?${q}`);
    await p.waitForFunction(() => !document.body.innerText.includes("Checking"));
    await p.waitForTimeout(1500);
    const text = await p.locator("body").innerText();
    if (/couldn.t be reached|sample data|no coverage/.test(text)) throw new Error("not loaded cleanly; nothing saved");
    console.log((await p.locator("button[aria-label]").evaluateAll((b) => b.map((x) => x.getAttribute("aria-label")).filter((l) => /critical/i.test(l)))).slice(0, 12));
    await shot(p, "month");
    await to(p, new Date(`${day}T00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
    await shot(p, "night");
  })(),
]);
await browser.close();
