// Orbit's expressive eyes (Liam, 27 Nov 2026: "I want his eyes to have more expression ... It cannot be
// just a plain ball with eyes"). Pure numbers, tested in node; js/orbit.js draws them when
// settings.eyes is on (the labs; the app after Liam's OK on his phone).
//
// Each mood shapes the eyes, the way screen-eyed characters (Cozmo, EVE) do with a few shapes:
//   size     how big (surprise and delight open them up)
//   lidTop   how far the top lid comes down (0 open .. 0.4)
//   tilt     the top lid's slope (kept at 0 since 28 Nov: a slant read as angry)
//   asym     one lid lower than the other (kept at 0 since 28 Nov: it read as judging)
//   lidBot   the lower lid rising, curved (a smiling squint)
//   dart     how often idle eyes dart about (0 none, 1 a lot)
//   pop      the eyes pop open a moment as the mood starts (a curious "oh!")
// After the research (27 Nov): Anki's Cozmo and Vector shape their eyes with these same lid cuts. A
// half-lidded side glance reads as smug or judging, so a wrong answer is a curious "oh!" instead.
// No shine (Liam, 27 Nov): a white highlight made him read as an anime character. Flat ink only.
const E = (size, lidTop, tilt, asym, lidBot, dart, pop = 0) => Object.freeze({ size, lidTop, tilt, asym, lidBot, dart, pop });
// Full eyes (Liam, 28 Nov 2026): a top lid that cuts in, a slant or one lid lower made him look angry or
// judging (thinking, slow down, a wrong answer, another way, explaining). So only asleep closes them; every
// other mood keeps them round and open, and the feeling comes from their size, the soft smile of the lower
// lid, the pop and where they look.
export const EYES = Object.freeze({
  calm: E(1, 0, 0, 0, 0.04, 0.6),
  search: E(1.06, 0, 0, 0, 0, 1, 1),
  think: E(0.94, 0, 0, 0, 0.04, 0.15),
  combo: E(1.14, 0, 0, 0, 0.12, 0),
  explain: E(1.04, 0, 0, 0, 0.1, 0.3, 0.6),
  proud: E(1.1, 0, 0, 0, 0.18, 0),
  sleep: E(0.95, 0.35, 0, 0, 0.1, 0),
  wrong: E(1.1, 0, 0, 0, 0, 0.2, 1),
  focus: E(1, 0, 0, 0, 0.08, 0),
  stuck: E(1.02, 0, 0, 0, 0.04, 0.4),
  shelter: E(1, 0, 0, 0, 0.08, 0.1),
  recovered: E(1.16, 0, 0, 0, 0.16, 0),
});
const KEYS = ['size', 'lidTop', 'tilt', 'asym', 'lidBot', 'dart', 'pop'];

// The pop as a mood starts: up fast (about 0.07 s), a little overshoot back, settled by 0.6 s. A share
// of the eye's size; t: seconds since the mood started.
export const popAt = t => (t <= 0 ? 0 : 0.55 * Math.exp(-t * 9) * Math.sin(t * 14));
// The pop for the mood he's in, t seconds after it started: only a mood that pops, only as it starts
// (never as he leaves it for another).
export const popFor = (mood, t) => ((EYES[mood] && EYES[mood].pop) || 0) * popAt(t);

// The eyes for blended mood weights ({ mood: weight }), as orbit.js blends his face.
export function eyeFor(weights) {
  const out = Object.fromEntries(KEYS.map(k => [k, 0]));
  let total = 0;
  for (const [m, w] of Object.entries(weights)) { if (!EYES[m] || !(w > 0)) continue; total += w; for (const k of KEYS) out[k] += EYES[m][k] * w; }
  if (total > 0 && Math.abs(total - 1) > 1e-9) for (const k of KEYS) out[k] /= total;
  return total > 0 ? out : { ...EYES.calm };
}

const fract = x => x - Math.floor(x);
const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);

// Blinks: 0 open, 1 shut. Each comes 2.5 to 6 s after the last (never on a beat), about one in six is a
// double blink, and each is over in about 0.15 s.
const BLINK = 0.15;
function blinkTimes(upTo) {
  const out = [];
  let t = 0.8, i = 0;
  while (t < upTo + 7) { out.push(t); if (hash(i * 3.1) < 0.18) out.push(t + 0.28); t += 2.5 + 3.5 * hash(i * 7.3 + 1); i++; }
  return out;
}
let cache = { upTo: -1, times: [] };
export function blinkAt(t) {
  if (t > cache.upTo) cache = { upTo: t + 120, times: blinkTimes(t + 120) };
  // the last blink that started by t (a binary search: the list only grows)
  const T = cache.times;
  let lo = 0, hi = T.length - 1, at = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (T[m] <= t) { at = m; lo = m + 1; } else hi = m - 1; }
  for (let i = at; i >= 0 && i >= at - 1; i--) { const u = (t - T[i]) / BLINK; if (u >= 0 && u < 1) return Math.sin(Math.PI * u); }
  return 0;
}

// Idle darts: where the eyes look (x, y in eye radii) besides where his mood points them. They jump to
// a new nearby point every 0.7 to 2.2 s, in 60 ms, and hold still in between. moving: 0..1 through a
// dart (the eye squashes a little then: Anki's "mini-blink").
let dart = { s: 0, i: 0, prev: { x: 0, y: 0 } };            // where the last lookup got to (time only goes on)
export function dartAt(t) {
  if (t < dart.s) dart = { s: 0, i: 0, prev: { x: 0, y: 0 } };
  let { s, i, prev } = dart;
  for (let n = 0; n < 100000; n++) {
    const next = s + 0.7 + 1.5 * hash(i * 5.7 + 2);
    const at = { x: (hash(i * 9.1 + 3) - 0.5) * 0.5, y: (hash(i * 4.3 + 5) - 0.5) * 0.3 };
    if (t < next) { dart = { s, i, prev }; const u = Math.min(1, (t - s) / 0.06), k = u * u * (3 - 2 * u); return { x: prev.x + (at.x - prev.x) * k, y: prev.y + (at.y - prev.y) * k, moving: u < 1 ? Math.sin(Math.PI * u) : 0 }; }
    prev = at; s = next; i++;
  }
  return { ...prev, moving: 0 };
}
