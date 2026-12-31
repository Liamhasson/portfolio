// The browser drawn round a site on the hero's laptop: node hero-laptop-browser.mjs out.png
import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 147 } });
await page.goto(new URL("hero-laptop-browser.html", import.meta.url).href);
await page.screenshot({ path: process.argv[2] });
await browser.close();

