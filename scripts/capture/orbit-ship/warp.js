// The ship's way out. Inside the phone she is the class's own drawing, at its size. From EDGE on she comes towards us: the
// horizon stays, and she grows in a straight line away from it, so her long edges stay straight, as in a real perspective.
export const A = -0.15, H0 = [34, 338], HOR = 303, EDGE = 60, SOFT = 60, ELL = 287, POW = 2;
// d: how far left of EDGE on the sheet → how much bigger, and which part of the track that is (d steps of a half)
const size = d => 1 + (d < SOFT ? d * d / (2 * SOFT) : d - SOFT / 2) / ELL, Qd = [0]; for (let i = 1; i <= 4000; i++) Qd.push(Qd[i - 1] + 0.5 / Math.pow(size(i / 2 - 0.25), POW));
const cs = Math.cos(A), sn = Math.sin(A), E0 = [H0[0] + EDGE * cs, H0[1] + EDGE * sn];
const KEEL = 329;                                         // she is afloat, and lies level
/** A place on the sheet (x) → its place on the track, its size, and where her keel's line is. */
export const seen = x => {
  const d = E0[0] - x; if (d <= 0) return { w: EDGE - d / cs, s: 1, y: KEEL, tilt: 0 };
  const i = Math.min(3998, d * 2), j = Math.floor(i), s = size(d);
  return { w: EDGE - (Qd[j] + (Qd[j + 1] - Qd[j]) * (i - j)) / cs, s, y: HOR + (KEEL - HOR) * s, tilt: 0 };
};
const put = (hx, far) => { const w = hx + 118 - far; if (w >= EDGE) return H0[0] + w * cs; let a = -1400, b = E0[0]; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (seen(m).w < w) a = m; else b = m; } return a; };
/** One glide, out and back in, LOOP seconds long, that never stops short and never starts again. NEAR: all of her is in the
 *  phone. FAR: she is out. OUT: when she is furthest. The ease is shared between how far she goes and how far her bow goes on
 *  the page, or she would seem to leap forward as she grows. */
export const LOOP = 14, NEAR = 126, FAR = globalThis.__far || 350, OUT = 601 / 60 + .004;
const Q = Array.from({ length: 601 }, (_, i) => NEAR + (FAR - NEAR) * i / 600), b0 = put(34, NEAR), b1 = put(34, FAR), G = Q.map((q, i) => .4 * i / 600 + .6 * (put(34, q) - b0) / (b1 - b0));
export const slid = t => { const u = .5 + .5 * Math.cos((t - OUT) * 2 * Math.PI / LOOP); let a = 0, b = 600; while (b - a > 1) { const m = (a + b) >> 1; if (G[m] <= u) a = m; else b = m; } return Q[a] + (Q[b] - Q[a]) * Math.max(0, Math.min(1, (u - G[a]) / (G[b] - G[a]))); };
export const setTime = () => {};
/** Where a part of the hull (hx) is at t. */
export const where = (hx, t) => put(hx, slid(t));
