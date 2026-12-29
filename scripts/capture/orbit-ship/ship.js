// The finished Titanic, in the class's pencil: one drawing, used inside the phone and outside it. Her long sides are drawn
// flat and laid along the track; what is round or stands up (funnels, masts, portholes, boats) keeps its own shape and only grows.
import { A, H0, seen, where, slid, setTime, LOOP } from "/_ship/warp.js";
const HULL = 'M 34 -111 C 35 -92 39 -68 44 -54 C 47.5 -44 49.5 -20 50 6 L 300 6 C 308 -30 318 -80 328 -124 C 300 -115 272 -110 244 -108 L 70 -104 C 56 -103.5 44 -106 34 -111 Z';
const DECKS = [['M 82 -102 L 82 -117 L 250 -119 L 250 -105 Z', .8, 61], ['M 94 -115 L 94 -128.5 L 238 -130.5 L 238 -117 Z', .95, 62], ['M 222 -128 L 222 -139 L 236 -139.4 L 236 -128 Z', .85, 63], ['M 55 -103 L 55 -112 L 70 -112 L 70 -102 Z', .8, 64]];
const TUN = [116, 147, 178, 209], MAST = [[73, -103, -178], [282, -110, -192]], INK = '#dfe2ee', DARK = '#1c0a03';
const line = d => d, rows = (a, b, g) => Array.from({ length: Math.floor((b - a) / g) + 1 }, (_, i) => a + i * g);
const PORT = [...rows(56, 296, 6).map(h => [h, -70]), ...rows(56, 200, 6).map(h => [h, -56])].filter(([h]) => h < 205 || h > 300), WIN = [...rows(87, 246, 5.4).map(h => [h, -111.2]), ...rows(99, 219, 5.4).map(h => [h, -122.6]), ...rows(58, 68, 5).map(h => [h, -107])], BOAT = rows(101, 215, 9.4).filter(h => TUN.every(f => Math.abs(h - f) > 0));
export function parts(K, D = d => d) {
  const { solid, hot, holes, pen, box, num, ball } = K;
  const tun = (x = 0) => [hot(D(`M ${x - 7.4} -118 L ${x - 14} -186 L ${x + 1.4} -186 L ${x + 8} -118 Z`), { seed: 12, ang: 1.45, gap: 1.2, cleared: 1.6 }), holes(D(`M ${x - 12.5} -171 L ${x - 14} -186 L ${x + 1.4} -186 L ${x + 2.9} -171 Z`)), pen(D(`M ${x - 12.5} -171 L ${x - 14} -186 C ${x - 10} -188 ${x - 3} -188 ${x + 1.4} -186 L ${x + 2.9} -171`), { passes: 2 })];
  return { tun, decks: DECKS.map(([d, k, seed]) => solid(D(d), k, { seed, ang: .03, gap: 1.15, cleared: 1.8 })), hull: [hot(D(HULL), { seed: 7, ang: -.015, gap: 1.15, cleared: 2.4 }),
    holes(D('M 36 -95 L 70 -92.6 L 306 -96 L 306 -94.4 L 70 -91.2 L 36.2 -93.6 Z'), D('M 48.4 -38 L 302 -38 L 302 -36.4 L 48.6 -36.4 Z'), D('M 38 -82.4 L 208 -82.4 L 208 -81.8 L 38.1 -81.8 Z'), D('M 46 -47.6 L 204 -47.8 L 204 -47.2 L 46.2 -47 Z')), holes(...num('TITANIC', 252, -56, 1)[0].solid.map(d => D(d)))] };
}
let OUTL = null; const outline = () => { if (OUTL) return OUTL; const e = document.createElementNS("http://www.w3.org/2000/svg", "path"); e.setAttribute("d", HULL); const n = e.getTotalLength(), P = []; for (let l = 0; l < n; l += 1.2) { const q = e.getPointAtLength(l); P.push([q.x, q.y]); } return OUTL = P; };
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
/** Smoke from the three funnels that made it: loose pencil loops, each left behind where it came out, widening and thinning. */
const smoke = (g, t, xs, m) => { const step = LOOP / 34; for (const [fi, h] of TUN.slice(1).entries()) for (let n = Math.floor(t / step); ; n--) { const born = n * step + fi * .14, age = t - born; if (age > 4.6) break; if (age < 0) continue;
  const p = seen(where(h - 6, born + .25 * age)); p.x = where(h - 6, born + .25 * age); const r = (3.4 + age * 5.2) * p.s, sd = (n % 34) * 7 + fi * 131, x = p.x + (age * 11 + age * age * 2.6) * p.s + (hash(sd) - .5) * 6 * p.s, y = p.y - (187 + age * 9 - age * age * .7 + (hash(sd + 1) - .5) * 5) * p.s, al = .5 * Math.min(1, age * 3) * Math.pow(1 - age / 4.6, 1.3) * (x > -8 ? Math.max(0, Math.min(1, (y - 14) / 50)) : 1); if (al < .015) continue;
  g.beginPath(); const turns = 1.7 + hash(sd + 2), a0 = hash(sd + 3) * 6.28; for (let i = 0; i <= 46; i++) { const u = i / 46, a = a0 + u * turns * 6.28, q = r * (.55 + .45 * u) * (1 + .16 * Math.sin(3 * a + sd)); const X = x + Math.cos(a) * q * 1.35, Y = y + Math.sin(a) * q * .72; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.strokeStyle = INK; g.globalAlpha = al; g.lineWidth = .75 + .12 * p.s; g.stroke(); g.globalAlpha = 1; } };
const rect = (h, y, w, t, D) => D(`M ${h - w} ${y - t} L ${h + w} ${y - t} L ${h + w} ${y + t} L ${h - w} ${y + t} Z`);
/** All of her as she lies at rest, for the moment Orbit draws her. */
export const resting = K => { const D = d => K.X(d, { x: H0[0], y: H0[1], rot: A }), P = parts(K, D); return [K.pen(MAST.map(([h, a, b]) => D(`M ${h} ${a} L ${h - 5} ${b}`)).join(' '), { passes: 2 }), ...TUN.flatMap(x => P.tun(x)), ...P.decks, K.holes(...WIN.map(([h, y]) => rect(h, y, 1.1, 2.1, D))), ...P.hull, K.holes(...PORT.map(([h, y]) => D(K.ball(h, y, 1.5))))]; };
let kit = null; const cache = {};
/** K: the pencil kit. M: how large she is drawn (inside the phone 1; outside, where she comes close, more). */
export const sail = (K, picture, M) => (g, _c, t) => {
  setTime(t);
  const C = cache[M] ??= (() => { const D = d => K.X(d, { x: 0, y: 0, s: M }), P = parts(K, D), r = M > 1 ? 4.5 : 6, flat = L => { const c = picture(L, r), f = document.createElement("canvas"); f.width = 350 * r * M; f.height = 160 * r * M; f.getContext("2d").drawImage(c, (6 * M + c.x) * r, (146 * M + c.y) * r); return Object.assign(f, { u: r * M }); }; const f = picture(P.tun(0), r); return { decks: flat(P.decks), hull: flat(P.hull), tun: f, r }; })();
  const m = g.getTransform().a, k = 118 - slid(t), X = h => where(h, t), xs = h => { const x = X(h), p = seen(x); return { x, y: p.y, s: p.s, a: p.tilt }; };
  const put = (h, fn) => { const p = xs(h); if (p.x > 640) return; g.save(); g.translate(p.x, p.y); g.rotate(Math.atan(p.a)); g.scale(p.s, p.s); fn(p); g.restore(); };
  const lay = f => { const x1 = Math.min(560, X(334)), x0 = Math.max(-1300, X(-5)), step = 1 / m; for (let x = Math.floor(x0 / step) * step; x < x1; x += step) { const p = seen(x), h = p.w - k + 6; if (h < 0 || h > 344) continue; const q = seen(x + step), dw = Math.max(.02, q.w - p.w); g.drawImage(f, h * f.u, 0, Math.max(1, dw * f.u), f.height, x, p.y - 146 * p.s, step * 1.6, 160 * p.s); } };
  const tip = ([h, , b]) => { const p = xs(h), a = Math.atan(p.a), X = -4.6 * p.s, Y = (b + 1) * p.s; return [p.x + X * Math.cos(a) - Y * Math.sin(a), p.y + X * Math.sin(a) + Y * Math.cos(a)]; }, on = (h, y) => { const p = xs(h); return [p.x, p.y + y * p.s]; }, [aft, fore] = MAST.map(tip);
  smoke(g, t, xs, m);
  for (const [a, b, o, sag] of [[aft, fore, .5, .05], [aft, on(37, -110), .5, .03], [fore, on(326, -122), .5, .03], [aft, on(98, -129), .32, 0], [fore, on(238, -139), .32, 0]]) { if (Math.min(a[0], b[0]) > 640) continue; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * Math.abs(a[0] - b[0]), ...b); g.strokeStyle = INK; g.globalAlpha = o; g.lineWidth = .8; g.stroke(); g.globalAlpha = 1; }
  for (const [h, a, b] of MAST) put(h, () => { for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(-.9 + i * .9, a); g.lineTo(-5 + i * .5, b); g.lineWidth = .85 - i * .3; g.strokeStyle = INK; g.globalAlpha = .8; g.stroke(); g.globalAlpha = 1; } });
  for (const h of [...TUN].reverse()) put(h, () => g.drawImage(C.tun, C.tun.x / M, C.tun.y / M, C.tun.w / M, C.tun.h / M));
  for (const h of BOAT) put(h, () => { g.fillStyle = '#c9c4c6'; g.strokeStyle = DARK; g.lineWidth = .7; g.beginPath(); g.moveTo(-3.6, -132.6); g.quadraticCurveTo(0, -131.9, 3.6, -132.6); g.quadraticCurveTo(2.8, -128.8, 0, -128.8); g.quadraticCurveTo(-2.8, -128.8, -3.6, -132.6); g.closePath(); g.stroke(); g.fill(); });
  lay(C.decks); g.fillStyle = DARK;
  for (const [h, y] of WIN) put(h, () => g.fillRect(-1.1, y - 2.1, 2.2, 4.2));
  const edge = new Path2D(), Q = outline(); Q.forEach(([h, y], i) => { const p = xs(h); i ? edge.lineTo(p.x, p.y + y * p.s) : edge.moveTo(p.x, p.y + y * p.s); }); edge.closePath();
  g.save(); g.clip(edge); lay(C.hull); g.restore();
  g.lineJoin = 'round'; g.strokeStyle = '#ff8a4c'; for (const [o, w] of [[0, 1.3], [.7, .8]]) { g.save(); g.translate(o, o * .6); g.lineWidth = w; g.stroke(edge); g.restore(); }
  g.fillStyle = DARK;
  for (const [h, y] of PORT) put(h, () => { g.beginPath(); g.ellipse(0, y, 1.5, 1.6, 0, 0, 7); g.fill(); });
  for (const [a, b, l] of [[-91, -82.2, 30], [-81.6, -47.6, 30], [-47, -38, 30]]) for (const h of rows(a === -81.6 ? 59 : 52, a === -81.6 ? 200 : 296, 14)) put(h, () => g.fillRect(-.28, a, .56, b - a));
};
