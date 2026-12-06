// Orbit's moods, moving (round 3, spec 2026-12-06 §5): each of his 12 moods, and the comic's two Orbit panels, as a
// seamless loop recorded from his own engine on the public preview's character page (the same commit as the snapshot).
// Headless Chrome on the GPU. For each mood: its pill is clicked the way the page's own pills do it, 2.4 s to settle,
// then a 40 s screencast on the tile's own ground; the frames are cut to the moods' shared box around his body (the box
// orbit-poses.mjs gives the PNGs, so he sits where the stills have him), and orbit-loop-match.mjs picks the 4 to 10 s
// stretch whose end meets its start most closely, closed with a hard cut. Always one way (Liam, round 4: never there
// and back). Where the cut would show, the end is blended into the start over half a second instead.
// The comic: Thinking (panel 2) and Explain (panel 3) the same way at 4x on the panel's ground, 3.5 to 5 s, placed as
// orbit-poses.mjs places them in the stills; panel 3's leaning board phone is laid over him, as in the still.
// Usage: [REUSE=1] node scripts/capture/orbit-mood-loops.mjs [moods|comic|all]
//   -> public/case-studies/orbit/poses/<mood>.{mp4,webm,jpg}, public/case-studies/orbit/comic/panel-{2,3}.{mp4,webm,jpg}
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { assertPinned } from "./orbit-pin.mjs";
import { bestLoop } from "./orbit-loop-match.mjs";

const PREVIEW = "https://orbit-git-studio-learning-app-liamhasson-2414s-projects.vercel.app";
const FPS = 30;
const POSES = [["calm", "Calm"], ["search", "Searching"], ["think", "Thinking"], ["combo", "Combo"], ["explain", "Explain"], ["proud", "Proud"],
  ["sleep", "Sleeping"], ["wrong", "Wrong"], ["focus", "Again"], ["stuck", "Stuck"], ["shelter", "Still stuck"], ["recovered", "Got it"]];
/** The grounds the loops are recorded on: the mood tiles' (orbit.css .character --ground) and the comic panels' (--panel). */
const TILE = "#171a2e", PANEL = "#151a30";
/** The moods' shared box at 2x (orbit-poses.mjs: 463 x 439), cut to even sides for the encoders. */
const BOX = { w: 462, h: 438 };
const SCRATCH = "test-results/orbit-mood-loops";
/** The biggest seam (in ordinary frame steps) a hard cut may have; above it the loop's end is blended into its start. */
const SEAMLESS = 3;
/** The blend, in frames (0.5 s). */
const BLEND = 15;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function ff(args) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
}

/** His body's centre in a frame on a plain ground: the widest disc among the pixels that differ from the ground. */
async function bodyCentre(file, ground) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const [gr, gg, gb] = [1, 3, 5].map((i) => parseInt(ground.slice(i, i + 2), 16));
  const w = info.width, h = info.height, INF = 1e9, d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = Math.abs(data[i * 3] - gr) + Math.abs(data[i * 3 + 1] - gg) + Math.abs(data[i * 3 + 2] - gb) > 90 ? INF : 0;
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
  return { cx: Math.round(sx / n), cy: Math.round(sy / n) };
}

/** The character page at this scale on this ground, the pills and his line kept in the layout but not drawn. */
async function openPage(browser, scale, ground) {
  const ctx = await browser.newContext({ viewport: { width: 520, height: 760 }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  await page.goto(`${PREVIEW}/character.html`, { waitUntil: "networkidle" });
  await sleep(1500);
  await page.addStyleTag({ content: `html,body{background:${ground}!important} .moods,.say,.corner{opacity:0!important;pointer-events:none!important}` });
  return { ctx, page, cdp: await ctx.newCDPSession(page) };
}

/** Clicks a mood's pill, lets it settle, and screencasts `seconds` of him into a constant-rate master. */
async function take({ page, cdp }, label, seconds, dir, scale) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const ok = await page.evaluate((label) => {
    const b = [...document.querySelectorAll(".moods button")].find((x) => x.innerText.trim() === label);
    b?.click();
    return !!b;
  }, label);
  if (!ok) throw new Error(`no pill called ${label}`);
  await sleep(2400);
  const frames = [];
  const on = async (f) => {
    const file = `f${String(frames.length + 1).padStart(5, "0")}.jpg`;
    frames.push({ t: f.metadata.timestamp, file });
    fs.writeFileSync(`${dir}/${file}`, Buffer.from(f.data, "base64"));
    await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  };
  cdp.on("Page.screencastFrame", on);
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: 520 * scale, maxHeight: 760 * scale, everyNthFrame: 1 });
  await sleep(seconds * 1000);
  await cdp.send("Page.stopScreencast").catch(() => {});
  cdp.off("Page.screencastFrame", on);
  if (frames.length < 30) throw new Error(`${label}: only ${frames.length} frames`);
  const t0 = frames[0].t, total = frames.at(-1).t - t0 + 1 / FPS;
  const list = frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(1 / 120, ((frames[i + 1]?.t ?? t0 + total) - f.t)).toFixed(4)}`);
  list.push(`file '${frames.at(-1).file}'`);
  fs.writeFileSync(`${dir}/list.txt`, list.join("\n") + "\n");
  ff(["-f", "concat", "-safe", "0", "-i", `${dir}/list.txt`, "-vf", `fps=${FPS},format=yuv420p`, "-c:v", "libx264", "-crf", "8", "-preset", "veryfast", `${dir}/master.mp4`]);
  console.log(label, "frames", frames.length, "seconds", total.toFixed(1), "fps", (frames.length / total).toFixed(1));
  return { master: `${dir}/master.mp4`, first: `${dir}/${frames[Math.min(frames.length - 1, 30)].file}`, seconds: total };
}

/** REUSE=1: the loops cut again from the takes already in the scratch folder (no browser time), e.g. after a change to
    how a loop is closed. */
const REUSE = process.env.REUSE === "1";
function reuse(dir) {
  const seconds = Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `${dir}/master.mp4`], { encoding: "utf8" }).stdout);
  return { master: `${dir}/master.mp4`, first: `${dir}/f00031.jpg`, seconds };
}

/** The take cut to a box around his body, then its most seamless stretch as a hard-cut loop: `${dir}/loop.mp4`. */
async function loopOf(t, dir, box, ground, min, max) {
  const c = await bodyCentre(t.first, ground);
  const x = Math.max(0, c.cx - box.w / 2), y = Math.max(0, c.cy - box.h / 2);
  ff(["-i", t.master, "-vf", `crop=${box.w}:${box.h}:${x}:${y}`, "-c:v", "libx264", "-crf", "8", "-preset", "veryfast", "-pix_fmt", "yuv420p", `${dir}/box.mp4`]);
  const even = (v) => Math.round(v / 2) * 2;
  const face = { x: even(box.w * 0.3), y: even(box.h * 0.28), w: even(box.w * 0.4), h: even(box.h * 0.4) };
  const opts = { skip: 0.2, min, max, region: { x: 0, y: 0, w: box.w, h: box.h }, face };
  const cut = bestLoop(`${dir}/box.mp4`, 0, t.seconds - 0.1 - BLEND / FPS, opts, FPS);   // room for the blend past the end
  const [a, b] = cut, seam = cut.seam;
  const x264 = ["-c:v", "libx264", "-crf", "8", "-preset", "veryfast", "-pix_fmt", "yuv420p"];
  const L = Math.round((b - a) * FPS);
  if (seam <= SEAMLESS) {
    console.log(`${dir}: one-way loop, hard cut, seam ${seam.toFixed(2)} frame steps`);
    ff(["-ss", a.toFixed(4), "-i", `${dir}/box.mp4`, "-frames:v", String(L), ...x264, `${dir}/loop.mp4`]);
    return `${dir}/loop.mp4`;
  }
  // the cut would show (his spheres wander and never come back): still one way, its last BLEND frames carried on past
  // the end and blended into its first, so the loop ends where it starts. His body and face match at the seam (the
  // finder weighs the face); only the spheres drift back into place.
  const F = Math.min(BLEND, Math.floor(L / 3));
  console.log(`${dir}: one-way loop, ${F}-frame blend, seam ${seam.toFixed(2)} frame steps`);
  ff(["-ss", a.toFixed(4), "-i", `${dir}/box.mp4`, "-filter_complex",
    `[0:v]trim=end_frame=${L + F},setpts=PTS-STARTPTS,split=3[x][y][z];` +
    `[x]trim=end_frame=${F},setpts=PTS-STARTPTS[head];[y]trim=start_frame=${F}:end_frame=${L},setpts=PTS-STARTPTS[body];` +
    `[z]trim=start_frame=${L}:end_frame=${L + F},setpts=PTS-STARTPTS[tail];` +
    `[tail][head]xfade=transition=fade:duration=${(F / FPS).toFixed(4)}:offset=0[seam];[seam][body]concat=n=2:v=1[o]`,
    "-map", "[o]", "-frames:v", String(L), ...x264, `${dir}/loop.mp4`]);
  return `${dir}/loop.mp4`;
}

function encode(loop, out, width) {
  const r = spawnSync("bash", ["scripts/encode-video.sh", loop, out, String(width), "0", "0"], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  process.stdout.write(r.stdout);
}

async function moods(browser) {
  const s = REUSE ? null : await openPage(browser, 2, TILE);
  try {
    for (const [mood, label] of POSES) {
      const dir = `${SCRATCH}/${mood}`;
      const t = REUSE ? reuse(dir) : await take(s, label, 50, dir, 2);
      encode(await loopOf(t, dir, BOX, TILE, 4, 12), `public/case-studies/orbit/poses/${mood}`, BOX.w);
    }
  } finally { await s?.ctx.close(); }
}

/** The comic's Orbit panels: him at 4x on the panel's ground, scaled and placed as orbit-poses.mjs places the stills'. */
async function comic(browser) {
  const s = REUSE ? null : await openPage(browser, 4, PANEL);
  const B4 = { w: BOX.w * 2, h: BOX.h * 2 };
  const PW = 900, PH = 1126;   // the panel art is 900 x 1125; the encoders need even sides, and the page covers the panel either way
  try {
    const at = {};
    for (const [label, key] of [["Thinking", "think"], ["Explain", "explain"]]) {
      const dir = `${SCRATCH}/comic-${key}`;
      const t = REUSE ? reuse(dir) : await take(s, label, 14, dir, 4);
      at[key] = await loopOf(t, dir, B4, PANEL, 3.5, 5);
    }
    // the panel's ground as the capture has it (the page's own, through the screencast), so the box never shows
    const dur = (f) => Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }).stdout);
    const place = (key, k, left, top, out, phone) => {
      const w = Math.round((B4.w * k) / 2) * 2, h = Math.round((B4.h * k) / 2) * 2;
      const L = typeof left === "function" ? left(w) : left, T = typeof top === "function" ? top(h) : top;
      const d = dur(at[key]).toFixed(4);
      const inputs = ["-f", "lavfi", "-i", `color=c=${PANEL}:s=${PW}x${PH}:r=${FPS}:d=${d}`, "-i", at[key]];
      let g = `[1:v]scale=${w}:${h}:flags=lanczos[o];[0:v][o]overlay=${L}:${T}:shortest=1[a]`;
      if (phone) { inputs.push("-loop", "1", "-i", phone.file); g += `;[2:v]scale=-1:${phone.h}[p];[a][p]overlay=${phone.left}:${phone.top}:shortest=1[a2]`; }
      ff([...inputs, "-filter_complex", g, "-map", phone ? "[a2]" : "[a]", "-c:v", "libx264", "-crf", "8", "-preset", "veryfast", "-pix_fmt", "yuv420p", `${SCRATCH}/${out}.mp4`]);
      encode(`${SCRATCH}/${out}.mp4`, `public/case-studies/orbit/comic/${out}`, PW);
    };
    // panel 2: Orbit thinking, centred, 230 px down (orbit-poses.mjs)
    place("think", 0.95, (w) => Math.round((PW - w) / 2), 230, "panel-2");
    // panel 3: Orbit explaining on the left, the leaning board phone over his loose orbs on the right
    const lean = "docs/prototypes/orbit-mockups/ph-board-lean.webp";
    const pw = Math.round((357 / 851) * 820);
    place("explain", 0.85, (w) => 345 - Math.round(w / 2), (h) => 640 - Math.round(h / 2), "panel-3", { file: lean, h: 820, left: PW - pw - 40, top: 235 });
  } finally { await s?.ctx.close(); }
}

const what = process.argv[2] ?? "all";
if (!["moods", "comic", "all"].includes(what)) { console.error("usage: node scripts/capture/orbit-mood-loops.mjs [moods|comic|all]"); process.exit(1); }
if (!REUSE) await assertPinned(PREVIEW);
// the screencast sends CSS pixels unless the browser itself runs at that scale, so each scale gets its own browser
const launch = (scale) => chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist", `--force-device-scale-factor=${scale}`] });
for (const [job, scale, run] of [["moods", 2, moods], ["comic", 4, comic]]) {
  if (what !== "all" && what !== job) continue;
  const browser = REUSE ? null : await launch(scale);
  try { await run(browser); } finally { await browser?.close(); }
}
