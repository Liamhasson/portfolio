// Orbit's feel after an answer (task 7, D52): M3 the nod to her answer, M4 the constellation tick.
// M5 (closer and farther, the lean) is one of his moves, so it lives in js/moves.js since 27 Nov.
// Pure where it can be (tests/feel.test.js); flow.js wires it in.
//
// M4's rule (an edge between two of his spheres when they are close, its alpha from how close) is
// adapted from thinking-orbs, orbs-web.ts ("any pair closer than thr grows an edge"), re-drawn in
// Orbit's own graphite and orange on his own spheres. Its licence:
//
//   MIT License
//
//   Copyright (c) 2026 Jakub Antalik
//
//   Permission is hereby granted, free of charge, to any person obtaining a copy
//   of this software and associated documentation files (the "Software"), to deal
//   in the Software without restriction, including without limitation the rights
//   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
//   copies of the Software, and to permit persons to whom the Software is
//   furnished to do so, subject to the following conditions:
//
//   The above copyright notice and this permission notice shall be included in all
//   copies or substantial portions of the Software.
//
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
//   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
//   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
//   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
//   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
//   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
//   SOFTWARE.


// ---------- M4 (and M3's packet): drawn over him for 0.8 s after a right answer ----------
// view: { s, R, hx, hy, pos, count, radius } from orbit.addOverlay. tick: { t0, target: {x, y} | null }.
export const TICK_MS = 800;
const GRAPHITE = 'rgba(238,240,248,';
// A light web, never a hairball (28 Nov 2026, the new spheres show up to 110): each sphere joins at most its
// NEAREST nearest within reach, and no more than MAX_LINES lines in all, the closest kept.
const NEAREST = 3, MAX_LINES = 60;
export function tickEdges(view) {
  // the pairs of visible spheres close enough to join, nearest first (orbs web rule, thr ~ his size)
  const thr = view.R * 1.6, keep = new Map();
  const shown = [];
  for (let i = 0; i < view.count; i++) if (view.radius(i) >= 0.3) shown.push(i);
  for (const i of shown) {
    const near = [];
    for (const j of shown) {
      if (j === i) continue;
      const d = Math.hypot(view.pos[i * 2] - view.pos[j * 2], view.pos[i * 2 + 1] - view.pos[j * 2 + 1]);
      if (d < thr) near.push([d, j]);
    }
    near.sort((x, y) => x[0] - y[0]);
    for (const [d, j] of near.slice(0, NEAREST)) { const a = Math.min(i, j), b = Math.max(i, j); keep.set(a * 4096 + b, { i: a, j: b, near: 1 - d / thr }); }
  }
  return [...keep.values()].sort((x, y) => y.near - x.near).slice(0, MAX_LINES).sort((x, y) => x.i - y.i || x.j - y.j);
}
export function drawTick(ctx, view, tick, now, reduce = false) {
  const u = (now - tick.t0) / TICK_MS;
  if (u < 0 || u >= 1) return false;
  // full motion: lines grow in and fade (a sine over the 0.8 s). Reduced: there at once, then fade.
  const fade = reduce ? Math.max(0, 1 - Math.max(0, u * TICK_MS - 500) / 300) : Math.sin(Math.PI * u);
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, view.s * 0.004);
  for (const e of tickEdges(view)) {
    ctx.globalAlpha = e.near * 0.6 * fade;
    ctx.strokeStyle = `${GRAPHITE}1)`;
    ctx.beginPath(); ctx.moveTo(view.pos[e.i * 2], view.pos[e.i * 2 + 1]); ctx.lineTo(view.pos[e.j * 2], view.pos[e.j * 2 + 1]); ctx.stroke();
  }
  // The orange line to her answer and M3's packet are gone: kept clear of his line, the line ended in
  // empty space and read as a stray line. The right-answer moment (moments.js) links her answer instead.
  ctx.globalAlpha = 1;
  return true;
}
