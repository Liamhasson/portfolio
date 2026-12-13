// Edits the takes of eventread-hero.mjs into the hero's films: the search a little quicker than it was typed, the wait
// for the listings cut to a beat, the camera close on the form and back for the month, and a loop that crossfades from
// the green night to the search. Posters: each film's first frame, and the red night as the still (reduced motion).
// Usage: OUT=dir node scripts/capture/eventread-hero-cut.mjs desktop|phone   (OUT: where the take is)
//   -> public/case-studies/eventread/hero-flow[-phone].mp4 + .jpg + -still.jpg
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const cut = process.argv[2], phone = cut === "phone", { OUT } = process.env;
if (!["desktop", "phone"].includes(cut) || !OUT) throw new Error("OUT=dir … desktop|phone");
const dir = `${OUT}/ev-${cut}`, m = JSON.parse(fs.readFileSync(`${dir}/marks.json`, "utf8"));
const dest = `public/case-studies/eventread/hero-flow${phone ? "-phone" : ""}`;
const ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a], { stdio: ["ignore", "inherit", "inherit"] });
const FPS = 30, FADE = 0.6, SPEED = 1.25, BEAT = 0.9; // BEAT: how long the empty month may wait for its listings

// ---------- the timeline: [from, to, speed] of the take ----------
const parts = [[0, m.check, SPEED], [m.check, Math.min(m.loaded, m.results + BEAT), 1], [m.loaded, m.end, 1]];
const at = (t) => { // a moment of the take, in the film
  let out = 0;
  for (const [a, b, v] of parts) { if (t <= b) return out + Math.max(0, t - a) / v; out += (b - a) / v; }
  return out;
};
const length = at(m.end);

// ---------- the camera: boxes of the window (CSS px), eased between ----------
const S = phone ? 3 : 2, BAR = 65;
const box = (x, y, w) => ({ x, y, w, h: (w * 790) / 1728 });
const whole = box(0, 0, 1728), form = box((1728 - 1430) / 2, BAR, 1430), month = box((1728 - 1584) / 2, BAR + 1, 1584);
const moves = [[at(m.scroll) + 0.1, 1.1, whole, form], [at(m.results), 0.8, form, whole], [at(m.calendar) - 1.0, 1.0, whole, month]];
/** One value of the box over time, as an ffmpeg expression (`in` is the frame number). */
const track = (pick) => moves.reduce((e, [t, d, a, b]) => {
  const k = `clip((in/${FPS}-${t.toFixed(3)})/${d},0,1)`, s = `(${k}*${k}*${k}*(${k}*(${k}*6-15)+10))`;
  return `${e}+(${((pick(b) - pick(a)) * S).toFixed(2)})*${s}`;
}, (pick(whole) * S).toFixed(2));
const x0 = track((b) => b.x), x1 = track((b) => b.x + b.w), y0 = track((b) => b.y), y1 = track((b) => b.y + b.h);
const camera = phone
  ? `crop=${390 * S}:${600 * S}:0:${BAR * S}` // the app's bar stays out of the phone's frame
  : `perspective=x0='${x0}':y0='${y0}':x1='${x1}':y1='${y0}':x2='${x0}':y2='${y1}':x3='${x1}':y3='${y1}':sense=source:interpolation=cubic:eval=frame`;
const size = phone ? "780:1200" : "2400:1098";

const split = parts.map((_, i) => `[v${i}]`).join("");
const graph = [
  `[0:v]fps=${FPS * 2},scale=in_range=full:in_color_matrix=bt601:out_range=full,format=gbrp,split=${parts.length}${split}`,
  ...parts.map(([a, b, v], i) => `[v${i}]trim=${a}:${b},setpts=(PTS-STARTPTS)/${v}[p${i}]`),
  `${parts.map((_, i) => `[p${i}]`).join("")}concat=n=${parts.length}:v=1,fps=${FPS},${camera},scale=${size}:flags=lanczos,setsar=1,split=3[a][b][c]`,
  // the loop: starts FADE in, ends by fading into its own first moments
  `[a]trim=${FADE}:${(length - FADE).toFixed(3)},setpts=PTS-STARTPTS[body]`,
  `[b]trim=${(length - FADE).toFixed(3)}:${length.toFixed(3)},setpts=PTS-STARTPTS,fps=${FPS}[tail]`,
  `[c]trim=0:${FADE},setpts=PTS-STARTPTS,fps=${FPS}[head]`,
  `[tail][head]blend=all_expr='A+(B-A)*clip(T/${FADE},0,1)':shortest=1[x]`,
  // edited in RGB; out in the web's usual range and matrix, and tagged so
  `[body][x]concat=n=2:v=1,scale=out_range=tv:out_color_matrix=bt709,format=yuv420p[out]`,
].join(";");
ff("-f", "concat", "-safe", "0", "-i", `${dir}/list.txt`, "-filter_complex", graph, "-map", "[out]", "-an", "-c:v", "libx264", "-preset", "veryslow",
  "-crf", phone ? "24" : "23", "-tune", "animation", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", `${dest}.mp4`);
const still = (t, file) => ff("-ss", t.toFixed(3), "-i", `${dest}.mp4`, "-frames:v", "1", "-q:v", "4", file);
still(0, `${dest}.jpg`);
still(at(m.critical) - FADE + 1.2, `${dest}-still.jpg`);
console.log(cut, "film", (length - FADE).toFixed(2), "s; nights at", ["critical", "threat", "safe"].map((k) => (at(m[k]) - FADE).toFixed(2)).join(" "));
