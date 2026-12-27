/* The words beside the Solution's phone, as a wheel that faces us (Liam, 27 Dec 2026: "show the next solution faded below the
   presented one ... as if its a wheel facing us and we're closest to the shown solution"). The page's scroll rolls it: it
   rests at each solution, creeping just enough to say that the page is moving, and rolls to the next; the phone's screen rolls
   with it. Pure: no DOM. journey.tsx runs it. */
const smooth = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** How far it creeps at rest, to each side; and how much of a solution's scroll it rests for. */
const CREEP = 0.06, REST = 0.42;
/** What faces us when the page is `p` solutions in (0 to n): 0 the first, 1 the second, 0.5 midway. It is
 *  fastest there, so that the page is hardly ever left between two. */
export function wheelAt(p: number, n: number): number {
  const q = clamp(p, 0, n), i = Math.min(n - 1, Math.floor(q)), u = 2 * (q - i) - 1, a = Math.abs(u);
  return clamp(i + Math.sign(u) * (CREEP * a + (0.5 - CREEP) * Math.max(0, (a - REST) / (1 - REST)) ** 2), 0, n - 1);
}

/** Which screen is in the phone when `w` faces us: 1 the second, 1.5 half of it and half of the third. It moves with the words
 *  but doesn't creep: at rest a screen fills the phone to the pixel. */
export function screenAt(w: number): number {
  const i = Math.round(w), d = w - i, a = Math.max(0, Math.abs(d) - CREEP * 1.15) / (0.5 - CREEP * 1.15);
  return a ? i + Math.sign(d) * 0.5 * a : i;
}

/** Where the middle of each block sits down the wheel's rim, from its height and the gap between two. */
export function rim(heights: readonly number[], gap: number): number[] {
  let y = 0;
  return heights.map((h, i) => (i ? (y += heights[i - 1] / 2 + gap + h / 2) : 0));
}

/** Faded: the next one below enough to be read, the one before a little less. */
export const NEXT = 0.34, PAST = 0.16;
/** Block `k` when `w` faces us: how far down (px), how far back (px), its tilt (degrees) and how strong it is. */
export function onRim(k: number, w: number, at: readonly number[], radius: number): { y: number; z: number; tilt: number; opacity: number } {
  const i = Math.min(at.length - 1, Math.floor(w)), j = Math.min(at.length - 1, i + 1);
  const a = clamp((at[k] - (at[i] + (at[j] - at[i]) * (w - i))) / radius, -1.35, 1.35), d = k - w, far = Math.abs(d);
  const low = d > 0 ? NEXT : PAST;
  return {
    y: radius * Math.sin(a), z: radius * (Math.cos(a) - 1), tilt: (-a * 180) / Math.PI,
    opacity: far <= 1 ? 1 - (1 - low) * smooth(far / 0.7) : low * (1 - smooth((far - 1) / 0.6)),
  };
}
