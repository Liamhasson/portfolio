// Cutout moments (docs/superpowers/specs/2026-11-28-orbit-cutouts-design.md): rare, short pop-ups at real
// milestones. Orbit comes forward big into the middle of the screen; his spheres act out what happened
// (an act, js/field.js) while his body and eyes show how he feels; the distortion wave ripples out from
// him over a picture of the page; one bold line of 6 words at most; a buzz. A tap skips it, and it ends by
// itself in about 4 s (Liam, 28 Nov: unhurried). Reduced motion: his face and the line, held, no wave, no travel.
//
// Four beats, as fractions of the cutout's time: gather (the page dims, he sets off), arrive (he comes
// toward us, big, into the middle), perform, return (back to his spot at his own size).
//
//   const cutouts = createCutouts({ orbit, spotOf, middleOf, lineEl, wave, buzz, reduce });
//   cutouts.play('fixed')  → resolves true when it's over (false if another took over)
//   cutouts.skip()         → he goes back from where he is
//   cutouts.stop()         → over at once, he's on his spot (she left the screen)

import { waveStyle, waveAt, waveDuration } from './wavegl.js';
import { createBank } from './bank.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const easeOut = x => 1 - (1 - clamp(x, 0, 1)) ** 3;
const seg = (k, a, b) => clamp((k - a) / (b - a), 0, 1);
const TAU = Math.PI * 2;

export const BEATS = Object.freeze({ gather: 0.1, arrive: 0.32, perform: 0.8 });
// a gentle start and a slow arrival (Orbit's rule 1), smoother than smoothstep
const glide = x => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };


// a happy hop of height h (screen short sides) on the click, a landing squash, a smaller settling hop
const hops = (k, h, h2) => ({
  dy: 0.008 * Math.sin(TAU * seg(k, 0, 0.2)) - h * Math.sin(Math.PI * seg(k, 0.24, 0.52)) - h2 * Math.sin(Math.PI * seg(k, 0.66, 0.82)),
  squash: 0.05 * Math.max(0, Math.sin(TAU * seg(k, 0, 0.2))) + 2 * h * Math.sin(Math.PI * seg(k, 0.52, 0.66)) + 0.04 * Math.sin(Math.PI * seg(k, 0.82, 0.92)),
  lean: 0, turn: 0,
});
// His body moves (k runs 0..1 through the perform beat; dy in screen short sides, up < 0; each is 0 at
// both ends). A moment's spheres keep its meaning; its versions vary how he feels about it.
const spinOf = (k, a = 0.22, b = 0.62) => TAU * glide(seg(k, a, b)) * (k < 0.99 ? 1 : 0);
const jumpThrough = k => ({ dy: 0.012 * Math.sin(Math.PI * seg(k, 0.06, 0.24)) - 0.07 * Math.sin(Math.PI * seg(k, 0.24, 0.56)) - 0.015 * Math.sin(Math.PI * seg(k, 0.7, 0.84)),
  squash: 0.1 * Math.sin(Math.PI * seg(k, 0.06, 0.24)) + 0.1 * Math.sin(Math.PI * seg(k, 0.56, 0.7)) + 0.04 * Math.sin(Math.PI * seg(k, 0.84, 0.94)), lean: 0, turn: 0 });
export const MOVES = Object.freeze({
  hop: (h = 0.045, h2 = 0.016) => k => hops(k, h, h2),
  spin: (h = 0.03) => k => ({ ...hops(k, h, 0.01), turn: spinOf(k) }),
  wiggle: () => k => ({ dy: -0.02 * Math.sin(Math.PI * seg(k, 0.24, 0.5)), squash: 0.06 * Math.sin(Math.PI * seg(k, 0.5, 0.62)), lean: 0.14 * Math.sin(TAU * 2 * seg(k, 0.3, 0.8)) * (1 - seg(k, 0.3, 0.8)), turn: 0 }),
  twoHops: (h = 0.035) => k => ({ dy: -h * Math.sin(Math.PI * seg(k, 0.22, 0.42)) - h * Math.sin(Math.PI * seg(k, 0.5, 0.7)), squash: 2 * h * Math.sin(Math.PI * seg(k, 0.42, 0.5)) + 2 * h * Math.sin(Math.PI * seg(k, 0.7, 0.8)), lean: 0, turn: 0 }),
  stretch: () => k => ({ dy: -0.03 * Math.sin(Math.PI * seg(k, 0.15, 0.5)), squash: -0.08 * Math.sin(Math.PI * seg(k, 0.15, 0.5)) + 0.08 * Math.sin(Math.PI * seg(k, 0.5, 0.64)), lean: 0, turn: 0 }),
  bow: () => k => ({ dy: 0.025 * Math.sin(Math.PI * seg(k, 0.25, 0.75)), squash: 0.07 * Math.sin(Math.PI * seg(k, 0.25, 0.75)), lean: 0, turn: 0 }),
  nod: (a = 1) => k => ({ dy: 0.012 * a * Math.sin(TAU * 2 * seg(k, 0.2, 0.6)), squash: 0.05 * a * Math.max(0, Math.sin(TAU * 2 * seg(k, 0.2, 0.6))), lean: 0, turn: 0 }),
  lean: (side = 1) => k => ({ dy: 0.006 * Math.sin(TAU * seg(k, 0, 0.2)), squash: 0, lean: side * 0.12 * smooth(seg(k, 0.15, 0.4)) * (1 - smooth(seg(k, 0.85, 1))), turn: 0 }),
  jumpThrough: () => jumpThrough,
  jumpSpin: () => k => ({ ...jumpThrough(k), turn: spinOf(k, 0.24, 0.56) }),
});
const V = (id, pose, faces) => Object.freeze({ id, pose, ...(faces ? { faces: Object.freeze(faces) } : {}) });
// The rare surprise (about 1 in 8): a bigger, spinning hop, his most excited face, and a wave of hops
// running through his spheres after the click (orbit.act's flourish).
const SURPRISE = Object.freeze({ id: 'surprise', flourish: true, pose: k => ({ ...hops(k, 0.06, 0.02), turn: spinOf(k, 0.24, 0.6) }) });
const surpriseFor = faces => Object.freeze({ ...SURPRISE, faces: Object.freeze([faces[0], [0.44, 'combo']]) });
const cut = (line, act, faces, wave, versions, extra = {}) => Object.freeze({
  ms: 4000, grow: 2.2, line, act, faces: Object.freeze(faces), wave: Object.freeze(wave),
  pose: versions[0].pose, versions: Object.freeze(versions), surprise: extra.calm ? null : surpriseFor(faces), ...extra,
});

// pose(k) / versions: k runs 0..1 through the perform beat; dy in screen short sides (as js/reactions.js), up < 0
export const CUTOUTS = Object.freeze({
  // Put right, the strongest (her answer to a question that tripped her up before; "You got it!", Liam, 28
  // Nov). He comes in happy while the spheres are still scattered; on their click (the act's 1.35 s, 44%
  // in) he smiles proudly and bounces. Happy like a big brother, never a frown.
  fixed: cut('You got it!', 'fixed', [[0, 'recovered'], [0.44, 'proud']], { kind: 'ripple', energy: 1 },
    [V('hop', MOVES.hop(0.045, 0.016)), V('twoHops', MOVES.twoHops()), V('wiggle', MOVES.wiggle())]),
  // Three in a row: a hop toward us as the third sphere comes out, then whirl.
  three: cut('Three in a row!', 'three', [[0, 'recovered'], [0.44, 'proud']], { kind: 'rise', level: 1 },
    [V('hop', MOVES.hop(0.04, 0.014)), V('spin', MOVES.spin()), V('twoHops', MOVES.twoHops())]),
  // Five in a row: a full spin on the spot as the spiral tightens.
  five: cut('Five in a row!', 'five', [[0, 'recovered'], [0.44, 'combo']], { kind: 'rise', level: 2 },
    [V('spin', MOVES.spin()), V('twoHops', MOVES.twoHops(0.04)), V('wiggle', MOVES.wiggle())]),
  // Ten in a row: his biggest leap toward us, nearest of all, as the ring blurs and widens.
  ten: cut('Ten in a row!', 'ten', [[0, 'combo'], [0.44, 'proud']], { kind: 'rise', level: 3 },
    [V('leap', MOVES.hop(0.07, 0.02)), V('spin', MOVES.spin(0.06)), V('twoHops', MOVES.twoHops(0.05))], { size: 1.2 }),
  // Class done: a slow, happy bow as the halo settles on his crown.
  done: cut('Class done!', 'done', [[0, 'recovered'], [0.44, 'proud']], { kind: 'rise', level: 1 },
    [V('bow', MOVES.bow()), V('nod', MOVES.nod()), V('wiggle', MOVES.wiggle())]),
  // Back on track: he stands up tall as they burst, and lands.
  track: cut('Back on track!', 'track', [[0, 'recovered'], [0.44, 'proud']], { kind: 'rise', level: 1 },
    [V('stretch', MOVES.stretch()), V('hop', MOVES.hop(0.04, 0.014)), V('spin', MOVES.spin())]),
  // Past the pass mark: a crouch, a jump up through the row of spheres, a proud landing.
  pass: cut('Past the pass mark!', 'pass', [[0, 'recovered'], [0.44, 'proud']], { kind: 'rise', level: 2, from: 'mark' },
    [V('jump', MOVES.jumpThrough()), V('jumpSpin', MOVES.jumpSpin()), V('jumpHappy', MOVES.jumpThrough(), [[0, 'recovered'], [0.44, 'combo']])]),
  // Try another way: gentle, never a celebration or a scold (no surprise). A curious "oh!", then he leans
  // toward the line his spheres are drawing; the drawing ("Show me") takes over when it ends.
  another: cut("Let's see it another way.", 'another', [[0, 'wrong'], [0.44, 'explain']], { kind: 'ripple', energy: 0.5 },
    [V('lean', MOVES.lean(1)), V('nod', MOVES.nod(0.5)), V('leanSoft', MOVES.lean(0.6))], { calm: true }),
});

// Where he is at u (0..1) of a cutout. base: his place without the pose's bounce.
export function cutoutAt(cut, u, spot, middle, unit, version = null) {
  u = clamp(u, 0, 1);
  const go = glide(seg(u, 0.03, BEATS.arrive)) * (1 - glide(seg(u, BEATS.perform, 1)));
  const big = (middle.scale ?? spot.scale * cut.grow) * (cut.size || 1);   // the middle may say how big (the lab, the app: a size on screen)
  const base = { x: lerp(spot.x, middle.x, go), y: lerp(spot.y, middle.y, go), scale: lerp(spot.scale, big, go) };
  const inPerform = u > BEATS.arrive && u < BEATS.perform;
  const p = inPerform ? (version ? version.pose : cut.pose)(seg(u, BEATS.arrive, BEATS.perform)) : { dy: 0, squash: 0, lean: 0, turn: 0 };
  const place = u === 0 || u === 1 ? { ...spot } : { x: base.x, y: base.y + (p.dy || 0) * unit * (base.scale / spot.scale), scale: base.scale };
  const pose = { lean: p.lean || 0, turn: p.turn || 0, squash: p.squash || 0 };
  // the line comes with the spheres' click and goes as he heads back
  const line = smooth(seg(u, 0.38, 0.46)) * (1 - smooth(seg(u, BEATS.perform, BEATS.perform + 0.08)));
  const dim = smooth(seg(u, 0, BEATS.gather)) * (1 - smooth(seg(u, BEATS.perform, 1)));
  return { place, base, pose, line, dim };
}

// The wave for a cutout, rippling out from him: a round, uneven front (the swell's ring, js/wavegl.js)
// that grows past the screen's far corners; strong early, gone by the end.
export const RIPPLE_N = 24;
export function rippleAt(u, focus, w, h, t) {
  u = clamp(u, 0, 1);
  const far = Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => Math.hypot(x - focus.x, y - focus.y)));
  const mean = far * 1.15 * easeOut(u);
  const ring = new Float32Array(RIPPLE_N);
  for (let i = 0; i < RIPPLE_N; i++) { const a = (TAU * i) / RIPPLE_N; ring[i] = mean * (1 + 0.05 * Math.sin(3 * a + t * 2) + 0.04 * Math.sin(5 * a - t * 3)); }
  const energy = u <= 0 || u >= 1 ? 0 : smooth(u / 0.15) * (1 - smooth((u - 0.55) / 0.45));
  return { ox: focus.x, oy: focus.y, ring, tilt: 0, squash: 1, spine: 0, spineY: 0, radius: 40, time: t, energy, swell: 10 * energy, width: w, height: h, gravity: 0, glow: 0.6 * energy, clearRadius: 0, rim: 0 };
}

// The wave for a cutout at this moment: [state, style] for gl.render. A ripple from him (its energy scaled),
// or the right-answer wave rising from the bottom edge (or from the pass mark's row, below him).
const RIPPLE_STYLE = waveStyle(3);
export function waveFor(w, ms, u, mid, view, time) {
  if (w.kind === 'rise') {
    // the mark's row ends 1.7 head radii below him (js/field.js passAt); his head is 0.11 × side × scale
    const R = 0.11 * Math.min(view.w, view.h) * (mid.scale ?? 1);
    const st = waveStyle(w.level), y = w.from === 'mark' ? Math.min(view.h - 36, mid.y + 1.7 * R) : view.h - 36;
    return [waveAt(Math.min(1, ms / (waveDuration(st) * 1000)), { x: 16, y, w: view.w - 32, h: 36 }, view.w, view.h, st, mid), st];
  }
  const S = rippleAt((u - BEATS.gather) / (0.75 - BEATS.gather), mid, view.w, view.h, time), e = w.energy ?? 1;
  S.energy *= e; S.swell *= e; S.glow *= e;
  return [S, RIPPLE_STYLE];
}

// ---------- the conductor: plays one on Orbit ----------
// orbit: { setPlace, pose, setFace, mood, act }. wave: { start(focus), render(S), stop() } or null (it
// takes its own picture and draws once it's ready). lineEl: the cutout's line (data-on, opacity).
const REDUCED_MS = 2500, SKIP_MS = 450, POSE_KEYS = ['lean', 'turn', 'squash'];
export function createCutouts({ orbit, spotOf, middleOf, lineEl = null, wave = null, buzz = () => {}, onDim = null,
  reduce = false, slow = () => 1, random = Math.random, raf = cb => requestAnimationFrame(cb), caf = id => cancelAnimationFrame(id),
  view = () => ({ w: innerWidth, h: innerHeight }),
  unit = () => Math.min(globalThis.innerWidth || 390, globalThis.innerHeight || 844) }) {
  let run = null, lastPlace = null;
  const put = p => { lastPlace = { ...p }; orbit.setPlace(p); };
  const wear = p => { if (orbit.pose) for (const k of POSE_KEYS) orbit.pose[k] = p[k] || 0; };
  const line = (text, a) => {
    if (!lineEl) return;
    if (text != null && lineEl.textContent !== text) lineEl.textContent = text;
    lineEl.style.opacity = String(a);
    lineEl.dataset.on = a > 0.01 ? 'true' : 'false';
  };
  const dim = d => { if (onDim) onDim(d); };

  // his spheres' act ends with the cutout, or as soon as it's skipped (they ease out)
  const endAct = r => { if (r.acted && !r.actEnded) { r.actEnded = true; if (orbit.endAct) orbit.endAct(); } };
  function end(ok) {
    const r = run; if (!r) return;
    run = null; caf(r.raf); endAct(r);
    if (!reduce) { put(spotOf()); wear({}); }
    if (orbit.setFace) orbit.setFace(r.mood);
    line(null, 0); dim(0);
    if (wave && r.waved) wave.stop();
    r.resolve(ok);
  }

  function frame(time) {
    const r = run; if (!r) return;
    // time in unslowed ms, added up frame by frame, so changing the speed (Slow ×4) mid-play never jumps
    const k = slow();
    if (r.t0 === null) { r.t0 = time; r.prev = time; }
    r.el += (time - r.prev) / k; r.prev = time;
    const el = r.el;
    if (reduce) {
      if (el === 0) { if (orbit.setFace) orbit.setFace(r.faces[r.faces.length - 1][1]); line(r.cut.line, 1); }   // its own last face (Try another way: kind, never proud)
      if (r.skipped || el >= REDUCED_MS) return end(true);
      r.raf = raf(frame); return;
    }
    const spot = spotOf();
    if (r.skip) {
      if (r.skip.t0 === null) { r.skip.t0 = el; endAct(r); if (wave && r.waved) { wave.stop(); r.waved = false; } }
      const s = glide((el - r.skip.t0) / SKIP_MS), from = r.skip.from;
      put({ x: lerp(from.x, spot.x, s), y: lerp(from.y, spot.y, s), scale: lerp(from.scale, spot.scale, s) });
      wear(Object.fromEntries(POSE_KEYS.map(q => [q, r.skip.pose[q] * (1 - s)])));
      line(null, Math.min(r.skip.line, 1 - s)); dim(r.skip.dim * (1 - s));
      if (s >= 1) return end(true);
      r.raf = raf(frame); return;
    }
    const u = Math.min(1, el / r.cut.ms), mid = middleOf();
    if (u >= 1) return end(true);
    const f = cutoutAt(r.cut, u, spot, mid, unit(), r.version);
    let p = f.place;
    if (r.from) { const w = smooth(u / 0.15); p = { x: lerp(r.from.x, p.x, w), y: lerp(r.from.y, p.y, w), scale: lerp(r.from.scale, p.scale, w) }; }
    put(p); wear(f.pose);
    while (r.face < r.faces.length && u >= r.faces[r.face][0]) { if (orbit.setFace) orbit.setFace(r.faces[r.face][1]); r.face++; }
    if (u >= BEATS.gather && !r.acted) { r.acted = true; if (orbit.act) { if (r.version.flourish) orbit.act(r.cut.act, { flourish: true }); else orbit.act(r.cut.act); } buzz(); }
    if (wave) {
      if (!r.waved) { r.waved = true; wave.start(mid); }
      if (u >= BEATS.gather) wave.render(...waveFor(r.cut.wave, el - BEATS.gather * r.cut.ms, u, mid, view(), time / 1000));
    }
    const d = r.from ? Math.max(f.dim, r.fromDim * (1 - smooth(u / 0.15))) : f.dim;
    line(r.cut.line, f.line); dim(d);
    r.last = { line: f.line, dim: d, pose: { ...f.pose } };
    r.raf = raf(frame);
  }

  // a bank per moment: the same version never twice running; the surprise now and then (never on another way)
  const banks = Object.fromEntries(Object.entries(CUTOUTS).map(([n, c]) => [n, createBank(c.versions.map(v => v.id), { random, rare: c.surprise ? ['surprise'] : [], rareChance: 0.125 })]));
  let lastVersion = null;
  function play(name, { version: ask = null } = {}) {
    const cut = CUTOUTS[name]; if (!cut) return Promise.resolve(false);
    const id = ask || banks[name].pick();
    if (ask) banks[name].note(ask);
    const version = id === 'surprise' && cut.surprise ? cut.surprise : cut.versions.find(v => v.id === id) || cut.versions[0];
    lastVersion = version.id;
    const before = run;
    // taking over: the wave stays up (the new one takes a new picture over it) and the dim carries on
    if (before) { caf(before.raf); before.resolve(false); }
    return new Promise(resolve => {
      run = { name, cut, version, faces: version.faces || cut.faces, resolve, t0: null, prev: 0, el: 0, raf: 0, actEnded: false, face: 0, acted: false, waved: false, skip: null, skipped: false,
        from: before && lastPlace ? lastPlace : null, fromDim: before ? before.last.dim : 0, mood: before ? before.mood : orbit.mood, last: { line: 0, dim: 0, pose: {} } };
      run.raf = raf(frame);
    });
  }

  function skip() {
    const r = run; if (!r || r.skip) return;
    if (reduce) { r.skipped = true; return; }
    const pose = { lean: 0, turn: 0, squash: 0, ...r.last.pose };
    pose.turn = Math.atan2(Math.sin(pose.turn), Math.cos(pose.turn));   // after a spin: back the short way
    r.skip = { t0: null, from: lastPlace || spotOf(), pose, line: r.last.line, dim: r.last.dim };
  }

  // ends it now, with no glide back (she left the screen): he is on his spot, and the play resolves false
  function stop() { if (run) end(false); }

  return { play, skip, stop, get playing() { return run ? run.name : null; }, get lastVersion() { return lastVersion; } };
}
