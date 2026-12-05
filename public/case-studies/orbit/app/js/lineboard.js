// The line board: the history class drawn along one line through time, into depth (Liam's line camera,
// first built in line.html). It has the same calls as the flat sheet (js/board.js), so js/flow.js
// can use either: the history class and its review use this one, the tree class keeps the sheet.
//
// The space: x right, y down, z away from us. The camera always faces +z (2.5D). Each moment is its
// sketch split into flat layers stacked in depth, placed so they line up into one drawing from where
// the camera stops in front of it; flying on, they pull apart and we pass through them. Orbit's line
// grows from moment to moment, wandering, and its length is the years between them (5 units a year).
// It becomes each sketch's first stroke as it arrives and grows out of the drawing to carry on.
//
// "Whole line" (overview): the camera pulls back and the line uncoils into a timeline running down the
// board's part of the screen: years to scale, the sketches as small pictures, the gaps in years, a
// notch every hundred years. Its text is real HTML (buttons, scrolled natively). A tap on a moment
// coils it back up, into depth at that moment.
//
// Round 2 (lab first, Liam's OK): a sketch may carry a moving part (spec.moves: [{ layer, at(t) }]) that
// plays while the view passes through it (t 0 resting .. 1 at its front layer, both ways), and a
// reaction for Orbit (spec.react: { kind, at(t) }); the board works out how he rides along (api.ride)
// and where he looks (api.lookPoint) and js/flow.js puts it on him. The line's corners are rounded off.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export const D = 520;               // how far in front of a moment the camera stops to watch it being drawn
export const EYE = 60;              // the camera's eye above the line
export const NEAR = 26;             // nothing closer than this is drawn
export const FOOT = 156;            // where every history sketch's own ruled line sits (its foot)
export const YEARS_TO_DEPTH = 5;    // the line's length between two moments: 5 units of depth a year
export const NO_YEAR_DEPTH = 1800;  // between two moments without years: even spacing
const NOTE_SIZE = 24, NOTE_WIDTH = 300, CAP_DZ = -110, RING_S = 0.7, HEADING_S = 1.6;
const INK = '#dfe2ee', ACCENT = '#ff8a4c', INK_RGB = '223,226,238', BG = '#0d1020';
const DZ = { back: 190, mid: 0, front: -150 };
const SPOT = [[0, 0], [110, -40], [-120, 30], [80, -60], [-50, 10]];   // where each moment sits across and up
// The line comes down into each drawing from above, from a different side each time, and leaves upward
const APPROACH = [{ x: -50, y: -240 }, { x: 70, y: -230 }, { x: -90, y: -215 }, { x: 40, y: -250 }, { x: -20, y: -245 }].map(a => ({ ...a, z: -340 }));
const DEPART = [{ x: 170, y: -150 }, { x: 120, y: -175 }, { x: 200, y: -120 }, { x: 100, y: -185 }].map(a => ({ ...a, z: 340 }));

// ---------- pure ----------
// The year a moment's line starts with ("AD 43: Rome invades." -> 43, "1066: ..." -> 1066), or null.
export function yearOf(text) {
  const m = String(text || '').replace(/[*_]/g, '').trim().match(/^(AD\s*)?(\d{1,4})\b/i);
  return m ? +m[2] : null;
}
// "AD 410: the army *goes home*." -> { year: 'AD 410', title: 'The army goes home' }
export function titleOf(text) {
  const plain = String(text || '').replace(/\*/g, '').trim().replace(/\.$/, '');
  const i = plain.indexOf(':');
  const year = i > 0 ? plain.slice(0, i).trim() : '', t = i > 0 ? plain.slice(i + 1).trim() : plain;
  return { year, title: t.charAt(0).toUpperCase() + t.slice(1) };
}
// The timeline running down the board: oldest at the top, years to scale between a smallest gap (so
// nothing overlaps; smaller on a small board) and a largest (a break mark instead). The pictures are
// sized to the gap. All in px inside the board's part of the screen.
export const TL = { spine: 46, maxGap: 340 };
export function timelineLayout({ years, width, height, heading = false }) {
  const n = years.length, top = heading ? 112 : 44, bottom = 44;
  const avail = Math.max(80, height - top - bottom);
  const minGap = n > 1 ? clamp(avail / (n - 1), 72, 120) : 120;
  const known = n > 1 && years.every(Number.isFinite);
  const span = known ? years[n - 1] - years[0] : 0;
  const ppy = span > 0 ? clamp(avail / span, 0.2, 1) : 0;
  const ys = n ? [top] : [], gaps = [];
  for (let i = 1; i < n; i++) {
    const yrs = known ? years[i] - years[i - 1] : null, raw = known ? yrs * ppy : minGap, px = clamp(raw, minGap, TL.maxGap);
    gaps.push({ years: yrs, px, broken: raw > TL.maxGap });
    ys.push(ys[i - 1] + px);
  }
  const s = clamp(Math.min((minGap - 18) / 170, (width * 0.35) / 260), 0.2, 150 / 260), tw = Math.floor(260 * s);
  return { ys, gaps, years: years.slice(), tw, s: tw / 260, x0: TL.spine + 22, top, bottom, minGap, showGaps: minGap >= 96, height: (n ? ys[n - 1] : top) + bottom };
}
// Where the timeline scrolls to when it opens on moment `cur`: about 42% down the board, then moved to the
// nearest place where no moment is cut in half by the board's top edge (usability round, 26 Nov 2026:
// "AD 43" was sliced at the top during questions), with `cur` still in full view. May be past `max`.
export function tlScrollFor(lay, cur, height, max) {
  const S0 = clamp(lay.ys[cur] - height * 0.42, 0, max);
  const ch = Math.min(72, lay.minGap - 4), ext = Math.max(ch / 2, 85 * lay.s);
  const spans = lay.ys.map(y => [y - ext, y + ext]);
  const ok = S => spans.every(([a, b]) => !(a < S - 2 && b > S + 2)) && spans[cur][0] >= S - 2 && spans[cur][1] <= S + height + 2;
  // past `max` only if nothing else works: the caller then makes the list that much taller
  const cands = [S0, ...spans.flat()].map(S => Math.max(0, S)).filter(ok)
    .sort((x, y) => (x > max) - (y > max) || Math.abs(x - S0) - Math.abs(y - S0));
  return cands.length ? cands[0] : S0;
}
// Where a year falls on the timeline (between the moments around it)
export function yOfYear(lay, Y) {
  const { years, ys } = lay;
  for (let i = 1; i < years.length; i++) if (Y <= years[i]) return lerp(ys[i - 1], ys[i], (Y - years[i - 1]) / (years[i] - years[i - 1] || 1));
  return ys[ys.length - 1];
}

// A sketch split into flat layers: hatching, tone and fine detail at the back, the main shapes in the
// middle, the orange thing the moment is about at the front. The stroke the line becomes as it arrives
// is drawn first, and its layer first.
const layerOf = p => (p.accent ? 'front' : p.k === 'hatch' || p.k === 'tone' || p.layer === 'detail' ? 'back' : 'mid');
function layersOf(spec, inPrim, skipFoot) {
  const L = { back: [], mid: [], front: [] };
  for (const p of skipFoot ? spec.prims.slice(3) : spec.prims) if (p !== inPrim) L[layerOf(p)].push(p);   // the sketch's own little ruled foot is left out: the line runs through instead
  if (inPrim) L[layerOf(inPrim)].unshift(inPrim);
  const first = inPrim ? layerOf(inPrim) : 'back';
  return [first, ...['back', 'mid', 'front'].filter(n => n !== first)]
    .filter(n => L[n].length)
    .map((n, i) => ({ name: n, dz: DZ[n], spec: { ...spec, seed: (spec.seed || 1) + i * 7, prims: L[n] }, bmp: null }))
    // the moving part (the eagle, the ships, the crown, the seal), drawn last on its layer
    .concat(spec.moves ? [{ name: spec.moves[0].layer || 'front', dz: DZ[spec.moves[0].layer || 'front'], spec: movesAt(spec, 0), bmp: null, moving: true }] : []);
}
// a sketch's moving part at t, as its own spec (cached per hundredth, so it isn't rebuilt every frame)
const movesCache = new WeakMap();
export function movesAt(spec, t) {
  if (!spec || !spec.moves) return null;
  let c = movesCache.get(spec);
  if (!c) { c = new Map(); movesCache.set(spec, c); }
  const key = Math.round(clamp(t, 0, 1) * 100);
  let sp = c.get(key);
  if (!sp) { sp = { w: spec.w, h: spec.h, seed: (spec.seed || 1) + 1, prims: spec.moves.flatMap(m => m.at(key / 100)) }; c.set(key, sp); }
  return sp;
}
// Rounder (Liam): a few passes of a soft average round every corner off (where the line leaves a
// drawing, wanders, swings into the next) over about 150 units of depth; both ends stay put.
export function roundOff(pts, passes = 8, r = 3) {
  const n = pts.length - 1;
  for (let it = 0; it < passes; it++) {
    const src = pts.map(q => ({ ...q }));
    for (let j = 2; j <= n - 2; j++) {
      let sx = 0, sy = 0, sz = 0, sw = 0;
      for (let d = -r; d <= r; d++) {
        const q = src[clamp(j + d, 0, n)], wt = r + 1 - Math.abs(d);
        sx += q.x * wt; sy += q.y * wt; sz += q.z * wt; sw += wt;
      }
      pts[j] = { x: sx / sw, y: sy / sw, z: sz / sw };
    }
  }
  return pts;
}
// the middle of a sketch's orange thing (its own px), for Orbit's glance when a moment is done
export function accentCentre(spec) {
  const pts = [];
  const take = p => {
    if (!p.accent) return;
    if (p.a) pts.push(p.a, p.b);
    if (p.cx !== undefined) pts.push([p.cx, p.cy]);
    if (p.pts) pts.push(...p.pts);
    if (p.d) { const n = p.d.match(/-?[\d.]+/g).map(Number); for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]); }
  };
  spec.prims.forEach(take);
  if (spec.moves) movesAt(spec, 0).prims.forEach(take);
  if (!pts.length) return [spec.w / 2, spec.h / 2];
  return [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
}
// Scrolling away from a sketch with a moving part, the stretch of depth it plays over gets a bigger share
// of the swipe (the first 22%), so it isn't over in a flick. p: 0 the line's start, moment i at i + 1.
export const PASS = 240, DWELL = 0.22;
const bez = (P0, P1, P2, u) => ({ x: (1 - u) * (1 - u) * P0.x + 2 * u * (1 - u) * P1.x + u * u * P2.x, y: (1 - u) * (1 - u) * P0.y + 2 * u * (1 - u) * P1.y + u * u * P2.y, z: (1 - u) * (1 - u) * P0.z + 2 * u * (1 - u) * P1.z + u * u * P2.z });

// ---------- the board ----------
export function createLineBoard({ canvas, host = null, pencil, art, joins = {}, reduce = false, onDone = () => {}, makeCanvas = () => document.createElement('canvas') }) {
  const ctx = canvas.getContext('2d');
  const opts = { ink: INK, accent: ACCENT };
  let w = 0, h = 0, dpr = 1, newSize = null, dirty = true;
  let region = { left: 0, top: 0, right: 0, bottom: 0 }, floor = NaN, fades = null;
  const view = { sc: 1, F: D, cx: 0, hy: 0 }, viewTo = { sc: 1, F: D, cx: 0, hy: 0 };
  const cam = { x: 0, y: 0, z: -D }, aim = { x: 0, y: 0, z: -D };
  let items = [], byId = new Map(), moments = [], words = [], heading = null, stretches = [], ticks = [];
  let r = rng(9157);
  let live = null;                     // { it, t, tl: { travel, sketch, note, ring, total } }
  let focusId = null, restId = null, away = false, hidden = null;
  let free = null, dragging = false;   // she drives along the line: free.p, 0 = the line's start, moment i at i + 1
  let speed = 1, clock = 0;
  let whole = false, recap = false, tl = 0, tlFrom = 0, tlTo = 0, tlT = 0, tlS = 1, tlOnDone = null, lay = null, bl = 0, wantEnd = false;
  const captionRects = [], sketchRects = [];
  const pen = { x: 0, y: 0, ok: false }, tmp = {};

  // ---------- the timeline's real text, over the board's part of the screen ----------
  const mk = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const ov = mk('div', 'lt'), inner = mk('div', 'lt-in'), hEl = mk('h2', 'lt-h'), subEl = mk('p', 'lt-sub'), list = mk('ol', 'lt-list'), yearEl = mk('p', 'lt-year');
  ov.hidden = true; list.setAttribute('aria-label', 'The whole line'); yearEl.setAttribute('aria-hidden', 'true');
  inner.append(hEl, subEl, list); ov.append(inner);
  if (host) host.prepend(yearEl, ov);                   // first: under every control
  ov.addEventListener('scroll', () => { dirty = true; }, { passive: true });
  if (typeof addEventListener === 'function') addEventListener('keydown', e => { if (e.key === 'Escape' && whole) api.follow(); });

  // ---------- the view: fitted to the board's part of the screen ----------
  function fitView() {
    const rw = region.right - region.left, rh = region.bottom - region.top;
    if (!(rw > 0 && rh > 0)) return;
    const noteH = moments.reduce((m, it) => Math.max(m, it.note.h), 34);
    const blockH = FOOT + 14 + 22 + noteH + 14;                     // sketch over its foot, the caption, its ring
    const sc = clamp(Math.min((rw - 24) / 290, (rh - 12) / blockH), 0.62, 1.35);
    const foot = region.top + (rh - blockH * sc) / 2 + FOOT * sc;
    Object.assign(viewTo, { sc, F: sc * D, cx: (region.left + region.right) / 2, hy: foot - EYE * sc });
  }
  function project(x, y, zz) {
    const dz = zz - cam.z;
    if (dz < NEAR) return null;
    const k = view.F / dz;
    return { x: view.cx + (x - cam.x) * k, y: view.hy + (y - cam.y) * k, k, dz };
  }
  // where the camera rests to watch something
  function restOf(it) {
    if (!it) return null;
    if (it.kind === 'moment') return { x: it.x, y: it.y - EYE, z: it.z - D };
    if (it.kind === 'words') {
      const top = words[0].top, bot = words[words.length - 1].top + words[words.length - 1].note.h;
      const cy = (region.top + region.bottom) / 2;
      return { x: 0, y: (top + bot) / 2 - (cy - view.hy) / (view.sc || 1), z: -D };
    }
    return moments.length ? restOf(moments[moments.length - 1]) : null;
  }

  // ---------- the line ----------
  function sketchPoint(b, u, v, layer) {
    const f = (D + DZ[layer]) / D, ey = b.y - EYE;
    return { x: b.x + (u - b.spec.w / 2) * f, y: ey + (b.y - ey) * f + (v - FOOT) * f, z: b.z + DZ[layer] };
  }
  function planeOf(b, dz) {
    const f = (D + dz) / D, ey = b.y - EYE;
    return { x: b.x, y: ey + (b.y - ey) * f, z: b.z + dz, s: f };
  }
  function lineStart(b) {
    if (words.length) { const last = words[words.length - 1]; return { x: 0, y: last.top + last.note.h + 34, z: 0 }; }
    return { x: -60, y: 20, z: b.z - 560 };
  }
  // One stretch, from the moment before (or the start) to moment i: it wanders across and up and down,
  // and long ones loop once in their empty middle, well clear of both drawings.
  function buildStretch(i) {
    const b = moments[i], A = i ? sketchPoint(moments[i - 1], ...moments[i - 1].outAt) : lineStart(b);
    const B = sketchPoint(b, ...b.inAt), len = Math.max(200, B.z - A.z);
    const ampX = 70 + r() * 120, ampY = 25 + r() * 45, nX = 1 + Math.floor(r() * 2), ph = r() * 6.28, ph2 = r() * 6.28;
    const tInEarly = clamp(1 - 700 / len, 0.4, 0.85), loopAt = Math.max(0.32 + r() * 0.2, 900 / len), loopW = 0.13;
    const loop = len > 1200 && loopAt + loopW < tInEarly - 0.02 ? { at: loopAt, w: loopW, rad: 55 + r() * 30, dir: r() < 0.5 ? -1 : 1 } : null;
    const base = t => {
      const env = Math.sin(Math.PI * t), e = t * t * (3 - 2 * t);
      const p = { x: lerp(A.x, B.x, e) + ampX * env * Math.sin(Math.PI * t * nX * 1.5 + ph), y: lerp(A.y, B.y, e) + ampY * env * Math.sin(Math.PI * t * 2.3 + ph2), z: lerp(A.z, B.z, t) };
      if (loop && t > loop.at && t < loop.at + loop.w) {
        const u = (t - loop.at) / loop.w;
        p.x += loop.dir * loop.rad * Math.sin(2 * Math.PI * u);
        p.y += -loop.rad * 0.8 * (1 - Math.cos(2 * Math.PI * u));
        p.z -= Math.sin(Math.PI * u) * len * loop.w * 0.55;
      }
      return p;
    };
    const tIn = i === 0 ? 0.25 : clamp(1 - 700 / len, 0.4, 0.85), tOut = i === 0 ? 0 : clamp(520 / len, 0.12, 0.4);
    const ap = APPROACH[i % APPROACH.length], dp = DEPART[Math.max(0, i - 1) % DEPART.length];
    const Pin = base(tIn), Cin = { x: B.x + ap.x, y: B.y + ap.y, z: B.z + ap.z };
    const Pout = base(tOut), Cout = { x: A.x + dp.x, y: A.y + dp.y, z: A.z + dp.z };
    const pts = [], n = Math.max(50, Math.round(len / 10));
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      pts.push(t > tIn ? bez(Pin, Cin, B, (t - tIn) / (1 - tIn)) : tOut > 0 && t < tOut ? bez(A, Cout, Pout, t / tOut) : base(t));
    }
    roundOff(pts);
    // the tip sets off slowly, hurries and hesitates, and settles as it lands
    const pace = [], m = 200; let acc = 0;
    for (let j = 0; j <= m; j++) { const t = j / m; pace.push(acc); acc += (0.35 + Math.sin(Math.PI * t)) * (1 + 0.35 * Math.sin(5.3 * Math.PI * t + ph)); }
    const norm = pace.map(v => v / pace[m]);
    const seconds = i === 0 ? 1.8 : 2.2 + 2.0 * clamp(len / 1900, 0, 1);  // longer gaps, a longer journey
    stretches[i] = { pts, norm, seconds, len, A, B };
  }
  // a mark every hundred years (arithmetic from the dates only)
  function buildTicks() {
    ticks = [];
    const m0 = moments[0], mN = moments[moments.length - 1];
    if (!m0 || m0.yr == null || mN.yr == null || moments.some(m => m.yr == null)) return;
    for (let c = Math.ceil((m0.yr + 1) / 100) * 100; c < mN.yr; c += 100) {
      const zc = m0.z + (c - m0.yr) * YEARS_TO_DEPTH;
      stretches.forEach((st, i) => {
        if (ticks.some(t => t.c === c) || zc <= st.A.z || zc >= st.B.z) return;
        const j = st.pts.findIndex(q => q.z >= zc);
        if (j > 0) { const a = st.pts[j - 1], b = st.pts[j], f = (zc - a.z) / (b.z - a.z || 1); ticks.push({ c, i, j, x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), z: zc }); }
      });
    }
  }
  function tipAt(st, u) {
    const m = st.norm.length - 1, f = clamp(u, 0, 1) * m, j = Math.min(m - 1, Math.floor(f));
    const t = lerp(st.norm[j], st.norm[j + 1], f - j), q = t * (st.pts.length - 1), i = Math.min(st.pts.length - 2, Math.floor(q)), wq = q - i;
    const A = st.pts[i], B = st.pts[i + 1];
    return { x: lerp(A.x, B.x, wq), y: lerp(A.y, B.y, wq), z: lerp(A.z, B.z, wq), idx: i };
  }
  function linePoint(p) {
    const i = clamp(Math.floor(p - 1e-6), 0, stretches.length - 1), st = stretches[i], u = clamp(p - i, 0, 1);
    const q = u * (st.pts.length - 1), j = Math.min(st.pts.length - 2, Math.floor(q)), wq = q - j, A = st.pts[j], B = st.pts[j + 1];
    return { i, u, x: lerp(A.x, B.x, wq), y: lerp(A.y, B.y, wq), z: lerp(A.z, B.z, wq) };
  }
  // Where the camera wants to be for a point on the line: close on its depth, a third of its swings
  // (loops pass ahead of us, never round us), easing into the resting place as it nears a moment.
  function aimFor(pt, st, u) {
    const e = u * u * (3 - 2 * u), bx = lerp(st.A.x, st.B.x, e), by = lerp(st.A.y, st.B.y, e);
    const out = { x: bx + 0.35 * (pt.x - bx), y: by + 0.35 * (pt.y - by) - EYE, z: pt.z - D };
    const arrive = smooth(0.82, 1, u), from = moments[pt.i - 1], to = moments[pt.i];
    if (arrive > 0) { out.x = lerp(out.x, to.x, arrive); out.y = lerp(out.y, to.y - EYE, arrive); out.z = lerp(out.z, to.z - D, arrive); }
    if (from) { const leave = 1 - smooth(0, 0.15, u); out.x = lerp(out.x, from.x, leave); out.y = lerp(out.y, from.y - EYE, leave); }
    if (from) out.z = Math.max(out.z, from.z - D);         // never back off from the moment it leaves (a line leaving a front layer starts nearer)
    return out;
  }

  function dwell(p) {
    const i = Math.floor(p - 1e-9), u = p - i, st = stretches[i];
    if (i < 1 || !st || !moments[i - 1] || !moments[i - 1].spec.moves) return p;
    const d0 = Math.min(0.4, PASS / st.len);
    return i + (u < DWELL ? (u / DWELL) * d0 : d0 + ((u - DWELL) / (1 - DWELL)) * (1 - d0));
  }
  // How far the view has gone through a moment: 0 resting in front of it .. 1 at its front layer, from
  // where the camera really is (before the timeline's pull-back). On the timeline: at rest. The last
  // moment before the wrap has nothing to pass into: it plays once as the class goes to the whole line.
  let camZ = -D, endPlay = null, pendingOpen = null, glance = null;
  const END_S = 1.15;
  function passOf(m) {
    if (bl > 0 || reduce) return 0;
    if (endPlay && endPlay.m === m && clock - endPlay.t0 < END_S + 0.2) return clamp((clock - endPlay.t0 - 0.15) / 0.9, 0, 1);
    return clamp((camZ - (m.z - D)) / PASS, 0, 1);
  }

  // ---------- drawing over time ----------
  const doneMoments = () => moments.filter(m => m.done || (live && live.it === m && phase(live).travel >= 1));
  function phase(L) {
    const t = L.t, d = L.tl, part = (u, len) => (len > 0 ? clamp(u / len, 0, 1) : 1);
    return { travel: part(t, d.travel), sketch: part(t - d.travel, d.sketch), note: part(t - d.travel - d.sketch, d.note), ring: part(t - d.travel - d.sketch - d.note, d.ring) };
  }
  function timing(it) {
    const sp = (Number.isFinite(speed) ? speed : 1) * it.pace;
    const d = it.kind === 'heading' ? { travel: 0, sketch: 0, note: HEADING_S, ring: 0 }
      : { travel: it.kind === 'moment' ? stretches[it.idx].seconds : 0, sketch: it.spec ? pencil.sketchDuration(it.spec) : 0, note: pencil.noteDuration(it.b.note), ring: it.ring ? RING_S : 0 };
    for (const k in d) d[k] /= sp;
    d.total = d.travel + d.sketch + d.note + d.ring;
    return d;
  }
  function finishLive() {
    if (!live) return false;
    const it = live.it; live = null;
    it.done = true; it.fade = reduce ? 0 : 1;
    if (it.kind === 'moment') glance = { m: it, until: clock + 1.3 };
    if (whole) buildTL();
    dirty = true;
    onDone(it.id);
    return true;
  }

  // ---------- the timeline ----------
  const rw = () => region.right - region.left, rh = () => region.bottom - region.top;
  const tlScroll = () => ov.scrollTop;
  function layoutNow() {
    const shown = recap ? moments.filter(m => m.done) : doneMoments();
    return { ...timelineLayout({ years: shown.map(m => m.yr), width: rw(), height: rh(), heading: !!heading }), shown };
  }
  const restMoment = () => { const it = byId.get(restId); return it && it.kind === 'moment' ? it : null; };
  function curIndex() {
    const f = byId.get(focusId), m = restMoment();
    return recap || !m || (f && f.kind === 'heading') ? -1 : lay.shown.indexOf(m);
  }
  function tlLinePos(si, f) {
    const y = si === 0 ? lay.ys[0] - 90 * (1 - f) : lerp(lay.ys[si - 1], lay.ys[si] ?? lay.ys[si - 1] + 90, f);
    return { x: region.left + TL.spine + 2.4 * Math.sin(f * 9 + si * 1.7) * Math.sin(Math.PI * f), y: region.top + y - tlScroll() };
  }
  function tlThumb(m) {
    const i = lay.shown.indexOf(m);
    if (i < 0) return null;
    const top = region.top + lay.ys[i] - tlScroll() - 170 * lay.s / 2;
    return { x: region.left + lay.x0 + 130 * lay.s, y: top + FOOT * lay.s, s: lay.s };
  }
  function placeOverlay() {
    Object.assign(ov.style, { left: region.left + 'px', top: region.top + 'px', width: rw() + 'px', height: rh() + 'px' });
  }
  function buildTL() {
    lay = layoutNow();
    const n = lay.shown.length, cur = curIndex();
    list.textContent = '';
    hEl.hidden = subEl.hidden = !heading;
    if (heading) {
      hEl.textContent = heading.b.note.replace(/\*/g, '');
      hEl.style.top = '20px';
      const first = moments[0], last = moments[moments.length - 1], NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
      const span = first && last && first.yr != null && last.yr != null ? last.yr - first.yr : null;
      subEl.textContent = [span != null ? `${span.toLocaleString('en-GB')} years` : '', `${NUM[moments.length] || moments.length} moments`].filter(Boolean).join(', ');
      subEl.style.top = '54px';
    }
    for (let i = 0; i < n; i++) {
      const m = lay.shown[i], off = m.id === hidden;
      if (i && lay.showGaps && lay.gaps[i - 1].years != null) {
        const g = lay.gaps[i - 1], li = mk('li', 'lt-gap');
        li.textContent = off || lay.shown[i - 1].id === hidden ? '' : `${g.years} years`;
        li.style.top = ((lay.ys[i - 1] + lay.ys[i]) / 2 - 9) + 'px'; li.style.left = (lay.x0 + 2) + 'px';
        list.appendChild(li);
      }
      const li = mk('li'), btn = mk('button', 'lt-card' + (i === cur ? ' cur' : ''));
      btn.type = 'button';
      if (i === cur) btn.setAttribute('aria-current', 'true');
      const ch = Math.min(72, lay.minGap - 4);
      Object.assign(btn.style, { top: (lay.ys[i] - ch / 2) + 'px', left: (lay.x0 - 8) + 'px', height: ch + 'px', paddingLeft: (lay.tw + 20) + 'px' });
      const yr = mk('span', 'lt-yr'), t = mk('span', 'lt-t');
      yr.textContent = off ? '?' : m.year || '';   // no year (a review cue): no number either
      yr.hidden = !yr.textContent; t.textContent = off ? '' : m.title;
      btn.append(yr, t);
      btn.setAttribute('aria-label', off ? 'A moment, hidden while you answer. Go to it.' : `${m.year ? m.year + ': ' : ''}${m.title}. Go to it.`);
      btn.addEventListener('click', () => { if (whole && tl >= 1) api.lookAt(m.id); });
      li.appendChild(btn); list.appendChild(li);
    }
    inner.style.height = Math.max(rh(), lay.height + (recap || heading ? 0 : 40)) + 'px';
    dirty = true;
  }
  // where the timeline rests: from the top with a heading or for the recap, else on her moment (tlScrollFor)
  function snapTL() {
    const max = Math.max(0, inner.offsetHeight - rh()), cur = curIndex();
    const S = recap || heading || cur < 0 ? 0 : tlScrollFor(lay, cur, rh(), max);
    if (S > max) inner.style.height = (S + rh()) + 'px';      // room to scroll the top moment fully away
    ov.scrollTop = S;
  }
  function animateTL(to, secs, then = null) { tlFrom = tl; tlTo = to; tlT = clock; tlS = Math.max(1e-3, secs * Math.abs(to - tl)); tlOnDone = then; dirty = true; }
  function openTimeline({ recap: rc = false } = {}) {
    if (!moments.some(m => m.done) && !(live && live.it.kind === 'moment')) return false;
    if (endPlay && clock - endPlay.t0 < END_S) { pendingOpen = { recap: rc || (pendingOpen && pendingOpen.recap) }; return true; }   // the last moment's move first
    recap = rc;
    const was = whole;
    whole = true; free = null;
    placeOverlay(); ov.hidden = false; buildTL();
    if (!was) {
      snapTL();   // with a heading: from the top
      animateTL(1, reduce ? 0 : 1.15);
    }
    wantEnd = rc && !was;
    if (rc && was) scrollToEnd();                      // already open (the questions): it drifts on down now
    return true;
  }
  // the recap drifts on down to the last moment, as the class's own ending does
  function scrollToEnd() {
    setTimeout(() => { if (whole && recap) ov.scrollTo({ top: Math.max(0, inner.offsetHeight - rh()), behavior: reduce ? 'auto' : 'smooth' }); }, 400);
  }
  // to: the moment to land on (the line coils back up into it); none: back where the camera was
  function closeTimeline(to = null, { instant = false } = {}) {
    if (!whole && tl === 0) return;
    whole = false; wantEnd = false;
    if (to) { const R = restOf(to); Object.assign(cam, R); Object.assign(aim, R); }
    if (instant) { tl = tlTo = 0; tlOnDone = null; ov.hidden = true; recap = false; inner.style.opacity = '0'; }
    else animateTL(0, reduce ? 0 : 0.95, () => { ov.hidden = true; recap = false; });
    ov.style.pointerEvents = 'none';
    dirty = true;
  }

  // ---------- drawing ----------
  function bakeLayer(it, layer) {
    const s = 2 * dpr, pad = 30, c = makeCanvas();
    c.width = Math.ceil((layer.spec.w + pad * 2) * s); c.height = Math.ceil((layer.spec.h + pad * 2) * s);
    const g = c.getContext('2d'); g.scale(s, s); g.translate(pad, pad);
    pencil.drawSketch(g, layer.spec, 1, it.emphasis ? { ...opts, emphasis: it.emphasis } : opts);
    layer.bmp = { c, pad };
  }
  function bakeNote(it) {
    const s = 2 * dpr, pad = 26, c = makeCanvas();
    c.width = Math.ceil((it.note.w + pad * 2) * s); c.height = Math.ceil((it.note.h + pad * 2) * s);
    const g = c.getContext('2d'); g.scale(s, s); g.translate(pad, pad);
    pencil.drawNote(g, it.note, 1, opts);
    if (it.ring) pencil.drawRing(g, it.note.w, it.note.h, 1, opts);
    it.noteBmp = { c, pad };
  }
  // How much of a point is seen in depth (too near or too far: none), and where it is while the line
  // uncoils: what was seen slides from its place in depth to its place on the timeline; what wasn't
  // waits there and fades in.
  const vis = (q, nearTo, farFrom, farTo) => (q ? smooth(NEAR + 60, NEAR + nearTo, q.dz) * (1 - smooth(D + farFrom, D + farTo, q.dz)) : 0);
  function toTL(q, t, v) { const e = lerp(1, bl, v); return q ? { x: lerp(q.x, t.x, e), y: lerp(q.y, t.y, e) } : t; }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    captionRects.length = 0; sketchRects.length = 0; pen.ok = false;
    bl = tl > 0 ? smooth(0.18, 1, tl) : 0;
    if (tl > 0 && !lay) lay = layoutNow();
    // the uncoil starts with the camera pulling back, then everything slides to its place on the timeline
    camZ = cam.z;
    const pull = smooth(0, 0.55, tl), keep = { ...cam };
    cam.z -= 900 * pull; cam.y -= 300 * pull;
    const L = live ? phase(live) : null, items_ = [];
    // the line: finished stretches and the growing one, in chunks so the drawings can sit between them
    moments.forEach((m, i) => {
      const growing = live && live.it === m && L.travel < 1;
      if (!growing && !(m.done || (live && live.it === m))) return;
      const st = stretches[i], n = st.pts.length - 1;
      let pts = st.pts;
      if (growing) {
        const tip = tipAt(st, L.travel); pts = st.pts.slice(0, tip.idx + 1).concat([tip]);
        const P = project(tip.x, tip.y, tip.z); if (P) { pen.x = P.x; pen.y = P.y; pen.ok = true; }
      }
      for (let c = 0; c < pts.length - 1; c += 6) {
        const chunk = pts.slice(c, Math.min(pts.length, c + 7)), fs = chunk.map((_, k) => Math.min(1, (c + k) / n));
        items_.push({ z: chunk.reduce((s, p) => s + p.z, 0) / chunk.length, draw: () => drawLine(chunk, fs, i) });
      }
    });
    // the moments' layers and captions
    for (const m of moments) {
      const isLive = live && live.it === m;
      if (!m.done && !(isLive && L.travel >= 1)) continue;
      const total = m.layers.reduce((s, l) => s + l.spec.prims.length, 0);
      let before = 0;
      for (const l of m.layers) {
        const share = l.spec.prims.length / total, from = before; before += share;
        const p = m.done || !isLive ? 1 : clamp((L.sketch - from) / share, 0, 1);
        if (p <= 0) continue;
        const pl = planeOf(m, l.dz);
        items_.push({ z: pl.z, draw: () => drawPlane(pl, l, p, m) });
      }
      const pn = m.done ? 1 : L.note, pr = m.done ? 1 : L.ring;
      if (pn > 0) { const pl = planeOf(m, CAP_DZ); items_.push({ z: pl.z - 1, draw: () => drawCaption(pl, m, pn, pr) }); }
    }
    // the hundred-year marks on the line drawn so far
    for (const t of ticks) {
      const m = moments[t.i], isLive = live && live.it === m;
      if (m.done || (isLive && (L.travel >= 1 || tipAt(stretches[t.i], L.travel).z >= t.z))) items_.push({ z: t.z, draw: () => drawTick(t) });
    }
    items_.sort((a, b) => b.z - a.z);
    for (const it of items_) it.draw();
    // the words before the first moment (her question and her guess), on one plane where the line starts
    for (const it of words) {
      const isLive = live && live.it === it;
      if (!it.done && !isLive) continue;
      drawWords(it, it.done ? 1 : phase(live).note, it.done ? 1 : phase(live).ring);
    }
    if (bl > 0) drawTLMarks();
    Object.assign(cam, keep);
    // the board's own edges: what runs under the top bar or down to Orbit fades out; never over his line
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    if (!fades) fades = [fadeFill(region.top - 8, region.top + 24, 1, 0), fadeFill(region.bottom - 28, region.bottom, 0, 1)];
    if (fades[0]) { ctx.fillStyle = fades[0]; ctx.fillRect(0, 0, w, region.top + 24); }
    if (fades[1]) { ctx.fillStyle = fades[1]; ctx.fillRect(0, region.bottom - 28, w, h - region.bottom + 28); }
    if (Number.isFinite(floor) && floor < h) { ctx.fillStyle = '#000'; ctx.fillRect(0, floor, w, h - floor); }
    ctx.globalCompositeOperation = 'source-over';
    updateYear();
  }
  function fadeFill(y0, y1, a0, a1) {
    if (!(y1 > y0)) return null;
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    if (!g) return null;
    g.addColorStop(0, `rgba(0,0,0,${a0})`); g.addColorStop(1, `rgba(0,0,0,${a1})`);
    return g;
  }
  // the line in graphite: thicker near, thinner far; it dissolves close to the camera and far ahead
  function drawLine(pts, fs, si) {
    const P = []; let near = 1e9, ksum = 0, cnt = 0;
    for (let m = 0; m < pts.length; m++) {
      const p = pts[m], q = project(p.x, p.y, p.z);
      if (q) { near = Math.min(near, q.dz); ksum += q.k; cnt++; }
      if (bl > 0) P.push(toTL(q, tlLinePos(si, fs[m]), vis(q, 420, 300, 800)));
      else if (q) P.push(q);
    }
    if (P.length < 2) return;
    const kk = cnt ? ksum / cnt : 0;
    const aD = cnt ? smooth(NEAR + 60, NEAR + 420, near) * (1 - smooth(D + 300, D + 800, near)) : 0;
    const a = lerp(aD, 0.85, bl * bl);
    if (a <= 0.01) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const trace = (ox, oy) => { ctx.beginPath(); ctx.moveTo(P[0].x + ox, P[0].y + oy); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i].x + ox, P[i].y + oy); };
    trace(0, 0); ctx.strokeStyle = `rgba(${INK_RGB},${(0.8 * a).toFixed(3)})`; ctx.lineWidth = lerp(clamp(2 * kk, 0.7, 9), 1.9, bl); ctx.stroke();
    trace(0.7, -0.6); ctx.strokeStyle = `rgba(${INK_RGB},${(0.28 * a).toFixed(3)})`; ctx.lineWidth = lerp(clamp(1 * kk, 0.4, 5), 0.9, bl); ctx.stroke();
  }
  function drawTick(t) {
    const P = project(t.x, t.y, t.z);
    if (!P && bl <= 0) return;
    const aD = P ? smooth(NEAR + 60, NEAR + 380, P.dz) * (1 - smooth(D + 300, D + 800, P.dz)) : 0, a = lerp(aD, 0.75, bl);
    if (a <= 0.02) return;
    const T = bl > 0 ? { x: region.left + TL.spine, y: region.top + yOfYear(lay, t.c) - tlScroll() } : null;
    const Q = T ? toTL(P, T, aD) : P, x = Q.x, y = Q.y, pk = P ? P.k : 0;
    const hx = lerp(0, 7, bl), hy = lerp(9 * pk, 0, bl);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = `rgba(${INK_RGB},${(0.55 * a).toFixed(3)})`; ctx.lineWidth = lerp(clamp(1.2 * pk, 0.5, 4), 1.2, bl); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - hx * 1.4, y - hy); ctx.lineTo(x + hx * 0.2, y + hy); ctx.stroke();
    // (no number in depth, Liam: the year in the corner says it; the timeline keeps its numbers)
    if (bl > 0) { ctx.globalAlpha = 0.55 * bl; ctx.fillStyle = '#eef0f8'; ctx.font = '500 14px Caveat, cursive'; ctx.textAlign = 'right'; ctx.fillText(String(t.c), region.left + TL.spine - 14, y + 4); }
    ctx.restore();
  }
  // a layer: flat, facing us, fading as we reach it and pass through it; on the timeline every layer
  // slides onto the same small picture, so the stack becomes the sketch again
  function drawPlane(pl, l, p, m) {
    const P = project(pl.x, pl.y, pl.z);
    if (!P && bl <= 0) return;
    let a = P ? smooth(NEAR, NEAR + 260, P.dz) * (1 - smooth(D + 260, D + 760, P.dz)) : 0;
    let x = P ? P.x : 0, y = P ? P.y : 0, kk = P ? P.k * pl.s : 0;
    if (bl > 0) {
      const T = tlThumb(m);
      if (!T) a *= 1 - bl;
      else { const e = lerp(1, bl, a); x = P ? lerp(x, T.x, e) : T.x; y = P ? lerp(y, T.y, e) : T.y; kk = P ? lerp(kk, T.s, e) : T.s; a = lerp(a, 1, bl); }
    }
    a *= m.fade;
    if (a <= 0.01 || !(kk > 0)) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.setTransform(dpr * kk, 0, 0, dpr * kk, dpr * x, dpr * y);
    ctx.translate(-l.spec.w / 2, -FOOT);
    if (p >= 1 && l.moving) pencil.drawSketch(ctx, movesAt(m.spec, passOf(m)), 1, opts);
    else if (p >= 1) { if (!l.bmp) bakeLayer(m, l); ctx.drawImage(l.bmp.c, -l.bmp.pad, -l.bmp.pad, l.spec.w + l.bmp.pad * 2, l.spec.h + l.bmp.pad * 2); }
    else {
      pencil.drawSketch(ctx, l.spec, p, m.emphasis ? { ...opts, emphasis: m.emphasis } : opts);
      if (pencil.sketchTip) { const t = pencil.sketchTip(l.spec, p, tmp); if (t) { pen.x = x + (t.x - l.spec.w / 2) * kk; pen.y = y + (t.y - FOOT) * kk; pen.ok = true; } }
    }
    ctx.restore();
    if (l.dz === 0 || l === m.layers[0]) sketchRects.push({ id: m.id, x: x - l.spec.w / 2 * kk, y: y - FOOT * kk, w: l.spec.w * kk, h: l.spec.h * kk });
  }
  function drawCaption(pl, m, p, pr) {
    const P = project(pl.x, pl.y, pl.z);
    if (!P) return;
    // the caption goes first as the view leaves, before it grows big enough to slide across Orbit
    const kk = P.k * pl.s, a = smooth(NEAR + 150, NEAR + 330, P.dz) * (1 - smooth(D + 260, D + 760, P.dz)) * (1 - smooth(0.05, 0.4, tl)) * m.noteA * m.fade;
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.setTransform(dpr * kk, 0, 0, dpr * kk, dpr * P.x, dpr * P.y);
    ctx.translate(-m.note.w / 2, 22);
    if (p >= 1 && (pr >= 1 || !m.ring)) { if (!m.noteBmp) bakeNote(m); ctx.drawImage(m.noteBmp.c, -m.noteBmp.pad, -m.noteBmp.pad, m.note.w + m.noteBmp.pad * 2, m.note.h + m.noteBmp.pad * 2); }
    else {
      pencil.drawNote(ctx, m.note, p, opts);
      if (m.ring && pr > 0) pencil.drawRing(ctx, m.note.w, m.note.h, pr, opts);
      const t = p < 1 ? pencil.noteTip && pencil.noteTip(m.note, p, tmp) : m.ring && pr < 1 && pencil.ringTip ? pencil.ringTip(m.note.w, m.note.h, pr, tmp) : null;
      if (t) { pen.x = P.x + (t.x - m.note.w / 2) * kk; pen.y = P.y + (22 + t.y) * kk; pen.ok = true; }
    }
    ctx.restore();
    captionRects.push({ id: m.id, x: P.x - m.note.w / 2 * kk, y: P.y + 22 * kk, w: m.note.w * kk, h: m.note.h * kk, px: NOTE_SIZE * kk });
  }
  function drawWords(it, p, pr) {
    const P = project(0, it.top, 0);
    if (!P) return;
    const a = smooth(NEAR, NEAR + 220, P.dz) * (1 - smooth(D + 260, D + 760, P.dz)) * (1 - bl) * it.fade;
    if (a <= 0.01) return;
    const kk = P.k;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.setTransform(dpr * kk, 0, 0, dpr * kk, dpr * P.x, dpr * P.y);
    ctx.translate(-it.note.w / 2, 0);
    if (p >= 1 && (pr >= 1 || !it.ring)) { if (!it.noteBmp) bakeNote(it); ctx.drawImage(it.noteBmp.c, -it.noteBmp.pad, -it.noteBmp.pad, it.note.w + it.noteBmp.pad * 2, it.note.h + it.noteBmp.pad * 2); }
    else {
      pencil.drawNote(ctx, it.note, p, opts);
      if (it.ring && pr > 0) pencil.drawRing(ctx, it.note.w, it.note.h, pr, opts);
      const t = p < 1 ? pencil.noteTip && pencil.noteTip(it.note, p, tmp) : it.ring && pr < 1 && pencil.ringTip ? pencil.ringTip(it.note.w, it.note.h, pr, tmp) : null;
      if (t) { pen.x = P.x + (t.x - it.note.w / 2) * kk; pen.y = P.y + t.y * kk; pen.ok = true; }
    }
    ctx.restore();
    captionRects.push({ id: it.id, x: P.x - it.note.w / 2 * kk, y: P.y, w: it.note.w * kk, h: it.note.h * kk, px: NOTE_SIZE * kk });
  }
  // on the timeline: a dot for each moment (hers in orange), break marks, a short stroke to each picture,
  // and where the class still goes on, the line running on a little and fading
  function drawTLMarks() {
    const S = tlScroll(), n = lay.shown.length, cur = curIndex(), X = region.left + TL.spine;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = bl;
    for (let i = 0; i < n; i++) {
      const y = region.top + lay.ys[i] - S;
      if (i && lay.gaps[i - 1].broken) {
        const m = region.top + (lay.ys[i - 1] + lay.ys[i]) / 2 - S;
        ctx.fillStyle = BG; ctx.fillRect(X - 8, m - 7, 16, 14);
        ctx.strokeStyle = `rgba(${INK_RGB},.7)`; ctx.lineWidth = 1.6;
        for (const o of [-4, 4]) { ctx.beginPath(); ctx.moveTo(X - 7, m + o + 3); ctx.lineTo(X + 7, m + o - 3); ctx.stroke(); }
      }
      if (i === cur) {
        ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.arc(X, y, 6.5, 0, 6.283); ctx.fill();
        ctx.strokeStyle = 'rgba(255,138,76,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, y, 12, 0, 6.283); ctx.stroke();
      } else {
        ctx.fillStyle = BG; ctx.beginPath(); ctx.arc(X, y, 5, 0, 6.283); ctx.fill();
        ctx.strokeStyle = `rgba(${INK_RGB},.9)`; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.strokeStyle = `rgba(${INK_RGB},.35)`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X + 14, y); ctx.lineTo(region.left + lay.x0 - 4, y); ctx.stroke();
    }
    if (n && !recap && !heading && !live) {
      const y = region.top + lay.ys[n - 1] - S, g = ctx.createLinearGradient(0, y + 14, 0, y + 70);
      g.addColorStop(0, `rgba(${INK_RGB},.6)`); g.addColorStop(1, `rgba(${INK_RGB},0)`);
      ctx.strokeStyle = g; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X, y + 14); ctx.lineTo(X + 1.5, y + 70); ctx.stroke();
    }
    ctx.restore();
  }
  // The year, counting as the line travels: where the camera looks along the journey, between the dates
  // of the moments around it (arithmetic only). Not on the timeline, which has its own years.
  let yearShown = '';
  function updateYear() {
    let show = false, y = 0;
    const m0 = moments[0];
    if (!whole && tl < 0.05 && m0 && m0.yr != null && moments.every(m => m.yr != null)) {
      const zf = cam.z + D, target = live && live.it.kind === 'moment' ? live.it : moments[Math.min(moments.length - 1, Math.max(0, Math.round((free ? free.p : 0)) - 1))];
      const hi = Math.max(target.yr, ...moments.filter(m => m.done).map(m => m.yr));
      if (zf >= m0.z - 40) { y = Math.round(clamp(m0.yr + (zf - m0.z) / YEARS_TO_DEPTH, m0.yr, hi)); show = true; }
    }
    const txt = show ? (y < 500 ? `AD ${y}` : String(y)) : '';
    if (txt !== yearShown) {
      if (txt) yearEl.textContent = txt;
      yearEl.classList.toggle('on', show); yearShown = txt;
    }
    yearEl.style.top = (region.top + 4) + 'px';
    yearEl.style.right = Math.max(12, (w || 0) - region.right + 16) + 'px';
  }

  // ---------- the camera ----------
  const curP = () => (free ? free.p : (() => { const m = restMoment() || moments[moments.length - 1]; return m ? m.idx + 1 : 0; })());
  function flyTo(p, secs, then = null) {
    const from = curP();
    free = { p: from, fly: { from, to: p, t0: clock, s: reduce ? 1e-3 : secs, then } };
  }
  const reachedP = () => { let n = 0; for (const m of moments) if (m.done) n = m.idx + 1; return n; };
  function aimFollow() {
    if (whole) return;
    if (free) {
      if (free.fly) {
        const f = free.fly, u = clamp((clock - f.t0) / f.s, 0, 1), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        free.p = lerp(f.from, f.to, e);
        if (u >= 1) { free.fly = null; free.p = f.to; if (f.then) f.then(); }
      } else if (free.to != null && !dragging) { free.p += (free.to - free.p) * 0.14; if (Math.abs(free.to - free.p) < 0.002) { free.p = free.to; const m = moments[free.to - 1]; if (m) { restId = m.id; away = m.id !== focusId; } free = null; } }
      if (free && stretches.length) {
        const pt = linePoint(Math.max(1e-3, dwell(free.p))), A = aimFor(pt, stretches[pt.i], pt.u);
        Object.assign(aim, A); dirty = true;
        return;
      }
    }
    if (live && live.it.kind === 'moment' && phase(live).travel < 1 && restId === live.it.id) {
      const st = stretches[live.it.idx], tip = tipAt(st, phase(live).travel), u = (tip.z - st.A.z) / (st.B.z - st.A.z || 1);
      Object.assign(aim, aimFor({ ...tip, i: live.it.idx }, st, clamp(u, 0, 1)));
      return;
    }
    const R = restOf(byId.get(restId));
    if (R) Object.assign(aim, R);
  }
  // she swipes up to fly forward along the line, down to fly back (a full stretch is about 320 px)
  function scrub(dp) {
    const max = reachedP();
    if (!max) return;
    if (!free) free = { p: curP() };
    free.fly = null; free.to = null; free.p = clamp(free.p + dp, 1, max); away = true; dirty = true;
  }

  // ---------- adding ----------
  function addMoment(it) {
    const j = moments.length, prev = moments[j - 1], spec = it.spec;
    it.kind = 'moment'; it.idx = j;
    it.yr = yearOf(it.b.note);
    Object.assign(it, titleOf(it.b.note));
    it.z = !prev ? (words.length ? 1100 : 0) : prev.z + (it.yr != null && prev.yr != null && it.yr > prev.yr ? (it.yr - prev.yr) * YEARS_TO_DEPTH : NO_YEAR_DEPTH);
    it.x = SPOT[j % SPOT.length][0]; it.y = SPOT[j % SPOT.length][1];
    // where the line joins the drawing: the stroke marked entry and spec.exit (round 2), or the joins
    // table (round 1), or the drawing's sides
    const jn = joins[it.b.art], inPrim = spec.prims.find(p => p.entry) || (jn ? spec.prims.find(p => (p.d || '').startsWith(jn.in)) : null);
    const at = inPrim && inPrim.d.match(/^M\s*([\d.]+)\s+([\d.]+)/);
    it.inAt = at ? [+at[1], +at[2], layerOf(inPrim)] : [spec.w * 0.08, FOOT - 4, 'mid'];
    it.outAt = spec.exit || (jn ? jn.out : [spec.w * 0.92, FOOT * 0.55, 'mid']);
    it.layers = layersOf(spec, at ? inPrim : null, !!(jn || spec.exit));
    it.accent = accentCentre(spec);
    moments.push(it);
    buildStretch(j); buildTicks();
    fitView();
  }
  function addWords(it) {
    it.kind = 'words';
    const last = words[words.length - 1];
    it.top = last ? last.top + last.note.h + 26 : -150;
    words.push(it);
  }

  const api = {
    get items() { return items; },
    get drawing() { return !!live; },
    get focusId() { return focusId; },
    get following() { return !away && !free; },
    get overviewing() { return whole; },
    get drawn() { return { captions: captionRects.map(q => ({ ...q })), sketches: sketchRects.map(q => ({ ...q })) }; },
    get year() { return yearShown; },
    get timeline() { return tl; },
    get camera() { return cam; },
    has: id => byId.has(id),
    setFloor(y) { const f = Number.isFinite(y) ? y : NaN; if (f !== floor && !(Number.isNaN(f) && Number.isNaN(floor))) { floor = f; dirty = true; } },
    setSize(sz) { newSize = sz; dirty = true; },
    setRegion(rg) {
      if (rg.left === region.left && rg.top === region.top && rg.right === region.right && rg.bottom === region.bottom) return;
      const first = !(region.bottom > region.top);
      region = { ...rg }; fades = null; fitView();
      if (first) Object.assign(view, viewTo);
      if (whole || tl > 0) { placeOverlay(); buildTL(); if (whole && !recap) snapTL(); }   // the board resized: rest again
      dirty = true;
    },
    hideNote(id) {
      hidden = id;
      for (const it of items) it.noteTo = it.id === id && it.kind === 'moment' ? 0 : 1;
      if (whole) buildTL();
      dirty = true;
    },
    noteShown: id => { const it = byId.get(id); return it ? it.noteA : null; },
    // The whole line. False if nothing is drawn yet.
    overview() { away = false; return openTimeline(); },
    itemAt: () => null,                          // on the whole line the moments are real buttons
    // Look at another moment (the class stays on its own): along the line, or coiled back out of the timeline
    lookAt(id) {
      const it = byId.get(id);
      if (!it) return;
      away = id !== focusId;
      go(it);
    },
    follow() {
      away = false;
      const it = byId.get(focusId);
      if (it && it.kind === 'heading') { if (!whole) openTimeline(); else closeTimeline(moments[moments.length - 1]); restId = moments.length ? moments[moments.length - 1].id : restId; return; }
      if (it) go(it); else if (whole) closeTimeline();
    },
    focus(id, { snap = false } = {}) {
      const it = byId.get(id);
      if (!it) return;
      focusId = id; away = false;
      if (it.kind === 'heading') { openTimeline(); return; }
      go(it);
      if (snap) { const R = restOf(it); if (R) { Object.assign(cam, R); Object.assign(aim, R); } }
    },
    // The view drifts on: 'down' past the last moment (the line straightens into the recap), 'up' (leaving)
    drift(dir) {
      focusId = null; free = null;
      if (dir === 'down') openTimeline({ recap: true });
      else closeTimeline();
      dirty = true;
    },
    finish: finishLive,
    get speed() { return speed; },
    set speed(v) { speed = v; if (live) { if (!Number.isFinite(v)) finishLive(); else { const u = live.t / live.tl.total; live.tl = timing(live.it); live.t = u * live.tl.total; } } },
    emphasise(id, emphasis) {
      const it = byId.get(id);
      if (!it || it.kind !== 'moment' || it.emphasis === emphasis) return;
      it.emphasis = emphasis;
      for (const l of it.layers) l.bmp = null;
      dirty = true;
    },
    pan(dx, dy) { if (!whole && !live) { dragging = true; scrub(-dy / 320); } },
    // she lets go of a swipe: the view settles on the nearest moment
    release() { dragging = false; if (free && !free.fly) free.to = Math.round(clamp(free.p, 1, Math.max(1, reachedP()))); },
    clear() {
      items = []; byId.clear(); moments = []; words = []; heading = null; stretches = []; ticks = [];
      r = rng(9157); live = null; focusId = restId = null; away = false; free = null; hidden = null; recap = false;
      endPlay = null; pendingOpen = null; glance = null;
      closeTimeline(null, { instant: true }); lay = null;
      Object.assign(cam, { x: 0, y: 0, z: -D }); Object.assign(aim, cam);
      yearEl.classList.remove('on'); yearShown = '';
      dirty = true;
    },
    add(b, { instant = false } = {}) {
      if (byId.has(b.id)) return byId.get(b.id);
      if (live) finishLive();
      const spec = b.art ? art[b.art] : null;
      const note = pencil.layoutNote(ctx, b.note, { size: NOTE_SIZE, maxWidth: NOTE_WIDTH });
      const it = { id: b.id, b, spec, note, ring: !!b.ring, pace: b.pace === 'slow' ? 0.6 : 1, noteBmp: null, noteA: 1, noteTo: hidden === b.id ? 0 : 1, fade: 1, emphasis: null, done: false };
      if (spec) addMoment(it);
      else if (moments.length) { it.kind = 'heading'; heading = it; }
      else addWords(it);
      items.push(it); byId.set(it.id, it);
      live = { it, t: 0, tl: timing(it) };
      if (it.kind === 'heading') {
        const last = moments[moments.length - 1];
        if (!instant && !reduce && last && last.done && last.spec.moves && !whole) endPlay = { m: last, t0: clock };
        openTimeline();
      }
      if (instant || reduce || !Number.isFinite(speed)) finishLive();
      if (instant) it.fade = 1;
      dirty = true;
      return it;
    },
    penPoint() { return live && pen.ok ? pen : null; },
    liveRect(out) {
      if (!live || !captionRects.length) return null;
      const c = captionRects.find(q => q.id === live.it.id), s = sketchRects.find(q => q.id === live.it.id);
      if (!c && !s) return null;
      const a = s || c, b2 = c || s;
      out.left = Math.min(a.x, b2.x); out.top = Math.min(a.y, b2.y); out.right = Math.max(a.x + a.w, b2.x + b2.w); out.bottom = Math.max(a.y + a.h, b2.y + b2.h);
      return out;
    },
    // The rule "the line never cuts through a title", checked: from where the camera stops in front of
    // each moment, no visible point of the line coming in or going out falls on its caption.
    crossings(margin = 8) {
      const keepC = { ...cam }, keepV = { ...view }, out = [];
      Object.assign(view, viewTo);
      for (const b of moments) {
        Object.assign(cam, restOf(b));
        const f = (D + CAP_DZ) / D, ey = b.y - EYE, py = ey + (b.y - ey) * f, z = b.z + CAP_DZ;
        const corner = (u, v) => project(b.x + (u - b.spec.w / 2) * f, py + (v - FOOT) * f, z);
        const c0 = corner(b.spec.w / 2 - b.note.w / 2, FOOT + 22), c1 = corner(b.spec.w / 2 + b.note.w / 2, FOOT + 22 + b.note.h);
        const box = { x0: c0.x - margin, y0: c0.y - margin, x1: c1.x + margin, y1: c1.y + margin };
        for (const si of [b.idx, b.idx + 1]) {
          const st = stretches[si];
          if (!st) continue;
          for (const p of st.pts) {
            const P = project(p.x, p.y, p.z);
            if (P && P.dz > NEAR + 60 && P.x > box.x0 && P.x < box.x1 && P.y > box.y0 && P.y < box.y1) out.push({ moment: b.id, stretch: si, at: [Math.round(P.x), Math.round(P.y)] });
          }
        }
      }
      Object.assign(cam, keepC); Object.assign(view, keepV);
      return out;
    },
    // Once per frame, with real seconds. Returns true if it drew.
    frame(dt) {
      if (newSize) {
        ({ width: w, height: h, dpr } = newSize); newSize = null;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        fades = null;
        for (const it of items) { it.noteBmp = null; if (it.layers) for (const l of it.layers) l.bmp = null; }
        dirty = true;
      }
      if (!(dt > 0)) dt = 0;
      clock += dt;
      // the view eases into a new fit (Orbit moved, the keyboard came) instead of jumping
      const kv = reduce ? 1 : 1 - Math.exp(-dt * 8);
      for (const k of ['sc', 'F', 'cx', 'hy']) { const d = viewTo[k] - view[k]; if (Math.abs(d) > 1e-3) { view[k] += d * kv; dirty = true; } else view[k] = viewTo[k]; }
      for (const it of items) if (it.noteA !== it.noteTo) {
        it.noteA = reduce ? it.noteTo : it.noteTo > it.noteA ? Math.min(it.noteTo, it.noteA + dt / 0.25) : Math.max(it.noteTo, it.noteA - dt / 0.12);
        dirty = true;
      }
      for (const it of items) if (it.fade < 1) { it.fade = Math.min(1, it.fade + dt / 0.25); dirty = true; }
      if (live) {
        const wasTravel = live.it.kind === 'moment' && phase(live).travel < 1;
        live.t += dt; dirty = true;
        if (whole && wasTravel && phase(live).travel >= 1) buildTL();
        if (live.t >= live.tl.total) finishLive();
      }
      if (tl !== tlTo) {
        const u = clamp((clock - tlT) / tlS, 0, 1);
        tl = lerp(tlFrom, tlTo, u); dirty = true;
        if (u >= 1) {
          tl = tlTo; const f = tlOnDone; tlOnDone = null; if (f) f();
          if (tl === 1 && wantEnd) { wantEnd = false; scrollToEnd(); }
        }
        inner.style.opacity = smooth(0.62, 1, tl).toFixed(3);
        ov.style.pointerEvents = tl === 1 && whole ? 'auto' : 'none';
      }
      if (pendingOpen && (!endPlay || clock - endPlay.t0 >= END_S)) { const o = pendingOpen; pendingOpen = null; openTimeline(o); }
      if (endPlay && clock - endPlay.t0 < END_S + 0.2) dirty = true;
      aimFollow();
      // the camera trails its aim: across and up and down more loosely than forward, so it sways with the line
      const kz = reduce ? 1 : 1 - Math.exp(-dt * 6), kxy = reduce ? 1 : 1 - Math.exp(-dt * 3.4);
      for (const [p, kk] of [['x', kxy], ['y', kxy], ['z', kz]]) { const d = aim[p] - cam[p]; if (Math.abs(d) > 0.05) { cam[p] += d * kk; dirty = true; } else cam[p] = aim[p]; }
      rideFrame(dt);
      if (!dirty) return false;
      dirty = false;
      draw();
      return true;
    },
    // How Orbit rides along (js/flow.js adds it onto him): lean, ear swing, squash, head turn (radians),
    // a move and size for his place, and a face. All zero when nothing is moving.
    get ride() { return ride; },
    // Where his eyes should go when the pencil isn't drawing: what he reacts to, just ahead of a flight,
    // or a glance at the orange thing when a moment is done. null: his own.
    lookPoint() { return look.ok ? look : null; },
    // The drawn moment the view is resting on (not on the timeline, not moving), or null.
    get restingOn() {
      if (whole || tl > 0 || free || (live && live.it.kind === 'moment' && phase(live).travel < 1)) return null;
      const m = restMoment();
      return m && m.done ? m.id : null;
    },
  };

  // ---------- Orbit rides along ----------
  // Nothing new moves on its own: he answers motion that is already happening. He leans into the line's
  // turns with his ears swinging behind and sinks a little as the view speeds up; as the view passes a
  // sketch he reacts with his whole body in step with its move (flap: hops and beats his ears with the
  // eagle; watch: turns and leans after the ships; start: starts back, wide-eyed, a shiver; tip: tips
  // after the crown; nod: two nods as the seal stamps).
  const ride = { lean: 0, ear: 0, squash: 0, turn: 0, dx: 0, dy: 0, scale: 1, face: null };
  const look = { x: 0, y: 0, ok: false };
  const rs = { px: 0, pz: 0, vx: 0, vz: 0, lean: 0, ear: 0, sink: 0, rLean: 0, turn: 0, dy: 0, grow: 0, earB: 0, squash: 0, started: false };
  const bump = (t, a, b) => smooth(a, (a + b) / 2, t) * (1 - smooth((a + b) / 2, b, t));
  const onScreen = (m, u, v, layer) => { const q = sketchPoint(m, u, v, layer), P = project(q.x, q.y, q.z); return P && P.x > -40 && P.x < w + 40 && P.y > -40 && P.y < h + 40 ? P : null; };
  const faces = { wide: { kind: 'wide', amount: 0 }, happy: { kind: 'happy', amount: 0 } };
  function rideFrame(dt) {
    if (!(dt > 0)) return;
    if (!rs.started) { rs.px = cam.x; rs.pz = cam.z; rs.started = true; }
    const e = x => 1 - Math.exp(-dt * x);
    const vx = (cam.x - rs.px) / dt, vz = (cam.z - rs.pz) / dt;
    rs.px = cam.x; rs.pz = cam.z;
    rs.vx += (vx - rs.vx) * e(2.6); rs.vz += (vz - rs.vz) * e(2.6);
    const still = reduce || whole || tl > 0;
    const leanTo = still ? 0 : clamp(rs.vx * view.sc * 0.0019, -0.32, 0.32), speed = still ? 0 : clamp(Math.abs(rs.vz) / 800, 0, 1);
    rs.lean += (leanTo - rs.lean) * e(3);
    rs.ear += (-leanTo * 1.6 - rs.ear) * e(2);
    rs.sink += (speed - rs.sink) * e(2.5);

    let target = null, earBeat = 0, squash = 0, face = null, rLean = 0, turn = 0, dy = 0, grow = 0;
    const near = still ? null : moments.find(m => m.done && m.spec.react && passOf(m) > 0.001 && passOf(m) < 0.999);
    if (near) {
      const t = passOf(near), R = near.spec.react, on = bump(t, 0, 1), [u, v, layer] = R.at(t);
      target = onScreen(near, u, v, layer || 'front');
      if (R.kind === 'flap') { const beat = Math.sin(t * t * (3 - 2 * t) * Math.PI * 4) * Math.sin(Math.PI * t); earBeat = 0.75 * beat; dy = -14 * Math.abs(beat); grow = 0.05 * on; face = 'happy:' + 0.6 * on; }
      if (R.kind === 'watch') { turn = -0.55 * on; rLean = -0.18 * on; earBeat = -0.25 * on; }
      if (R.kind === 'start') { const j = bump(t, 0, 0.7); squash = 0.26 * j; dy = -18 * j; grow = -0.1 * j; face = j > 0.05 ? 'wide:' + Math.min(1, j * 1.4) : null; rLean = 0.1 * Math.sin(t * 46) * j; earBeat = 0.5 * j; }
      if (R.kind === 'tip') { rLean = 0.28 * on; turn = 0.45 * on; dy = 6 * on; }
      if (R.kind === 'nod') { const n1 = Math.max(0, 1 - Math.abs(t - 0.36) / 0.12), n2 = Math.max(0, 1 - Math.abs(t - 0.6) / 0.1) * 0.5; squash = 0.3 * (n1 + n2); dy = 12 * (n1 + n2); face = n1 + n2 > 0.1 ? 'happy:' + Math.min(1, n1 + n2) : null; }
    }
    rs.rLean += (rLean - rs.rLean) * e(9); rs.turn += (turn - rs.turn) * e(5); rs.dy += (dy - rs.dy) * e(12);
    rs.grow += (grow - rs.grow) * e(8); rs.earB += (earBeat - rs.earB) * e(16); rs.squash += (squash - rs.squash) * e(14);
    ride.lean = rs.lean + rs.rLean; ride.ear = rs.ear + rs.earB; ride.squash = Math.max(0, rs.squash); ride.turn = rs.turn;
    ride.dx = rs.lean * 40; ride.dy = rs.sink * 8 + rs.dy; ride.scale = (1 - 0.06 * rs.sink) * (1 + rs.grow);
    if (face) { const [k, a] = face.split(':'); faces[k].amount = +a; ride.face = faces[k]; } else ride.face = null;

    // where he looks, when the pencil isn't drawing
    if (!target && !still) {
      if (free && (free.fly || dragging || (free.to != null && Math.abs(free.to - free.p) > 0.02)) && stretches.length) {
        const pt = linePoint(Math.max(1e-3, dwell(clamp(free.p + 0.12, 0, Math.max(1, reachedP()))))), P = project(pt.x, pt.y, pt.z);
        if (P) target = P;                                                    // just ahead of where she's flying
      } else if (glance && clock < glance.until && !free && !live && restId === glance.m.id) target = onScreen(glance.m, ...glance.m.accent, 'front');
    }
    look.ok = !!target;
    if (target) { look.x = clamp(target.x, -60, w + 60); look.y = clamp(target.y, -60, h + 60); }
  }
  // to a moment: out of the timeline (the line coils back up into it) or along the line (a short flight)
  function go(it) {
    restId = it.id;
    if (it.kind !== 'moment') { free = null; if (whole) closeTimeline(); return; }
    if (whole) { free = null; closeTimeline(it); return; }
    if (!it.done || (live && live.it === it)) { free = null; return; }
    const target = it.idx + 1;
    if (Math.abs(curP() - target) < 0.02) { free = null; return; }
    flyTo(target, Math.abs(curP() - target) > 1.5 ? 1.2 : 1.0, () => { free = null; });
  }
  return api;
}
