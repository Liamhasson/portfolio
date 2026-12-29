// Films one step of one of Orbit's classes, picture by picture, on a clock that only moves when told to: an exact 60 a
// second at the app's own pace, 804 x 1748, headless. For the three tests after the hero (shown.tsx, 29 Dec 2026).
//   ORBIT_APP=<the app's folder> OUT=<folder> node scripts/capture/orbit-class-take.mjs however transitions s2 sat 12.2
//   ... tea us-independence v3 us 7.6      ... umbrella rights r4 uk 6.8      then: OUT=<folder> python3 scripts/capture/orbit-three-tests-join.py
// The phone's own bars are left out and kept apart (bars.png), so they stay while the screens change.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("@playwright/test");
const APP = process.env.ORBIT_APP, [name, q, id, test, secs, fps = 60, prev = ''] = process.argv.slice(2), OUT = `${process.env.OUT}/${name}/`;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" }, GO = "  // ====================== go ======================";
const HANDLE = `window.__walk = { get s() { return { id: step && step.id, wait: step && step.wait, run: !!runner, screen }; }, jump(id) { for (const draw of klass.drawsBefore(id)) if (!board.has(draw.id)) applyBoard({ draw }, true); render(klass.resume(id)); }, next: () => onNext(), right() { onAnswer((step.question.choices.find(c => c.right) || step.question.choices[0]).id); } };\n`;
const srv = http.createServer((r0, r) => { let u = decodeURIComponent(r0.url.split("?")[0]); if (u === "/") u = "/index.html"; fs.readFile(APP + u, (e, d) => { if (u === "/js/flow.js") d = String(d).replace(GO, HANDLE + GO); r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(u)] || "application/octet-stream" }); r.end(d); }); });
await new Promise(d => srv.listen(0, "127.0.0.1", d)); const U = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch({ headless: true });
const c = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: "block" }), p = await c.newPage(); p.on("pageerror", e => console.log("ERR", e.message));
await p.clock.install({ time: new Date("2026-12-29T09:41:00") });
await p.goto(U + "/manifest.webmanifest"); await p.evaluate(t => localStorage.setItem("orbit.state.v1", JSON.stringify({ v: 1, test: t, testDate: null, due: [], dateAsked: true, setup: {}, filed: "after" })), test);
await p.goto(`${U}/index.html?class=${q}&in=phone`);
await p.evaluate(() => { const own = new WeakMap(); window.__anim = dt => { for (const a of document.getAnimations()) { if (!own.has(a)) { own.set(a, window.__on ? 0 : a.currentTime || 0); a.pause(); } const e = a.effect && a.effect.getComputedTiming().endTime, t = own.get(a) + dt * (a.playbackRate || 1); own.set(a, t); if (e !== Infinity && t >= e) a.finish(); else a.currentTime = t; } window.__on = true; }; });
const step = async ms => { await p.clock.runFor(ms); await p.evaluate(d => window.__anim(d), ms); };
await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1500)); for (let i = 0; i < 120; i++) await step(33);
await p.waitForFunction(() => window.__walk && window.__walk.s.id, null, { timeout: 9000 });
if (!prev) await p.evaluate(k => window.__walk.jump(k), id);
else { await p.evaluate(k => window.__walk.jump(k), prev); let last = ""; for (let i = 0; i < 900; i++) { await step(33); const s = await p.evaluate(() => window.__walk.s), k = JSON.stringify(s); if (k !== last) console.log(name, i, last = k); if (s.id === id) break; if (i % 30 === 29) await p.evaluate(() => { const w = window.__walk.s.wait; if (w === "answer") window.__walk.right(); else if (w === "next") window.__walk.next(); }); } }
if (name === "umbrella") { await p.evaluate(() => { document.body.style.setProperty("background", "transparent"); document.documentElement.style.setProperty("background", "transparent"); for (const e of document.body.children) if (!e.classList.contains("phone-bars")) e.dataset.h = e.style.visibility || "-", e.style.visibility = "hidden"; const st = document.createElement("style"); st.id = "hh"; st.textContent = "html,body{background:transparent!important}body>:not(.phone-bars),body>:not(.phone-bars) *{visibility:hidden!important}body::before,body::after,html::before,html::after{display:none!important}"; document.head.append(st); });
  await p.screenshot({ path: OUT + "../bars.png", omitBackground: true }); await p.evaluate(() => { document.getElementById("hh").remove(); document.body.style.removeProperty("background"); document.documentElement.style.removeProperty("background"); for (const e of document.body.children) if (e.dataset.h) e.style.visibility = e.dataset.h === "-" ? "" : e.dataset.h; }); }
await p.evaluate(() => { document.querySelector(".phone-bars").style.opacity = 0; });
const n = Math.round(secs * fps), t0 = Date.now(); let acc = 0;
for (let i = 0; i < n; i++) { const want = Math.round((i + 1) * 1000 / fps); await step(want - acc); acc = want; await p.screenshot({ path: `${OUT}${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 96 }); }
console.log(name, n, "frames", ((Date.now() - t0) / 1000).toFixed(1), "s", JSON.stringify(await p.evaluate(() => window.__walk.s)));
await b.close(); process.exit();
