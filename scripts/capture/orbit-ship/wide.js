// The rest of the drawing: the shipyard, the sky and the sea on both sides of the phone, in the app's own pencil.
import { scene } from "/_wide/js/films/engine.js";
import { stage, sky, sea, across2 } from "/_wide/js/films/parts.js";
import { path, from, down, solid, hot, holes, pen, box, ball, X, there, num, person, poly, noise, clamp, smooth, lerp, span, io, rng, ground } from "/_wide/js/films/pic-kit.js";
import { picture } from "/_wide/js/films/engine.js";
import { A } from "/_ship/warp.js";
import * as KIT from "/_wide/js/films/pic-kit.js";
import { sail } from "/_ship/ship.js";
const x0 = -1240, x1 = 700, top = -230;
stage.side = 1300;
const line = (y, amp = 1) => { let d = `M ${x0} ${y}`; for (let x = x0; x < x1; x += 120) d += ` C ${x + 40} ${y - amp} ${x + 80} ${y + amp} ${x + 120} ${y}`; return d; };
const seaLine = (y, a, b) => across2(`M ${a} ${y} C ${lerp(a, b, .3)} ${y - 1} ${lerp(a, b, .7)} ${y + 1} ${b} ${y}`);
export const build = () => {
  // the same iron frame, going on to the right, and higher: outside the phone there is room for all of it
  const legs = Array.from({ length: 10 }, (_, i) => 170 + i * 66), X1 = legs.at(-1) + 12;
  const cross = legs.slice(0, -1).flatMap(x => [0, 1, 2].map(i => `M ${x} ${50 + i * 78} L ${x + 66} ${128 + i * 78} M ${x + 66} ${50 + i * 78} L ${x} ${128 + i * 78} M ${x} ${128 + i * 78} L ${x + 66} ${128 + i * 78}`)).join(' ');
  const skyL = Array.from({ length: 0 });
  // sky: long soft strokes, brightest where the yard is, gone towards the far left and the top
  const R = rng(5), S = [];
  for (let y = top; y < 298; y += 3.1) for (let x = x0; x < x1; x += 150) { const a = x + (R() - .5) * 90, l = 60 + 150 * R(), v = clamp(.1 + .8 * smooth(1250, 60, Math.hypot((a + l / 2 - 80) * .8, (y - 230) * 1.7)) + 1.05 * (noise(a / 190, y / 30, 31) - .56)); if (R() < v) S.push(path(null, { passes: 1, over: .3, amp: .5, alpha: +(0.12 + .75 * v).toFixed(2), layer: 'hatch', pts: Array.from({ length: 12 }, (_, i) => [a + l * i / 11, y - .035 * (a + l * i / 11 - 200) * .4 + Math.sin(i * .7 + y) * .5]) })); }
  for (const p of S) { p.k = 'path'; delete p.d; }
  // sea: short strokes that grow and open up as the water comes nearer
  const W = []; for (let y = 303, n = 0; y < 760; y += 2.6 + (y - 300) * .045, n++) { const near = (y - 300) / 300, len = 26 + 150 * near; for (let x = x0 + R() * len; x < x1; x += len * (1.15 + 1.3 * R())) { const v = clamp(.62 - .75 * near + .5 * (noise(x / 160, y / 26, 9) - .4)) ; if (R() < v + .12) W.push({ k: 'path', layer: 'hatch', passes: 1, over: .3, amp: .4, alpha: +clamp(.2 + .8 * v, .12, .9).toFixed(2), pts: Array.from({ length: 10 }, (_, i) => { const u = i / 9; return [x + len * u, y + Math.sin(u * Math.PI * 2 + x) * (1 + 5 * near)]; }) }); } }
  const hills = 'M -1240 300 C -1120 286 -1020 292 -900 280 C -780 268 -700 284 -580 278 C -470 272 -380 288 -260 286 C -180 285 -100 294 0 299';
  return [
    from(S, 80, 230, .3, 3.0, 14),
    { L: [solid(hills + ' L 0 303 L -1240 303 Z', .34, { seed: 21, ang: .5, gap: 2.6 })], t: [.9, 2.6] },
    { L: [pen(cross, { alpha: .55 }), ...legs.map(x => solid(box(x - 4, 40, x + 4, 300), .7, { seed: x, gap: 1.3, min: 1.2 })), solid(box(158, 30, X1, 42), .95, { seed: 4, ang: .02, gap: 1.3 }), pen(Array.from({ length: Math.floor((X1 - 158) / 24) }, (_, i) => `M ${158 + i * 24} 30 L ${170 + i * 24} 16 L ${182 + i * 24} 30`).join(' ') + ` M 158 16 L ${X1} 16`, { passes: 2 })], t: [.4, 2.2] },
    { name: 'ship', L: [holes(box(0, 0, 1, 1))], alpha: t => smooth(1, 1.8, t), warp: sail(KIT, picture, 2.6) },
    down(W, 300, .6, 3.2, { erase: `M ${x0 - 60} 304 L ${x1 + 60} 304 L ${x1 + 60} 900 L ${x0 - 60} 900 Z` }),
    { L: [solid('M 262 306 L 900 206 L 900 384 L 206 384 Z', .5, { seed: 9, ang: A, gap: 1.9 })], t: [.8, 2] },
    { L: solid(box(12, 382, 900, 420), .34, { seed: 10, ang: .02, gap: 2.1 }), t: [.8, 2] },
    ...[[436, 413, 86, 'up'], [498, 409, 82, 'man'], [560, 414, 88, 'up'], [622, 410, 84, 'man']].map(([x, y, h, k], i) => ({ L: person(k, x, y, h, { lit: 'left' }), alpha: there(1.5 + i * .1) })),
  ];
};
export const make = dpr => scene({ actors: build(), seconds: 30 }, dpr);
