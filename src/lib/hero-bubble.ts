/** A notification's outline, its point part of it: one closed line (Liam, 2026-12-30: "one shape, the whole bubble"). `w`, `h`: its
 *  size without the point (px); the point is in the middle of its left side, or under it. The line's own half pixel lies inside. */
export const POINT = { out: 12, half: 14, round: 20 } as const;
export function bubble(w: number, h: number, point: "left" | "below"): string {
  const l = 0.5, t = 0.5, r = w - 0.5, b = h - 0.5, c = Math.min(POINT.round, (h - 1) / 2, (w - 1) / 2), { out } = POINT;
  const half = Math.min(POINT.half, (point === "left" ? h : w) / 2 - c > 0 ? Math.max((point === "left" ? h : w) / 2 - c, 8) : 8);
  const n = (x: number) => +x.toFixed(2), p = (x: number, y: number) => `${n(x)} ${n(y)}`;
  // (out along a soft bend, round its tip, and back: `at` turns the same point to either side)
  const at = point === "left" ? (along: number, away: number) => p(l - away, h / 2 + along) : (along: number, away: number) => p(w / 2 + along, b + away);
  const tip = `L${at(half, 0)}Q${at(half * 0.72, 0)} ${at(half * 0.52, out * 0.3)}L${at(1.9, out - 1.6)}Q${at(0, out + 0.6)} ${at(-1.9, out - 1.6)}L${at(-half * 0.52, out * 0.3)}Q${at(-half * 0.72, 0)} ${at(-half, 0)}`;
  return `M${p(l + c, t)}H${n(r - c)}Q${p(r, t)} ${p(r, t + c)}V${n(b - c)}Q${p(r, b)} ${p(r - c, b)}${point === "below" ? tip : ""}H${n(l + c)}Q${p(l, b)} ${p(l, b - c)}${point === "left" ? tip : ""}V${n(t + c)}Q${p(l, t)} ${p(l + c, t)}Z`;
}
