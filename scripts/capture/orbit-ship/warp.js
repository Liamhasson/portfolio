// The ship's way out. Inside the phone she is the class's own drawing, at its size. From EDGE on she comes towards us: the
// horizon stays, and she grows in a straight line away from it, so her long edges stay straight, as in a real perspective.
export const A = -0.15, H0 = [34, 338], HOR = 303, EDGE = 60, SOFT = 60, ELL = 287, POW = 2;
const T0 = 1.9, T1 = 9.4, FAR = globalThis.__far || 350, N = 600, C = [0];
for (let i = 1; i <= N; i++) { const u = (i - 0.5) / N; C.push(C[i - 1] + Math.pow(u, 1.3) * Math.pow(1 - u, 1.7)); }
/** How far she has slid. A heavy thing: slow to start, fastest on the slip, and the water takes the speed away. */
export const slid = t => { const u = Math.max(0, Math.min(1, (t - T0) / (T1 - T0))) * N, i = Math.min(N - 1, Math.floor(u)); return FAR * (C[i] + (C[i + 1] - C[i]) * (u - i)) / C[N]; };
// d: how far left of EDGE on the sheet → how much bigger, and which part of the track that is (d steps of a half)
const size = d => 1 + (d < SOFT ? d * d / (2 * SOFT) : d - SOFT / 2) / ELL, Qd = [0]; for (let i = 1; i <= 4000; i++) Qd.push(Qd[i - 1] + 0.5 / Math.pow(size(i / 2 - 0.25), POW));
const cs = Math.cos(A), sn = Math.sin(A), E0 = [H0[0] + EDGE * cs, H0[1] + EDGE * sn];
const AFLOAT = 329; let F = 0;                             // on the slip she leans; once she is afloat she lies level
export const setTime = t => { const u = Math.max(0, Math.min(1, (slid(t) - 70) / 170)); F = u * u * (3 - 2 * u); };
/** A place on the sheet (x) → its place on the track, its size, and where her keel's line is. */
export const seen = x => {
  const tn = sn / cs * (1 - F), base = X => (H0[1] + (X - H0[0]) * sn / cs) * (1 - F) + AFLOAT * F, d = E0[0] - x;
  if (d <= 0) return { w: EDGE - d / cs, s: 1, y: base(x), tilt: tn };
  const i = Math.min(3998, d * 2), j = Math.floor(i), s = size(d), k = Math.min(1, d / 90);
  return { w: EDGE - (Qd[j] + (Qd[j + 1] - Qd[j]) * (i - j)) / cs, s, y: HOR + (base(E0[0]) - HOR - tn * 30 * (1 - Math.pow(1 - k, 3))) * s, tilt: tn * (1 - k) * (1 - k) };
};
/** Where a part of the hull (hx) is at t. */
export const where = (hx, t) => { const w = hx + 118 - slid(t); if (w >= EDGE) return H0[0] + w * cs; let a = -1400, b = E0[0]; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (seen(m).w < w) a = m; else b = m; } return a; };
