// The dive into a class (spec §6.2, swell version): tap Start and the Up next card spreads like water
// poured where her finger is (Liam, 27 Nov 2026: "more uneven. Think about water spreading"). It
// spreads from Start, some ways leading and others lagging, the lobes drifting a little as it goes,
// reaches the nearest walls first and pools into the corners last; its words and orange outline fade,
// and when it fills the screen it is the class board. Pure maths, tested in node;
// js/dive-player.js drives the page.
//
// Nothing is stretched: the water's edge moves (a clip on the board), so words stay sharp while they
// fade and the outline stays thin. It only ever spreads: no part of its edge comes back in.
// The swell's timing and the wave's front, in one place so the lab (dive.html) can try others side by
// side before the app takes one. inMs / outMs: the dive each way; ease: how the water spreads (a cubic
// bezier); lead: how far the wave's front runs outside the water's edge (px); rise / fade: the wave
// comes up over e 0..rise and dies away over e fade..1.
// Liam, 5 Dec 2026: 700 ms went too fast; of the lab's tries he took B, 1100 ms with a gentle
// ease-in-out (it starts soft and lands soft; its fastest moment is about 40% slower than before).
export const SWELL = { inMs: 1100, outMs: 800, ease: [0.42, 0, 0.4, 1], lead: 18, rise: 0.2, fade: 0.7 };
// the swell before 5 Dec, kept for the lab's before / after
export const SWELL_BEFORE = { inMs: 700, outMs: 600, ease: [0.4, 0.05, 0.3, 1], lead: 18, rise: 0.2, fade: 0.7 };
export const DIVE_IN_MS = SWELL.inMs;
export const DIVE_OUT_MS = SWELL.outMs;
export const PUSH_FROM = 0.15;      // the swell waits for Orbit's hop to begin
export const CARD_RADIUS = 20;      // the card's corners (styles.css .up-next)
export const WORDS_GONE = 0.3;      // the words have faded by this far into the swell
export const EDGE_FROM = 0.35, EDGE_GONE = 0.85;   // the orange outline fades over this stretch
const SHOVE_GAP = 12;               // what gets shoved keeps this much room from the card's edge
export const PRESS = 0.04;          // Start presses in by this much while Orbit hops (Liam, 27 Nov)
export const BUTTON_GONE = 0.04;    // the orange button is gone in a frame or two: half-faded orange reads brown
export const RISE = 14;             // the words lift this many px as they fade
export const SKIN_LEAD = SWELL.lead; // the wave's front runs this far outside the card's edge

export const RING = 96;             // points round the water's edge (one every 3.75°)
const SOURCE_PULL = 0.6;            // it spreads from between her finger and the card's middle
const LAG = 0.15;                   // the slowest ways start this far behind the fastest
const DRIFT = 1.4;                  // how far the leading lobes slide round the edge as it spreads
const END_PAD = 24;                 // at the end it is this far past the farthest corner

const clamp01 = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
function bezier(x1, y1, x2, y2) {
  const b = (t, p, q) => { const a = 1 - t; return 3 * a * a * t * p + 3 * a * t * t * q + t * t * t; };
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (b(m, x1, x2) < x) lo = m; else hi = m; } return b((lo + hi) / 2, y1, y2); };
}
// how the water spreads (SWELL.ease: it gathers as Start lets go, spreads, then slows into the walls,
// like water losing its push); one curve per ease, made once
const eases = new Map();
function easeFor(p) { const key = p.join(); if (!eases.has(key)) eases.set(key, bezier(...p)); return eases.get(key); }
const fract = x => x - Math.floor(x);
const hash = (seed, j) => fract(Math.sin((seed + 1) * 12.9898 + j * 78.233) * 43758.5453);
// how much each way lags (0 leads, 1 lags most): a few broad lobes, set by the seed, drifting with k
const AMPS = [0.42, 0.3, 0.18, 0.1];
function lagAt(a, k, seed) {
  let n = 0;
  for (let j = 0; j < AMPS.length; j++) {
    const h = j + 2, drift = DRIFT * (j % 2 ? -1 : 1) * (1 + 0.3 * h);
    n += AMPS[j] * Math.sin(h * a + 2 * Math.PI * hash(seed, h) + drift * k);
  }
  return 0.5 + 0.5 * n;
}
// the card's rounded box as a distance (negative inside)
function boxSDF(x, y, c, rad) {
  const qx = Math.abs(x - (c.x + c.w / 2)) - (c.w / 2 - rad), qy = Math.abs(y - (c.y + c.h / 2)) - (c.h / 2 - rad);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
}
// from o along (dx, dy): how far to the card's outline (o is inside it)
function toCard(o, dx, dy, c) {
  let lo = 0, hi = Math.hypot(c.w, c.h);
  for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (boxSDF(o.x + dx * m, o.y + dy * m, c, CARD_RADIUS) < 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
// from o along (dx, dy): how far until it leaves the screen (0 if it never crosses it)
function toWalls(o, dx, dy, v) {
  let t0 = -Infinity, t1 = Infinity;
  for (const [p, d, max] of [[o.x, dx, v.w], [o.y, dy, v.h]]) {
    if (Math.abs(d) < 1e-12) { if (p < 0 || p > max) return 0; continue; }
    const a = (0 - p) / d, b = (max - p) / d;
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  return t1 > Math.max(t0, 0) ? t1 : 0;
}

// u: 0..1 through the dive. card: the card's rect {x, y, w, h}; view: {w, h}; CSS px.
// src: where she tapped (the Start button's middle; the card's middle if not given); seed: 0..1, this
// swell's own unevenness. ring: the water's edge, { x, y, r }: r[i] is how far it reaches from (x, y)
// at the angle 2πi/RING (screen angles: y down). win: the box round it, kept to the screen; e: how far it has spread
// (0..1); words / edge: the opacity of the card's words and of its outline; full: it covers the screen.
export function swellAt(u, card, view, src = null, seed = 0, tune = SWELL) {
  const spread = easeFor(tune.ease);
  const k = clamp01((clamp01(u) - PUSH_FROM) / (1 - PUSH_FROM));
  const mid = { x: card.x + card.w / 2, y: card.y + card.h / 2 };
  const inset = CARD_RADIUS;
  const tapAt = src ? { x: Math.min(card.x + card.w - inset, Math.max(card.x + inset, src.x)), y: Math.min(card.y + card.h - inset, Math.max(card.y + inset, src.y)) } : mid;
  const o = { x: lerp(mid.x, tapAt.x, SOURCE_PULL), y: lerp(mid.y, tapAt.y, SOURCE_PULL) };
  let far = 0;
  for (const [x, y] of [[0, 0], [view.w, 0], [0, view.h], [view.w, view.h]]) far = Math.max(far, Math.hypot(x - o.x, y - o.y));
  const reach = far + END_PAD;
  const r = new Array(RING);
  let full = k > 0, sum = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < RING; i++) {
    const a = 2 * Math.PI * i / RING, dx = Math.cos(a), dy = Math.sin(a);
    const kk = clamp01((k - LAG * lagAt(a, k, seed)) / (1 - LAG)), f = k === 1 ? 1 : spread(kk);
    sum += f;
    const rc = toCard(o, dx, dy, card);
    r[i] = rc + (reach - rc) * f;            // the whole edge moves at once, farthest where there is most room
    if (r[i] < toWalls(o, dx, dy, view)) full = false;
    const px = o.x + r[i] * dx, py = o.y + r[i] * dy;
    x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
  }
  const e = k === 0 ? 0 : sum / RING;
  // the box round it, kept to the screen (what it shoves goes just off the screen, as with the walls)
  const cx0 = Math.max(0, x0), cy0 = Math.max(0, y0), cx1 = Math.min(view.w, x1), cy1 = Math.min(view.h, y1);
  const win = k === 0 ? { ...card } : { x: cx0, y: cy0, w: Math.max(0, cx1 - cx0), h: Math.max(0, cy1 - cy0) };
  const gone = clamp01(k / WORDS_GONE), u0 = clamp01(u);
  return {
    e, win, full, ring: { x: o.x, y: o.y, r },
    words: 1 - gone,
    edge: 1 - clamp01((k - EDGE_FROM) / (EDGE_GONE - EDGE_FROM)),
    // Start presses in while he hops (u before PUSH_FROM), then goes first, quickly; the words lift
    // as they fade (an ease-out: they leave at once rather than hanging there half gone)
    press: u0 < PUSH_FROM ? 1 - PRESS * Math.sin(Math.PI * u0 / PUSH_FROM) : 1,
    button: 1 - clamp01(k / BUTTON_GONE),
    rise: gone === 0 ? 0 : -RISE * (1 - Math.pow(1 - gone, 3)),
  };
}

// What is shoved steps back while the card swells: its opacity at e.
export const dimFor = e => 1 - 0.65 * clamp01(e);

// The distortion wave (js/wavegl.js, Orbit's one signature motif) riding the water's edge: its front
// runs tune.lead px ahead of it all the way round (ring), so what the water reaches bends, blurs and
// splits into colour, then the water covers it. d: swellAt's result; t: seconds since the dive began.
// The state is the one js/wavegl.js render() takes; with a ring its front follows the ring.
function smooth(a, b, x) { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
export function skinAt(d, view, t, tune = SWELL) {
  const energy = smooth(0, tune.rise, d.e) * (1 - smooth(tune.fade, 1, d.e));
  return {
    ox: d.ring.x, oy: d.ring.y, ring: Float32Array.from(d.ring.r), tilt: 0, squash: 1,
    spine: 0, spineY: 0, radius: tune.lead,
    time: t, energy, swell: 10 * energy, width: view.w, height: view.h,
    gravity: 0, glow: 0.85 * energy, clearRadius: 0, rim: 0,
  };
}

// How far something on Today is shoved (a translateY in px) by the card's window win. Above the card
// it goes up, below it goes down, each only once the edge reaches it; beside the card it stays.
export function pushFor(rect, card, win) {
  const cardBottom = card.y + card.h;
  if (rect.y + rect.h <= card.y + 0.5) {
    const gap = Math.min(SHOVE_GAP, card.y - (rect.y + rect.h));
    return Math.min(0, win.y - gap - (rect.y + rect.h));
  }
  if (rect.y >= cardBottom - 0.5) {
    const gap = Math.min(SHOVE_GAP, rect.y - cardBottom);
    return Math.max(0, win.y + win.h + gap - rect.y);
  }
  return 0;
}

// The water's edge as an SVG path (CSS clip-path: path(), and the outline): one smooth closed curve
// through its points (Catmull-Rom), in CSS px.
export function ringPath(ring) {
  const n = ring.r.length, P = ring.r.map((r, i) => { const a = 2 * Math.PI * i / n; return [ring.x + r * Math.cos(a), ring.y + r * Math.sin(a)]; });
  const f = v => String(Math.round(v * 10) / 10);
  let s = `M ${f(P[0][0])} ${f(P[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n];
    s += ` C ${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return `${s} Z`;
}
