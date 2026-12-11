// Moments: the one conductor for motion. Every moment goes to the whole screen at once (the unit, the
// light on top of it and Orbit), so the screen moves as one piece.
//
//   Quiet while she thinks: nothing here runs by itself, and the light layer is empty between moments.
//   No effect on every tap (Liam: too much).
//   Right: the energy wave of libraries.dev/waves (vertical). A soft front rises from the bottom edge
//     under her answer and crosses the whole screen, unevenly, never a clean arc. Colour rides on it and
//     stays on the edges for a moment; what it passes bulges, blurs and splits into colour. No lines
//     anywhere. Her answer and Orbit stay sharp. It grows with the streak, lasts about a second, and is
//     gone before the next question.
//   Wrong: the screen shakes once, the light cools, the pick dims. Again: the ink goes back into Orbit.
//   Wave: a screen change (class done).
//   Every moment is interruptible and never blocks input. Reduced motion: no travel, no bending; a
//   short glow on the edges or a crossfade instead.
//
// All written here from scratch: no code copied from libraries.dev or OriginKit.

import { snap, embedFonts } from './snap.js';
import { createWaveGL, waveStyle, waveAt, waveDuration } from './wavegl.js';
import { CLOSER_STEPS, closerAt } from './moves.js';

const GOLD = [255, 197, 107], ORANGE = [255, 138, 76], PINK = [255, 106, 136], VIOLET = [150, 100, 255], BLUE = [90, 150, 255], TEAL = [70, 210, 200], CHALK = [238, 240, 248], COOL = [92, 118, 214];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
const easeInOut = u => { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };

// A damped spring from `from` to `to`, sampled at 60 per second until it rests. Pure, so it's tested.
// An optional kick (v0) starts it moving, as a tap would.
export function springFrames(from, to, { stiffness = 260, damping = 20, mass = 1, v0 = 0, maxFrames = 120 } = {}) {
  const out = [from];
  let x = from, v = v0;
  const dt = 1 / 60;
  for (let i = 0; i < maxFrames; i++) {
    for (let k = 0; k < 4; k++) { const a = (-stiffness * (x - to) - damping * v) / mass; v += a * dt / 4; x += v * dt / 4; }
    out.push(x);
    if (Math.abs(x - to) < 0.002 * (Math.abs(from - to) || 1) && Math.abs(v) < 0.01) break;
  }
  out[out.length - 1] = to;
  return out;
}

// A spring that leaves 0, overshoots to `peak` and comes home to 0: a gentle kick then settle.
export function kickFrames(peak, { stiffness = 220, damping = 14 } = {}) {
  return springFrames(0, 0, { stiffness, damping, v0: peak * Math.sqrt(stiffness) * 1.15 });
}

// ---------- the energy wave (pure parts, tested) ----------
// The motion of libraries.dev/waves (vertical), ported: a soft front leaves the bottom edge under her
// answer and grows up until it has crossed the whole screen. It rises faster than it spreads sideways,
// and its front is never a clean arc: two slow waves run along it, so one side leads and the other
// lags. Colour rides on the front (a short glow ahead, a long uneven tail behind, a bright core just
// behind the front) and stays on the screen's edges for a moment after it has passed.

// cubic-bezier(x1, y1, x2, y2), as CSS draws it
function bezier(x1, y1, x2, y2) {
  const b = (t, p, q) => { const a = 1 - t; return 3 * a * a * t * p + 3 * a * t * t * q + t * t * t; };
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (b(m, x1, x2) < x) lo = m; else hi = m; } return b((lo + hi) / 2, y1, y2); };
}
const travelEase = bezier(0.3, 0.62, 0.45, 1);                         // the reference eases (0.22, 1, 0.36, 1) over 2.3 s; ours is 1 s, so it starts gentler to stay visible as it rises
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SQUASH = 1.4;                                                     // sideways counts 1.4x: it rises faster than it spreads

// How strong the wave is for a streak: 1 right, 2 in a row, 3 and more. It stays under 1.3 s, so it's
// over before the next question comes in.
export function hitLevel(streak) {
  const level = clamp(Math.round(streak) || 1, 1, 3), i = level - 1;
  return {
    level, ms: CLOSER_STEPS[i].ms, grow: CLOSER_STEPS[i].k,   // Orbit comes closer (js/moves.js)
    gather: 0.1,                           // the first tenth: the screen pulls toward the answer, the front gathers
    amplitude: [20, 28, 36][i],            // how far what it passes bulges (px)
    swell: [26, 34, 42][i],                // how uneven the front is (px)
    lead: [90, 110, 130][i],               // the glow ahead of the front (px)
    tail: [190, 250, 320][i],              // the colour behind it (px), longer in some places than others
    strength: [0.72, 0.84, 0.92][i],
    rim: [0.6, 0.72, 0.82][i], rimWidth: [10, 12, 14][i],
    blur: [5, 7, 9][i],                    // soft focus around the front (px)
  };
}

// The wave at time u (0..1). src: where it leaves from ({x, y, w}: a strip on the bottom edge).
// phase: a different unevenness every time.
export function waveState(u, L, src, w, h, phase = 0) {
  const k = 22, cx = src.x, cy = src.y, spine0 = Math.max(0, src.w / 2 - k);
  const g = smooth(0, L.gather, u), launched = u - L.gather, c = clamp(launched / (1 - L.gather), 0, 1), d = travelEase(c);
  let far = 0;
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) far = Math.max(far, Math.hypot((x - cx) * SQUASH, y - cy));
  const end = far + (L.swell + 60) * SQUASH + 100;
  const fade = 1 - smooth(0.5, 0.88, c);                               // the colour lets go once it has reached the top
  const soft = 200, clearFrom = k - soft, clearTo = far + (soft + L.swell) * SQUASH;
  return {
    ox: cx, oy: cy, phase, time: u * L.ms / 1000,
    tilt: (src.lean || 0) * 0.22 * smooth(0, 0.1, d),                  // it leans toward her answer's side, as it leaves
    radius: launched < 0 ? k + 56 * (1 - g) : k + (end - k) * d,
    spine: spine0 * (1 - smooth(0, 0.45, d)),
    squash: 1 + (SQUASH - 1) * smooth(0, 0.5, d),
    swell: L.swell * smooth(0, 0.3, d),
    energy: smooth(0, 0.05, c) * fade,
    glow: launched < 0 ? 0.165 * g : (0.165 + 0.835 * smooth(0, 0.07, c)) * fade,
    rim: L.rim * smooth(0, 0.1, c) * (1 - smooth(0.88, 1, u)),
    clear: clearFrom + (clearTo - clearFrom) * easeInOut(clamp((c - 0.15) / 0.85, 0, 1)),
    pull: g * (1 - smooth(0, 0.25, c)),                                 // the gather before it leaves
    done: u >= 1,
  };
}
// How the front bends at x: two slow waves along it, so it never runs level.
export const frontBend = (x, S) => { const s = (x - S.ox) * S.squash * 0.0058; return 0.55 * Math.sin(s + S.time * 1.1 + S.phase) + 0.3 * Math.sin(s * 2.1 - S.time * 1.5 + 1.7 + S.phase * 1.7) + 0.15 * Math.sin(s * 4.3 + S.time * 2.3 + S.phase * 2.9); };
// Signed distance from the front at (x, y): positive ahead of it (not reached yet), negative behind it.
export function frontAt(x, y, S, bend = frontBend(x, S)) {
  const rx = x - S.ox, ry = y - S.oy, cs = Math.cos(S.tilt || 0), sn = Math.sin(S.tilt || 0);
  const qx = cs * rx + sn * ry, qy = -sn * rx + cs * ry, mx = qx * S.squash, vx = Math.max(Math.abs(mx) - S.spine, 0);
  const l = Math.max(Math.hypot(vx, qy), 1e-3), gx = vx * S.squash / l, gy = qy / l, gl = Math.max(Math.hypot(gx, gy), 1e-3);
  return (l - S.radius) / gl + S.swell * bend;
}

// seeded random, so a pattern is the same every time
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

export function createMoments({ unit, fx, orbit, reduce = false, onTag = null, sky = null }) {
  const fctx = fx.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = innerWidth; h = innerHeight;
    fx.width = Math.round(w * dpr); fx.height = Math.round(h * dpr); fx.style.width = w + 'px'; fx.style.height = h + 'px';
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  if (sky) sky.getContext('2d').clearRect(0, 0, sky.width, sky.height);   // no stars, no rings (Liam)
  const centre = () => { const g = orbit ? orbit.geometry() : null; return g && g.R ? { x: g.hx, y: g.hy, R: g.R } : { x: w / 2, y: h * 0.4, R: 16 }; };

  // ---------- the light layer on top: effects that run for a moment, then the layer is empty ----------
  const effects = new Set();
  function addFx(dur, draw) { const e = { t0: performance.now(), dur, draw }; effects.add(e); wake(); return e; }
  function drawFx(now) {
    fctx.clearRect(0, 0, w, h);
    for (const e of [...effects]) {
      const u = (now - e.t0) / e.dur;
      if (u >= 1) { effects.delete(e); continue; }
      if (u < 0) continue;
      fctx.save(); try { e.draw(fctx, u, now); } finally { fctx.restore(); }
    }
  }
  let raf = 0;
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick(now) { drawFx(now); raf = 0; if (effects.size) raf = requestAnimationFrame(tick); else fctx.clearRect(0, 0, w, h); }

  // ---------- the unit: the whole screen moves together on one spring ----------
  let unitAnim = null;
  function moveUnit(frames, origin = null) {
    if (unitAnim) unitAnim.cancel();
    if (reduce || !frames.length) return null;
    unit.style.transformOrigin = origin ? `${origin.x}px ${origin.y}px` : '50% 50%';
    unitAnim = unit.animate(frames.map(f => ({ transform: f })), { duration: frames.length * 1000 / 60, easing: 'linear' });
    unitAnim.onfinish = () => { unitAnim = null; };
    return unitAnim;
  }
  const rectCentre = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };

  // Orbit's spheres: burst out from his head and come back on their own springs
  function burst(strength = 1, ms = 160) {
    if (!orbit || reduce) return;
    const t0 = performance.now();
    const off = orbit.addForce((i, x, y, vx, vy, geo) => {
      const age = performance.now() - t0;
      if (age > ms) { off(); return null; }
      const dx = x - geo.hx, dy = y - geo.hy, d = Math.hypot(dx, dy) || 1;
      const f = geo.s * 38 * strength * (1 - age / ms);
      return [dx / d * f, dy / d * f];
    });
  }
  function face(kind, ms) {
    if (!orbit) return;
    const f = { kind, amount: 1 };
    orbit.pose.face = f;
    setTimeout(() => { if (orbit.pose.face === f) orbit.pose.face = null; }, ms);
  }

  // ---------- Orbit's size: he comes toward her (grows) and goes back ----------
  let orbitBase = null, orbitAnim = 0;
  function orbitGrow(k, ms) {
    if (!orbit || reduce) return;
    const now0 = orbit.place;
    if (!orbitBase) orbitBase = now0 ? { ...now0 } : null;
    if (!orbitBase) return;
    const base = orbitBase, from = now0 ? now0.scale : base.scale;
    cancelAnimationFrame(orbitAnim);
    const t0 = performance.now();
    const step = now => {
      const u = (now - t0) / ms;
      if (u >= 1) { orbit.setPlace(base); orbitBase = null; orbitAnim = 0; return; }
      orbit.setPlace(closerAt(u, base, k, from));                     // his come-closer move (js/moves.js)
      orbitAnim = requestAnimationFrame(step);
    };
    orbitAnim = requestAnimationFrame(step);
  }
  function orbitBack() { if (orbitBase && orbit) { cancelAnimationFrame(orbitAnim); orbit.setPlace(orbitBase); orbitBase = null; orbitAnim = 0; } }

  // ---------- the energy wave: colour on the front, painted pixel by pixel like the reference ----------
  // Worked out on a small field (1 field pixel = 4 screen pixels) and stretched with a soft blur, so it is
  // smooth and cheap on a phone. No lines anywhere: every edge of the colour is a soft falloff.
  const field = document.createElement('canvas'), FS = 4;
  const fieldCtx = field.getContext('2d');
  let img = null;
  // the reference's colourful palette, led by Orbit's warm orange and gold
  const PAL = [[255, 176, 80], [126, 196, 255], [180, 40, 230], [235, 100, 160], [255, 140, 76], [154, 160, 255], [127, 217, 238]];
  const AHEAD = [255, 122, 182], BEHIND = [90, 190, 255], CORE = [255, 246, 236];
  const palAt = (x, out) => {
    const f = ((x % 1) + 1) % 1 * PAL.length, i = Math.floor(f) % PAL.length, j = (i + 1) % PAL.length;
    let m = f - Math.floor(f); m = m * m * (3 - 2 * m);
    out[0] = PAL[i][0] + (PAL[j][0] - PAL[i][0]) * m; out[1] = PAL[i][1] + (PAL[j][1] - PAL[i][1]) * m; out[2] = PAL[i][2] + (PAL[j][2] - PAL[i][2]) * m;
  };
  const toward = (c, t, k) => { c[0] += (t[0] - c[0]) * k; c[1] += (t[1] - c[1]) * k; c[2] += (t[2] - c[2]) * k; };
  // the rim's lumps: thicker and thinner stretches along the edges that drift (the reference's unevenness)
  const LUMPS = 7, lumps = new Float32Array(LUMPS * 3);
  const hash = (i, a, b) => { const s = Math.sin(i * a + b) * 43758.5453; return s - Math.floor(s); };
  function setLumps(t, per) {
    for (let i = 0; i < LUMPS; i++) {
      const u = hash(i, 12.9898, 1.3), c = hash(i, 78.233, 4.1), d = hash(i, 39.425, 2.7);
      lumps[i * 3] = per * (i + 0.35 * u) / LUMPS + t * (-22 + 44 * c) * 3;
      lumps[i * 3 + 1] = per / LUMPS * (0.2 + 0.25 * d);
      lumps[i * 3 + 2] = (0.2 + 2.6 * c) * (1 + 0.55 * Math.sin(t * (1.1 + 1.2 * u) * 2 + i * 2.4));
    }
  }
  function thicknessAt(s, per) {
    let t = 0.08;
    for (let i = 0; i < LUMPS; i++) { let ds = s - lumps[i * 3]; ds -= per * Math.floor(ds / per + 0.5); const k = ds / lumps[i * 3 + 1]; t += lumps[i * 3 + 2] * Math.exp(-k * k); }
    return Math.max(t / 1.0498, 0.04);
  }
  const col = [0, 0, 0], rimCol = [0, 0, 0];
  function paintWave(c, S, L) {
    const fw = Math.ceil(w / FS), fh = Math.ceil(h / FS);
    if (fw < 1 || fh < 1) return;                                       // no screen size yet (hidden tab, warm-up)
    if (field.width !== fw || field.height !== fh || !img) { field.width = fw; field.height = fh; img = fieldCtx.createImageData(fw, fh); }
    const data = img.data; data.fill(0);
    const t = S.time, per = 2 * (w + h), edgeZone = L.rimWidth * 2.2 * 2.9;
    if (S.rim > 0) setLumps(t, per);
    // what only depends on the column or the row, worked out once
    const bends = new Float32Array(fw), lobes = new Float32Array(fw), along = new Float32Array(fw), rows = new Float32Array(fh);
    for (let i = 0; i < fw; i++) {
      const x = (i + 0.5) * FS, a = (x - S.ox) * 0.0068;
      bends[i] = frontBend(x, S); along[i] = a;
      lobes[i] = 0.5 + 0.5 * Math.sin(a * 1.3 + t * 1.4) * Math.cos(a * 0.6 - t * 0.7 + 1.2);
    }
    for (let j = 0; j < fh; j++) rows[j] = 0.05 * Math.sin(((j + 0.5) * FS - S.oy) * 0.009 + t);
    for (let j = 0; j < fh; j++) {
      const y = (j + 0.5) * FS;
      for (let i = 0; i < fw; i++) {
        const x = (i + 0.5) * FS, inset = Math.min(x, w - x, y, h - y);
        const near = S.rim > 0 && inset < edgeZone;
        if (S.glow <= 0 && !near) continue;
        const d = frontAt(x, y, S, bends[i]);
        // the band: a short glow ahead of the front, a long tail behind it, longer in some places
        let bandA = 0;
        if (S.glow > 0 && d < L.lead) {
          if (d >= 0) { const k = 1 - d / L.lead; bandA = k * k * k * (k * (k * 6 - 15) + 10); }
          else bandA = Math.pow(1 - clamp(-d / (L.tail * (0.6 + 0.7 * lobes[i])), 0, 1), 2.3);
          bandA *= S.glow * L.strength * (0.6 + 0.4 * Math.exp(-inset / 140));
        }
        // the rim: colour the front leaves on the screen's edges, uneven, then cleared from the bottom up
        let rimA = 0, sAround = 0;
        if (near) {
          sAround = y <= inset ? x : w - x <= inset ? w + y : h - y <= inset ? w + h + (w - x) : 2 * w + h + (h - y);
          const hk = inset / (L.rimWidth * thicknessAt(sAround, per)), hug = Math.exp(-hk * hk);
          const reached = 1 - smooth(-L.lead * 0.7, L.lead * 0.5, d), kept = smooth(-200, 200, d + S.radius - S.clear);
          const shimmer = 0.5 + 0.5 * Math.sin(t * 3.4 - sAround / per * 4 * Math.PI);
          rimA = hug * reached * kept * S.rim * (0.82 + 0.18 * shimmer);
        }
        const a = 1 - (1 - bandA) * (1 - rimA);
        if (a < 0.004) continue;
        palAt(0.62 + along[i] * 0.2 + t * 0.13 + d * 0.0015 + rows[j], col);
        toward(col, AHEAD, 0.5 * Math.exp(-(((d - 30) / 50) ** 2)));
        toward(col, BEHIND, 0.4 * Math.exp(-(((d + 110) / 95) ** 2)));
        toward(col, CORE, 0.28 * Math.exp(-(((d + 20) / 48) ** 2)));  // a soft bright core just behind the front (no line)
        if (rimA > 0) { palAt(Math.atan2((y - h / 2) / h, (x - w / 2) / w) / (2 * Math.PI) + t * 0.27 + inset * 0.0012, rimCol); toward(col, rimCol, rimA / (rimA + bandA + 1e-4)); }
        const o = (j * fw + i) * 4;
        data[o] = col[0]; data[o + 1] = col[1]; data[o + 2] = col[2]; data[o + 3] = Math.min(1, a) * 255;
      }
    }
    fieldCtx.putImageData(img, 0, 0);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if ('filter' in c) c.filter = 'blur(2.5px)';                      // smooths the stretch (where supported)
    c.drawImage(field, 0, 0, fw * FS, fh * FS);
    if ('filter' in c) c.filter = 'none';
  }

  // ---------- the lens: soft focus around the front as it travels (the reference's progressive blur) ----------
  const lens = document.createElement('div');
  lens.setAttribute('aria-hidden', 'true');
  Object.assign(lens.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '35', opacity: '0' });
  document.body.appendChild(lens);
  let lensFilter = '';
  function setLens(S, L) {
    if (!S || S.energy <= 0.02 || S.radius < 30) { lens.style.opacity = '0'; return; }
    const px = Math.max(0.5, L.blur * S.energy).toFixed(1);
    const f = `blur(${px}px) saturate(${(1 + 0.5 * S.energy).toFixed(2)})`;
    if (f !== lensFilter) { lens.style.backdropFilter = f; lens.style.webkitBackdropFilter = f; lensFilter = f; }
    // an elliptical ring round the source: in from the front by the tail, out ahead of it by the lead
    const out = S.radius + 90, ry = out, rx = out / S.squash + S.spine;
    const inner = Math.max(0, (S.radius - 240) / out * 100), front = S.radius / out * 100;
    const m = `radial-gradient(ellipse ${rx.toFixed(0)}px ${ry.toFixed(0)}px at ${S.ox.toFixed(0)}px ${S.oy.toFixed(0)}px, transparent ${inner.toFixed(1)}%, #000 ${front.toFixed(1)}%, transparent 100%)`;
    lens.style.maskImage = m; lens.style.webkitMaskImage = m;
    lens.style.opacity = '1';
  }

  // ---------- the swell: what the front passes bulges outward and splits into colour, then settles ----------
  // Everything tagged data-edge or data-wave, except her answer (and Orbit, who is not in the unit).
  const bent = new Set();
  function swellPast(answer, L, src, phase) {
    const els = [...unit.querySelectorAll('[data-edge], [data-wave]')].filter(el => el !== answer && !el.contains(answer) && !answer.contains(el) && el.offsetParent !== null);
    const n = Math.round(L.ms / 1000 * 60);
    for (const el of els) {
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const big = r.width * r.height > w * h * 0.35, k = big ? 0.25 : 1;   // a whole layer (the board) only stirs
      const frames = [];
      let moved = false;
      for (let i = 0; i <= n; i++) {
        const S = waveState(i / n, L, src, w, h, phase);
        // where a big layer is crossed, use its nearest point to the front rather than its middle
        const d = frontAt(x, big ? Math.max(r.top, Math.min(r.bottom, S.oy - S.radius)) : y, S);
        const lift = Math.exp(-((d / (90 * (d > 0 ? 0.85 : 1.5))) ** 2));
        const qx = (x - S.ox) * S.squash * S.squash, qy = y - S.oy, ql = Math.hypot(qx, qy) || 1;
        const push = S.energy * L.amplitude * lift * k, nx = qx / ql * push, ny = qy / ql * push;
        const split = push * 0.78 * 0.3;
        if (push > 0.2) moved = true;
        frames.push({
          translate: `${nx.toFixed(2)}px ${ny.toFixed(2)}px`, scale: `${(1 + 0.035 * lift * S.energy * k).toFixed(4)}`,
          textShadow: big ? 'none' : `0 ${(-split).toFixed(2)}px ${(split * 0.6).toFixed(2)}px rgba(255,90,150,${(0.8 * lift * S.energy).toFixed(2)}), 0 ${split.toFixed(2)}px ${(split * 0.6).toFixed(2)}px rgba(90,170,255,${(0.8 * lift * S.energy).toFixed(2)})`,
        });
      }
      if (!moved) continue;
      const a = el.animate(frames, { duration: L.ms, easing: 'linear' });
      const rec = { a };
      bent.add(rec);
      a.onfinish = () => bent.delete(rec);
    }
  }

  // her answer stays sharp: a still copy sits above the lens and the light while the wave runs
  let lifted = null;
  function lift(el, ms) {
    drop();
    const r = el.getBoundingClientRect(), copy = el.cloneNode(true);
    copy.removeAttribute('id'); copy.setAttribute('aria-hidden', 'true'); copy.tabIndex = -1;
    Object.assign(copy.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: '0', zIndex: '44', pointerEvents: 'none', transition: 'none' });
    document.body.appendChild(copy);
    lifted = { copy, timer: setTimeout(drop, ms) };
  }
  function drop() { if (lifted) { clearTimeout(lifted.timer); lifted.copy.remove(); lifted = null; } }

  // ---------- the WebGL wave: the page itself bends, as in the reference ----------
  // A picture of the screen (snap.js) is bent by the reference's shader (wavegl.js) on a canvas over the
  // page. The canvas only covers what the wave changes, so the real page shows everywhere else.
  const glCanvas = document.createElement('canvas');
  glCanvas.setAttribute('aria-hidden', 'true');
  Object.assign(glCanvas.style, { position: 'fixed', left: '0', top: '0', pointerEvents: 'none', zIndex: '41', opacity: '0' });
  document.body.appendChild(glCanvas);
  let gl = null;
  try { gl = reduce ? null : createWaveGL(glCanvas); } catch (e) { gl = null; }
  function sizeGL() { glCanvas.width = Math.round(w * dpr); glCanvas.height = Math.round(h * dpr); glCanvas.style.width = w + 'px'; glCanvas.style.height = h + 'px'; }
  if (gl) embedFonts();                                                  // once, early: then a picture takes ~40 ms
  let glRun = 0, glAt = 0, glFade = null;

  // ---------- macro: a right answer. The wave rises from the bottom edge and bends the whole screen ----------
  let hitFx = null, hits = 0;
  function right(el, streak = 1) {
    const L = hitLevel(streak);
    clear();
    el.classList.add('is-right');
    if (onTag && streak >= 2) onTag(streak, centre(), false);
    if (gl) return rightGL(el, streak, L);
    face('happy', L.ms);
    // without WebGL (or with reduced motion): the colour wave painted on the light layer
    const a = rectCentre(el), src = { x: lerp(a.x, w / 2, 0.35), y: h + 24, w: w * 0.55, lean: clamp((a.x - w / 2) / (w / 2), -1, 1) };
    const phase = (hits++ * 2.399) % (2 * Math.PI);
    if (reduce) {
      hitFx = addFx(700, (c, u) => { const S = waveState(0.32, L, src, w, h, phase); S.glow *= Math.sin(Math.PI * u) * 0.6; S.rim = 0; paintWave(c, S, L); });
      return;
    }
    lift(el, L.ms);
    hitFx = addFx(L.ms, (c, u) => { const S = waveState(u, L, src, w, h, phase); setLens(u > 0.97 ? null : S, L); paintWave(c, S, L); });
    setTimeout(() => setLens(null), L.ms + 30);
    swellPast(el, L, src, phase);
    orbitGrow(L.grow, L.ms);
    burst(0.45 + 0.25 * L.level, 180);
  }
  async function rightGL(el, streak, L) {
    const run = ++glRun, st = waveStyle(streak), total = waveDuration(st) * 1000;
    face('happy', total * 0.6);
    lift(el, total);                                                     // her answer stays sharp above the wave
    // it leaves from the bottom edge, as wide as the screen's content, leaning toward her answer
    const a = rectCentre(el), src = { x: 16, y: h - 36, w: w - 32, h: 36 }, focus = { x: a.x, y: a.y };
    let pic;
    try { pic = await snap(unit, { w, h, scale: dpr, hide: [el] }); } catch (e) { console.warn('wave: no picture', e); return; }
    if (run !== glRun) return;                                            // cleared while the picture was being taken
    if (glFade) { glFade.cancel(); glFade = null; }
    gl.setPicture(pic, w, h, st.blur);
    glCanvas.style.opacity = '1';
    orbitGrow(L.grow, 1400);
    burst(0.45 + 0.25 * L.level, 180);
    const t0 = performance.now();
    const step = now => {
      if (run !== glRun) return;
      const u = (now - t0) / total;
      if (u >= 1) { gl.clear(); glAt = 0; return; }
      gl.render(waveAt(u, src, w, h, st, focus), st);
      glAt = requestAnimationFrame(step);
    };
    glAt = requestAnimationFrame(step);
  }
  // Stops a hit at once (the next question is coming): the colour goes, everything is straight.
  function clear() {
    if (hitFx) { effects.delete(hitFx); hitFx = null; }
    if (gl) {
      glRun++; cancelAnimationFrame(glAt); glAt = 0;
      // whatever colour is left lets go quickly rather than vanishing
      if (glCanvas.style.opacity !== '0') { glFade = glCanvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out' }); glFade.onfinish = () => { glFade = null; gl.clear(); }; }
      glCanvas.style.opacity = '0';
    }
    setLens(null);
    drop();
    for (const r of bent) r.a.cancel();
    bent.clear();
    orbitBack();
  }

  // ---------- macro: a wrong answer. The screen leans away from it and comes back; the light cools. ----------
  // No red, no loss framing: one shake, like a breath out.
  function wrong(el) {
    const p = el ? rectCentre(el) : { x: w / 2, y: h / 2 };
    if (el) { el.classList.add('struck'); el.setAttribute('aria-disabled', 'true'); }
    addFx(reduce ? 380 : 700, (c, u) => {
      c.fillStyle = rgba(COOL, 0.13 * Math.sin(Math.PI * Math.min(1, u * 1.4)));
      c.fillRect(0, 0, w, h);
    });
    const side = p.x < w / 2 ? 1 : -1;
    moveUnit(kickFrames(5 * side, { stiffness: 180, damping: 16 }).map(x => `translate3d(${x.toFixed(2)}px,0,0) rotate(${(x * 0.07).toFixed(3)}deg)`), { x: w / 2, y: h });
    if (orbit) { orbit.setFace('wrong'); setTimeout(() => { if (orbit.mood === 'wrong') orbit.setFace('calm'); }, reduce ? 600 : 900); }
  }

  // ---------- macro: again. What was drawn is pulled back into Orbit, then drawn again. ----------
  // points: where the ink was (the sketch), or a spread over the board when not given.
  function again({ points = null, area = null, onIn = null } = {}) {
    const box = area || { x: 24, y: h * 0.1, w: w - 48, h: h * 0.32 };
    const r = rng(7);
    const pts = points || Array.from({ length: 70 }, () => ({ x: box.x + r() * box.w, y: box.y + r() * box.h }));
    if (reduce) { addFx(300, (c, u) => { c.fillStyle = rgba(CHALK, 0.06 * (1 - u)); c.fillRect(0, 0, w, h); }); if (onIn) setTimeout(onIn, 300); return; }
    const bend = pts.map(() => (r() - 0.5) * 140);
    addFx(950, (c, u) => {
      const cc = centre();
      c.lineCap = 'round';
      pts.forEach((q, i) => {
        const v = clamp((u - (i % 12) * 0.018) / 0.75, 0, 1);
        if (v >= 1) return;
        const e = easeInOut(v), e2 = easeInOut(Math.max(0, v - 0.08));
        const at = t => { const mx = (q.x + cc.x) / 2 + bend[i], my = (q.y + cc.y) / 2; const a = 1 - t; return [a * a * q.x + 2 * a * t * mx + t * t * cc.x, a * a * q.y + 2 * a * t * my + t * t * cc.y]; };
        const [x1, y1] = at(e2), [x2, y2] = at(e);
        c.strokeStyle = rgba(CHALK, 0.55 * (1 - v * 0.6)); c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      });
    });
    setTimeout(() => { burst(-0.5, 180); face('happy', 500); if (onIn) onIn(); }, 760);
    moveUnit(kickFrames(-0.012, { stiffness: 200, damping: 18 }).map(s => `scale(${(1 + s).toFixed(4)})`), centre());
  }

  // ---------- macro: a wave carries this screen into the next (screen change, class done) ----------
  // reveal: the element that is the next screen, laid over this one. The wave starts at `from` (the
  // control she tapped), leans toward where she touched, and leaves its colour along the edges.
  function wave({ from, reveal, ms = 1150, onDone = null }) {
    const o = from && from.getBoundingClientRect ? rectCentre(from) : (from || { x: w / 2, y: h });
    if (reduce) {
      reveal.style.clipPath = ''; reveal.style.opacity = '0'; reveal.hidden = false;
      reveal.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }).onfinish = () => { reveal.style.opacity = ''; if (onDone) onDone(); };
      return;
    }
    const swell = 26, lean = clamp((o.x - w / 2) / w, -0.5, 0.5);
    // the front: a wavy line, highest under her finger at first, flattening as it climbs
    const frontAt = (u, x) => {
      const y = lerp(o.y + 40, -swell * 3, easeInOut(u));
      const bump = Math.exp(-Math.pow((x - o.x) / (w * 0.45), 2)) * swell * 2.2 * (1 - u);
      return y - bump + Math.sin(x / w * 6.283 * 1.3 + u * 9) * swell * 0.35 * Math.sin(Math.PI * u) + lean * (x - w / 2) * 0.25 * (1 - u);
    };
    reveal.hidden = false;
    const clip = u => { const pts = []; for (let i = 0; i <= 24; i++) { const x = w * i / 24; pts.push(`${x.toFixed(1)}px ${frontAt(u, x).toFixed(1)}px`); } return `polygon(${pts.join(',')},${w}px ${h}px,0px ${h}px)`; };
    reveal.style.clipPath = clip(0);
    // the screen pulls toward her button first (anticipation), then the wave leaves
    moveUnit(springFrames(0, 0, { stiffness: 240, damping: 22, v0: -0.6 }).map(s => `scale(${(1 + s * 0.04).toFixed(4)})`), o);
    addFx(ms, (c, u) => {
      reveal.style.clipPath = clip(u);
      const band = 70 * Math.sin(Math.PI * clamp(u * 1.2, 0, 1)) + 10;
      c.globalCompositeOperation = 'lighter';
      // the coloured front: gold at the edge, orange behind it, fading into the new screen
      for (let i = 0; i < 48; i++) {
        const x0 = w * i / 48, x1 = w * (i + 1) / 48, y = frontAt(u, (x0 + x1) / 2);
        const g = c.createLinearGradient(0, y - 6, 0, y + band);
        g.addColorStop(0, rgba(GOLD, 0)); g.addColorStop(0.12, rgba(GOLD, 0.55)); g.addColorStop(0.45, rgba(ORANGE, 0.28)); g.addColorStop(1, rgba(ORANGE, 0));
        c.fillStyle = g; c.fillRect(x0, y - 6, x1 - x0 + 0.5, band + 6);
      }
      // colour left on the edges as it passes
      const edge = 0.5 * Math.sin(Math.PI * u);
      const ge = c.createLinearGradient(0, 0, 18, 0); ge.addColorStop(0, rgba(ORANGE, edge * 0.5)); ge.addColorStop(1, rgba(ORANGE, 0));
      c.fillStyle = ge; c.fillRect(0, 0, 18, h);
      const ge2 = c.createLinearGradient(w, 0, w - 18, 0); ge2.addColorStop(0, rgba(ORANGE, edge * 0.5)); ge2.addColorStop(1, rgba(ORANGE, 0));
      c.fillStyle = ge2; c.fillRect(w - 18, 0, 18, h);
    });
    setTimeout(() => { reveal.style.clipPath = ''; if (onDone) onDone(); }, ms + 20);
  }

  // Quiet: a question is open or she's typing. A hit still running is stopped: it never stays for the next question.
  function quiet() { clear(); }

  size(); if (gl) sizeGL();
  addEventListener('resize', size); if (gl) addEventListener('resize', sizeGL);
  // warm up once the page is idle, so the first right answer doesn't stutter while gradients are set up
  setTimeout(() => { if (reduce) return; const L = hitLevel(1), S = waveState(0.3, L, { x: w / 2, y: h + 24, w: w * 0.55 }, w, h); setLens(S, L); addFx(80, c => { c.globalAlpha = 0.003; paintWave(c, S, L); }); setTimeout(() => setLens(null), 100); }, 700);
  return {
    right, wrong, again, wave, quiet, clear,
    get busy() { return effects.size > 0 || !!unitAnim || bent.size > 0 || !!glAt; },
    destroy() { clear(); cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('resize', sizeGL); lens.remove(); glCanvas.remove(); },
  };
}
