// Orbit's reaction bank (Orbit's world, step 3, 27 Nov 2026): the in-between moments, each with a few
// variations, never the same one twice running (js/bank.js), so he never feels canned (Liam: "a bank of
// movements and reactions that would not make it too expected"). The strength fits the moment: a first
// right answer is a small thing, three in a row brings him nearest (cutout moments, step 4, are bigger
// again). A wrong answer gets a thoughtful reaction, never a pleased or proud one: he grades the
// question, never her. A move changes his place and pose only (docs/ORBIT.md rule 3).
//
//   const reactor = createReactor({ orbit, spotOf, reduce });
//   reactor.play('right')   → the variation playing ({ id }); a new moment takes over from where he is
import { createBank } from './bank.js';

export const MOMENTS = ['right', 'wrong', 'two', 'three', 'start', 'done', 'back', 'idle'];
const REST = Object.freeze({ lean: 0, turn: 0, squash: 0, look: null, face: null, earSwing: 0, earRelax: 0 });
const TAU = 2 * Math.PI;
const clamp01 = x => Math.max(0, Math.min(1, x));
const bump = k => Math.sin(Math.PI * k);                      // 0 → 1 → 0
const seg = (k, a, z) => clamp01((k - a) / (z - a));          // 0..1 across [a, z]
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// her: below him (she's in front, the screen is between); the question: above him
const HER = { dx: 0, dy: 0.5 }, QUESTION = { dx: -0.15, dy: -0.3 };

// Each variation: at(k) gives offsets from his spot (dx, dy × the screen's short side; s × his size) and
// his pose; everything is 0 (s 1) at both ends.
const R = (id, ms, at, extra = {}) => Object.freeze({ id, ms, at, ...extra });
export const REACTIONS = Object.freeze({
  right: [
    R('nod', 620, k => ({ dy: 0.014 * Math.sin(TAU * k) * bump(k), s: 1 + 0.03 * bump(k), squash: 0.08 * Math.max(0, Math.sin(TAU * k)) * (1 - k), look: k < 0.85 ? HER : null })),
    R('hop', 640, k => ({ dy: -0.035 * Math.sin(Math.PI * seg(k, 0, 0.7)), s: 1 + 0.04 * bump(k), squash: 0.1 * Math.sin(Math.PI * seg(k, 0.7, 1)) })),
    R('ears', 700, k => ({ earSwing: 0.35 * Math.sin(TAU * 3 * k) * (1 - k), s: 1 + 0.05 * bump(k), face: k > 0.05 && k < 0.9 ? 'happy' : null })),
    R('beam', 720, k => ({ s: 1 + 0.07 * bump(k), lean: 0.06 * Math.sin(TAU * k), face: k < 0.9 ? 'happy' : null })),
  ],
  two: [
    R('closer', 900, k => ({ s: 1 + 0.15 * bump(k), dy: 0.01 * bump(k), face: k < 0.9 ? 'happy' : null, look: k < 0.8 ? HER : null })),
    R('skip', 900, k => ({ dy: -0.03 * Math.abs(Math.sin(TAU * k)), s: 1 + 0.13 * bump(k), squash: 0.08 * Math.max(0, -Math.cos(TAU * 2 * k)) * bump(k) })),
    R('spin', 900, k => ({ turn: TAU * ease(seg(k, 0.1, 0.8)), s: 1 + 0.12 * bump(k), dy: -0.02 * bump(k) })),
  ],
  three: [
    R('twirl', 1100, k => ({ turn: TAU * ease(seg(k, 0.15, 0.85)), s: 1 + 0.3 * bump(k), face: k < 0.92 ? 'happy' : null })),
    R('leap', 1100, k => ({ dy: -0.08 * Math.sin(Math.PI * seg(k, 0, 0.75)), s: 1 + 0.28 * bump(k), squash: 0.14 * Math.sin(Math.PI * seg(k, 0.75, 1)) })),
    R('wiggle', 1100, k => ({ lean: 0.25 * Math.sin(TAU * 3 * k) * (1 - k), s: 1 + 0.29 * bump(k), earSwing: 0.3 * Math.sin(TAU * 3 * k + 1) * (1 - k), face: k < 0.9 ? 'happy' : null })),
    R('loop', 1150, k => ({ dx: 0.06 * Math.sin(TAU * k), dy: -0.06 * (1 - Math.cos(TAU * k)) / 2, s: 1 + 0.32 * bump(k) })),
  ],
  // thoughtful: he looks at the question, leans in to help, softens; never a big move, never pleased
  wrong: [
    R('ponder', 1000, k => ({ lean: 0.16 * bump(k), look: k > 0.05 && k < 0.85 ? QUESTION : null })),
    R('lean-in', 900, k => ({ s: 1 + 0.05 * bump(k), dy: 0.012 * bump(k), look: k < 0.85 ? HER : null })),
    R('soften', 1000, k => ({ earRelax: 0.8 * bump(k), squash: 0.1 * bump(k), look: k < 0.8 ? { dx: 0.1, dy: 0.2 } : null })),
    R('hmm', 950, k => ({ lean: -0.12 * Math.sin(TAU * k), look: k < 0.85 ? { dx: 0, dy: -0.3 } : null })),
  ],
  start: [
    R('ready', 800, k => ({ squash: 0.14 * Math.sin(Math.PI * seg(k, 0, 0.4)), dy: -0.04 * Math.sin(Math.PI * seg(k, 0.4, 0.9)), s: 1 + 0.06 * bump(k) })),
    R('rub', 850, k => ({ lean: 0.12 * Math.sin(TAU * 2 * k) * (1 - k), earSwing: 0.15 * Math.sin(TAU * 2 * k) * (1 - k), look: k < 0.85 ? HER : null })),
    R('nod-go', 750, k => ({ dy: 0.015 * Math.sin(TAU * 2 * k) * (1 - k), squash: 0.06 * Math.max(0, Math.sin(TAU * 2 * k)) * (1 - k), s: 1 + 0.04 * bump(k) })),
  ],
  // a class finished: proud, with one of his celebrations (js/orbit.js proud styles)
  done: [
    R('halo', 1500, k => ({ dy: -0.03 * bump(k), s: 1 + 0.2 * bump(k) }), { proud: 'halo' }),
    R('burst', 1500, k => ({ turn: TAU * ease(seg(k, 0.1, 0.7)), s: 1 + 0.22 * bump(k) }), { proud: 'burst' }),
    R('stadium', 1500, k => ({ lean: 0.1 * Math.sin(TAU * 2 * k) * (1 - k), s: 1 + 0.18 * bump(k) }), { proud: 'wave' }),
  ],
  back: [
    R('wave', 1100, k => ({ earSwing: 0.5 * Math.sin(TAU * 4 * k) * (1 - k), face: k < 0.9 ? 'happy' : null, s: 1 + 0.04 * bump(k) })),
    R('stretch', 1000, k => ({ squash: 0.12 * Math.sin(Math.PI * seg(k, 0, 0.3)), dy: -0.03 * Math.sin(Math.PI * seg(k, 0.3, 1)), s: 1 + 0.05 * bump(k) })),
    R('look-around', 1200, k => ({ look: k < 0.3 ? { dx: -0.4, dy: 0 } : k < 0.6 ? { dx: 0.4, dy: 0 } : k < 0.9 ? HER : null })),
    R('pop', 800, k => ({ s: 1 + 0.08 * bump(k), turn: 0.4 * Math.sin(TAU * k) * (1 - k) })),
  ],
  idle: [
    R('glance', 1200, k => ({ look: k > 0.2 && k < 0.8 ? { dx: 0.3, dy: -0.1 } : null })),
    R('twitch', 600, k => ({ earSwing: 0.3 * Math.sin(TAU * 4 * k) * (1 - k) })),
    R('sway', 1400, k => ({ lean: 0.08 * Math.sin(TAU * k) })),
    R('tiny-hop', 600, k => ({ dy: -0.015 * bump(k), squash: 0.06 * Math.sin(Math.PI * seg(k, 0.7, 1)) })),
  ],
});

// Variation v at u (0..1) for his spot and the screen's short side: his place and pose.
export function reactionAt(v, u, spot, unit) {
  const k = clamp01(u);
  if (k === 0 || k === 1) return { place: { ...spot }, pose: { ...REST } };
  const o = v.at(k);
  const pose = { ...REST };
  for (const key of ['lean', 'turn', 'squash', 'earSwing', 'earRelax']) if (o[key]) pose[key] = o[key];
  if (o.face) pose.face = { kind: o.face, amount: 1 };            // the shape orbit.js reads
  if (o.look) pose.look = { x: spot.x + o.look.dx * unit, y: spot.y + o.look.dy * unit };
  return { place: { x: spot.x + (o.dx || 0) * unit, y: spot.y + (o.dy || 0) * unit, scale: spot.scale * (o.s || 1) }, pose };
}

// Plays the bank on Orbit. orbit: { setPlace, pose, setMood, setProudStyle, mood }; spotOf(): his spot now.
export function createReactor({ orbit, spotOf, reduce = false, random = Math.random, slow = () => 1,
  raf = cb => requestAnimationFrame(cb), caf = id => cancelAnimationFrame(id),
  unit = () => Math.min(globalThis.innerWidth || 390, globalThis.innerHeight || 844) }) {
  const banks = Object.fromEntries(MOMENTS.map(m => [m, createBank(REACTIONS[m].map(v => v.id), { random })]));
  let run = null, last = null;
  const wear = p => { const pose = orbit.pose; if (!pose) return; for (const k of Object.keys(REST)) pose[k] = p[k]; };
  const put = p => { last = { ...p }; orbit.setPlace(p); };

  function frame(now) {
    const r = run; if (!r) return;
    if (r.t0 === null) r.t0 = now;
    const u = Math.min(1, (now - r.t0) / (r.v.ms * slow())), spot = spotOf();
    if (reduce) { put(spot); wear(REST); }
    else {
      const h = reactionAt(r.v, u, spot, unit());
      // a new moment takes over from where he was: blended in over its first moments
      const w = r.from ? Math.min(1, u / 0.15) : 1, b = w * w * (3 - 2 * w);
      put(r.from ? { x: r.from.x + (h.place.x - r.from.x) * b, y: r.from.y + (h.place.y - r.from.y) * b, scale: r.from.scale + (h.place.scale - r.from.scale) * b } : h.place);
      wear(h.pose);
    }
    // after a celebration only his face goes back, so whatever he's saying stays
    if (u >= 1) { run = null; const back = orbit.setFace || orbit.setMood; if (r.mood !== null && back) back.call(orbit, r.mood); return; }
    r.raf = raf(frame);
  }

  function play(moment) {
    const list = REACTIONS[moment]; if (!list) return null;
    const id = banks[moment].pick(), v = list.find(x => x.id === id);
    const before = run;
    if (before) caf(before.raf);
    // the mood to come back to: the one before any celebration took it over
    const mood = before && before.mood !== null ? before.mood : (v.proud ? orbit.mood : null);
    run = { v, t0: null, raf: 0, from: before && last ? last : null, mood: v.proud ? (mood || 'calm') : (before ? before.mood : null) };
    if (v.proud && orbit.setProudStyle) orbit.setProudStyle(v.proud);
    run.raf = raf(frame);
    return { id };
  }

  return { play, get playing() { return run ? run.v.id : null; } };
}
