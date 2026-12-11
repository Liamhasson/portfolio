// The six drawings of SAT class 1, "Where two lines meet" (js/lessons/sat-systems.js), as data for
// js/pencil.js. Graphs drawn live on the board: axes, the lines, the points, and the numbers written by
// the pencil (js/pencil/glyphs.js). One orange thing per moment, as everywhere: the line, the crossing,
// x = 1, the gap, the second line on top, the ticket answer. Small whole numbers, so they read on a phone.
import { line, path, ellipse, hatch, dots, fine, guide } from '../pencil/kit.js';
import { write } from '../pencil/glyphs.js';

const ACCENT = { accent: true };
const W = 260, H = 200;

/** A graph: origin (ox, oy) in px, u px a unit, axes to xmax / ymax units. Returns the axes and a mapper. */
function graph({ ox, oy, u, ux = u, uy = u, xmax, ymax, xname = 'x', yname = 'y', ticks = true, size = 13, tickEvery = 1 }) {
  const P = (x, y) => [ox + x * ux, oy - y * uy];
  const [xr] = P(xmax, 0), [, yt] = P(0, ymax);
  const prims = [
    // the axes, each with a small arrow head
    line(ox - 6, oy, xr, oy, { passes: 2 }),
    path(`M ${xr - 6} ${oy - 4} L ${xr} ${oy} L ${xr - 6} ${oy + 4}`, { passes: 1 }),
    line(ox, oy + 6, ox, yt, { passes: 2 }),
    path(`M ${ox - 4} ${yt + 6} L ${ox} ${yt} L ${ox + 4} ${yt + 6}`, { passes: 1 }),
    ...write(xname, xr - 2, oy + 5, size, fine()),
    ...write(yname, ox - 14, yt - 6, size, fine()),
  ];
  if (ticks) {
    for (let i = 1; i < xmax; i++) prims.push(line(ox + i * ux, oy - 3, ox + i * ux, oy + 3, fine()));
    for (let j = tickEvery; j < ymax; j += tickEvery) prims.push(line(ox - 3, oy - j * uy, ox + 3, oy - j * uy, fine()));
  }
  return { prims, P };
}
/** The line y = m x + b drawn from x0 to x1 (in units). */
const lineOf = (P, m, b, x0, x1, o = {}) => { const [ax, ay] = P(x0, m * x0 + b), [bx, by] = P(x1, m * x1 + b); return line(ax, ay, bx, by, { passes: 2, ...o }); };
/** A point: a small filled dot. */
const pt = (P, x, y, r = 2.6, o = {}) => { const [px, py] = P(x, y); return dots([[px, py, r]], o); };
/** The crossing: a ringed dot in orange. */
const crossing = (P, x, y, r = 5) => {
  const [px, py] = P(x, y);
  return [ellipse(px, py, r, r, { ...ACCENT, bold: true, passes: 2 }), hatch({ cx: px, cy: py, rx: r - 2, ry: r - 2 }, { ...ACCENT, gap: 1.8 })];
};

// ---------- m1. y = 2x + 1: three points, then the line through them ----------
const sat_line = (() => {
  const g = graph({ ox: 40, oy: 182, u: 24, xmax: 8, ymax: 7 });
  const P = g.P;
  return {
    w: W, h: H, seed: 2101,
    prims: [
      ...g.prims,
      pt(P, 0, 1), pt(P, 1, 3), pt(P, 2, 5),
      ...write('(0, 1)', P(0, 1)[0] + 7, P(0, 1)[1] - 2, 11, fine()),
      ...write('(1, 3)', P(1, 3)[0] + 7, P(1, 3)[1] - 2, 11, fine()),
      ...write('(2, 5)', P(2, 5)[0] + 7, P(2, 5)[1] - 2, 11, fine()),
      // the thing the moment is about: the line through them holds every answer
      lineOf(P, 2, 1, -0.35, 2.85, { ...ACCENT, bold: true }),
      ...write('y = 2x + 1', P(2.85, 6.7)[0] + 8, 8, 14, ACCENT),
    ],
  };
})();

// ---------- m2. y = −x + 4 too: they cross at (1, 3) ----------
const sat_cross = (() => {
  const g = graph({ ox: 40, oy: 182, u: 24, xmax: 8, ymax: 7 });
  const P = g.P;
  return {
    w: W, h: H, seed: 2102,
    prims: [
      ...g.prims,
      lineOf(P, 2, 1, -0.35, 2.85),
      ...write('y = 2x + 1', P(2.85, 6.7)[0] + 8, 8, 13, fine()),
      lineOf(P, -1, 4, -0.3, 4.6),
      ...write('y = −x + 4', P(2.9, 2.6)[0], P(2.9, 2.6)[1], 13, fine()),
      // the thing the moment is about: the one point on both
      ...crossing(P, 1, 3),
      ...write('(1, 3)', P(1, 3)[0] + 10, P(1, 3)[1] - 4, 14, ACCENT),
    ],
  };
})();

// ---------- m3. the same answer without the graph: set them equal ----------
const sat_algebra = (() => {
  const g = graph({ ox: 182, oy: 160, u: 11, xmax: 6, ymax: 7, ticks: false, xname: '', yname: '' });
  const P = g.P, S = 17, X = 12;
  const step = (y0, y1) => path(`M ${X + 30} ${y0} L ${X + 30} ${y1} M ${X + 25} ${y1 - 5} L ${X + 30} ${y1} L ${X + 35} ${y1 - 5}`, fine());
  return {
    w: W, h: H, seed: 2103,
    prims: [
      ...write('2x + 1 = −x + 4', X, 16, S),
      step(38, 52),
      ...write('3x = 3', X, 58, S),
      step(80, 94),
      // the thing the moment is about
      ...write('x = 1', X, 100, S + 2, { ...ACCENT, bold: true }),
      ...write('y = 3', X, 134, S),
      // a small copy of the graph beside it: the same point
      ...g.prims,
      lineOf(P, 2, 1, -0.2, 2.9, fine()),
      lineOf(P, -1, 4, -0.2, 4.4, fine()),
      ...crossing(P, 1, 3, 3.5),
      guide(P(1, 3)[0], P(1, 3)[1], P(1, 0)[0], P(1, 0)[1]),
    ],
  };
})();

// ---------- m4. the trap: same slope, a new start, 4 apart forever ----------
const sat_parallel = (() => {
  const g = graph({ ox: 36, oy: 186, u: 20, xmax: 10, ymax: 8.6 });
  const P = g.P;
  const gap = x => {
    const [ax, ay] = P(x, 2 * x - 3), [, by] = P(x, 2 * x + 1);
    return [
      line(ax, ay - 3, ax, by + 3, { ...ACCENT, passes: 2 }),
      line(ax - 4, ay - 3, ax + 4, ay - 3, ACCENT), line(ax - 4, by + 3, ax + 4, by + 3, ACCENT),
      ...write('4', ax + 6, (ay + by) / 2 - 7, 14, ACCENT),
    ];
  };
  return {
    w: W, h: H, seed: 2104,
    prims: [
      ...g.prims,
      lineOf(P, 2, 1, -0.3, 3),
      lineOf(P, 2, -3, 1.5, 5.5),
      ...write('2x + 1', 56, 20, 13, fine()),
      ...write('2x − 3', P(2.6, 2)[0] + 10, P(2.6, 2)[1] + 2, 13, fine()),
      // the thing the moment is about: the gap that never closes
      ...gap(2), ...gap(3),
    ],
  };
})();

// ---------- m5. the same line twice: the second drawn right on top ----------
const sat_same = (() => {
  const g = graph({ ox: 40, oy: 182, u: 24, xmax: 8, ymax: 7 });
  const P = g.P, [ax, ay] = P(-0.3, 0.4), [bx, by] = P(2.8, 6.6);
  return {
    w: W, h: H, seed: 2105,
    prims: [
      ...g.prims,
      lineOf(P, 2, 1, -0.3, 2.8),
      ...write('y = 2x + 1', bx + 8, by - 6, 13, fine()),
      // the thing the moment is about: the second equation is the same line, drawn over the first
      line(ax + 1.6, ay + 0.6, bx + 1.6, by + 0.6, { ...ACCENT, bold: true, passes: 2 }),
      ...write('2y = 4x + 2', bx + 8, by + 16, 13, ACCENT),
    ],
  };
})();

// ---------- m6. a word problem: 10 tickets, $38; they cross at 4 adult, 6 student ----------
const sat_tickets = (() => {
  const g = graph({ ox: 96, oy: 188, u: 11.5, xmax: 12.5, ymax: 13.6, xname: 'a', yname: 's', ticks: false });
  const P = g.P;
  const stub = (x, y, price, who) => [
    path(`M ${x} ${y} L ${x + 54} ${y} L ${x + 54} ${y + 9} C ${x + 49} ${y + 10} ${x + 49} ${y + 16} ${x + 54} ${y + 17} L ${x + 54} ${y + 26} L ${x} ${y + 26} L ${x} ${y + 17} C ${x + 5} ${y + 16} ${x + 5} ${y + 10} ${x} ${y + 9} Z`, { passes: 1 }),
    ...write(price, x + 10, y + 7, 13),
    ...write(who, x + 38, y + 9, 11, fine()),
  ];
  return {
    w: W, h: H, seed: 2106,
    prims: [
      ...stub(6, 10, '$5', 'a'),
      ...stub(6, 44, '$3', 's'),
      ...g.prims,
      // a + s = 10 and 5a + 3s = 38
      lineOf(P, -1, 10, 0, 10.2),
      lineOf(P, -5 / 3, 38 / 3, 0, 7.7),
      ...write('a + s = 10', P(7.6, 2.4)[0] + 6, P(7.6, 2.4)[1] - 6, 11, fine()),
      ...write('5a + 3s = 38', P(1.2, 11)[0] + 8, P(1.2, 11)[1] - 10, 11, fine()),
      // the thing the moment is about: where they cross
      ...crossing(P, 4, 6, 4.5),
      ...write('(4, 6)', P(4, 6)[0] + 12, P(4, 6)[1] - 16, 13, ACCENT),
    ],
  };
})();

// ====================== SAT class 2: "Slope as a rate" (js/lessons/sat-slope.js) ======================
// The taxi, fare = 3 + 2m: miles across (0 to 4.5), dollars up (0 to 11). Wide units across, so a step reads.
const taxi = (o = {}) => graph({ ox: 40, oy: 180, ux: 40, uy: 14.5, xmax: 4.7, ymax: 11.4, ...o });
const taxiLine = (P, o = {}) => lineOf(P, 2, 3, -0.15, 4.1, o);

// ---------- s1. rise over run: a step between (1, 5) and (3, 9) ----------
const slope_rise = (() => {
  const g = taxi(), P = g.P, [ax, ay] = P(1, 5), [bx] = P(3, 5), [, by] = P(3, 9);
  return {
    w: W, h: H, seed: 2201,
    prims: [
      ...g.prims,
      taxiLine(P),
      ...[[0, 3], [1, 5], [2, 7], [3, 9]].map(([x, y]) => pt(P, x, y)),
      // the thing the moment is about: across 2, then up 4
      line(ax, ay, bx, ay, { ...ACCENT, passes: 2 }),
      line(bx, ay, bx, by, { ...ACCENT, passes: 2 }),
      ...write('2', (ax + bx) / 2 - 4, ay + 6, 14, ACCENT),
      ...write('4', bx + 7, (ay + by) / 2 - 7, 14, ACCENT),
      ...write('(1, 5)', ax - 12, ay + 24, 11, fine()),
      ...write('(3, 9)', bx - 44, by - 10, 11, fine()),
    ],
  };
})();

// ---------- s2. slope is a rate: +$2 for every mile ----------
const slope_rate = (() => {
  const g = taxi({ xname: 'm', yname: '$' }), P = g.P;
  const tag = m => {
    const [x0, y0] = P(m, 3 + 2 * m), [x1] = P(m + 1, 0), [, y1] = P(m + 1, 5 + 2 * m);
    return [path(`M ${x0} ${y0} L ${x1} ${y0} L ${x1} ${y1}`, { ...ACCENT, passes: 1 }), ...write('+$2', x1 + 5, y0 - 13, 12, ACCENT)];
  };
  return {
    w: W, h: H, seed: 2202,
    prims: [...g.prims, taxiLine(P), ...tag(0), ...tag(1), ...tag(2)],
  };
})();

// ---------- s3. the start: $3 at 0 miles ----------
const slope_start = (() => {
  const g = taxi({ xname: 'm', yname: '$' }), P = g.P, [sx, sy] = P(0, 3);
  return {
    w: W, h: H, seed: 2203,
    prims: [
      ...g.prims,
      taxiLine(P),
      ...crossing(P, 0, 3, 6),
      ...write('$3', sx - 34, sy - 7, 15, ACCENT),
      guide(sx, sy, P(1.2, 3)[0], sy),
    ],
  };
})();

// ---------- s4. the trap: C = 15m + 40, the rate rides with m ----------
const slope_gym = (() => {
  const g = graph({ ox: 40, oy: 180, ux: 30, uy: 1.05, xmax: 6.6, ymax: 150, xname: 'm', yname: '$', tickEvery: 10 });
  const P = g.P, [sx, sy] = P(0, 40), [ax, ay] = P(3, 85), [bx] = P(4, 0), [, by] = P(4, 100);
  return {
    w: W, h: H, seed: 2204,
    prims: [
      ...g.prims,
      lineOf(P, 15, 40, 0, 6.2),
      pt(P, 0, 40),
      ...write('40', sx + 8, sy + 2, 13, fine()),
      // the step: one more month, $15 more
      path(`M ${ax} ${ay} L ${bx} ${ay} L ${bx} ${by}`, { ...ACCENT, passes: 1 }),
      ...write('15', bx + 6, (ay + by) / 2 - 6, 13, ACCENT),
      // the equation, the m ringed: the number with it is the rate
      ...write('C = 15m + 40', 72, 16, 15),
      ellipse(72 + 52, 16 + 8, 24, 13, { ...ACCENT, passes: 2 }),
    ],
  };
})();

// ---------- s5. going down: the battery, B = 100 − 8h ----------
const slope_battery = (() => {
  const g = graph({ ox: 40, oy: 180, ux: 15, uy: 1.55, xmax: 13.4, ymax: 106, xname: 'h', yname: '', tickEvery: 10 });
  const P = g.P, [ax, ay] = P(4, 68), [bx] = P(5, 0), [, by] = P(5, 60);
  return {
    w: W, h: H, seed: 2205,
    prims: [
      ...g.prims,
      ...write('100', 4, P(0, 100)[1] - 7, 12, fine()),
      // the thing the moment is about: the line falling
      lineOf(P, -8, 100, 0, 12.5, { ...ACCENT, bold: true }),
      path(`M ${ax} ${ay} L ${bx} ${ay} L ${bx} ${by}`, { passes: 1 }),
      ...write('−8', bx + 5, ay - 2, 13),
      // a battery, draining
      path('M 196 20 L 238 20 L 238 40 L 196 40 Z', { passes: 1 }), line(240, 26, 240, 34, { passes: 2 }),
      hatch('M 198 22 L 210 22 L 210 38 L 198 38 Z', { gap: 2.4, alpha: 0.7 }),
    ],
  };
})();

// ---------- s6. from a table: y = 3x + 5 ----------
const slope_table = (() => {
  const X = 40, Y = 22, CW = 46, RH = 30;
  const rows = [[0, 5], [2, 11], [4, 17]];
  return {
    w: W, h: H, seed: 2206,
    prims: [
      // the table: two columns, a heading row, three rows
      line(X, Y + RH, X + CW * 2, Y + RH, { passes: 2 }),
      line(X + CW, Y, X + CW, Y + RH * 4, { passes: 2 }),
      ...write('x', X + CW / 2 - 4, Y + 6, 15), ...write('y', X + CW * 1.5 - 4, Y + 6, 15),
      ...rows.flatMap(([x, y], i) => [...write(String(x), X + CW / 2, Y + RH * (i + 1) + 8, 15, {}, 'center'), ...write(String(y), X + CW * 1.5, Y + RH * (i + 1) + 8, 15, {}, 'center')]),
      // what changes, row to row
      ...[0, 1].flatMap(i => [
        path(`M ${X - 6} ${Y + RH * (i + 1) + 14} Q ${X - 20} ${Y + RH * (i + 1.5) + 14} ${X - 6} ${Y + RH * (i + 2) + 14}`, fine()),
        ...write('+2', X - 34, Y + RH * (i + 1.5) + 8, 11, fine()),
        path(`M ${X + CW * 2 + 6} ${Y + RH * (i + 1) + 14} Q ${X + CW * 2 + 20} ${Y + RH * (i + 1.5) + 14} ${X + CW * 2 + 6} ${Y + RH * (i + 2) + 14}`, fine()),
        ...write('+6', X + CW * 2 + 18, Y + RH * (i + 1.5) + 8, 11, fine()),
      ]),
      // the thing the moment is about: the equation the table gives
      ...write('y = 3x + 5', 40, 158, 18, { ...ACCENT, bold: true }),
      ...write('6 ÷ 2 = 3', 168, 164, 12, fine()),
    ],
  };
})();

// ---------- the beginner warm-up (Liam, 22 Nov 2026): before the class's guess, for "New to me" ----------
// w1. an equation is a rule: pick x, it gives y. A small table: x = 2 gives 5, and x = 3 is hers to try.
const basics_rule = (() => {
  const X = 70, Y = 70, CW = 60, RH = 30;
  return {
    w: W, h: H, seed: 2001,
    prims: [
      // the thing the moment is about: the rule
      ...write('y = 2x + 1', 130, 14, 22, { ...ACCENT, bold: true }, 'center'),
      ...write('2 × 2 + 1 = 5', 130, 46, 12, fine(), 'center'),
      line(X, Y + RH, X + CW * 2, Y + RH, { passes: 2 }),
      line(X + CW, Y, X + CW, Y + RH * 3, { passes: 2 }),
      ...write('x', X + CW / 2 - 4, Y + 6, 15), ...write('y', X + CW * 1.5 - 4, Y + 6, 15),
      ...write('2', X + CW / 2, Y + RH + 8, 15, {}, 'center'), ...write('5', X + CW * 1.5, Y + RH + 8, 15, {}, 'center'),
      ...write('3', X + CW / 2, Y + RH * 2 + 8, 15, {}, 'center'), ...write('?', X + CW * 1.5, Y + RH * 2 + 8, 15, {}, 'center'),
    ],
  };
})();
// w2. a pair is (x, y): 2 across, then 5 up, one dot
const basics_pair = (() => {
  const g = graph({ ox: 40, oy: 182, u: 24, xmax: 8, ymax: 7 });
  const P = g.P, [px, py] = P(2, 5);
  return {
    w: W, h: H, seed: 2002,
    prims: [
      ...g.prims,
      guide(px, py, px, P(2, 0)[1]), guide(px, py, P(0, 5)[0], py),
      ...write('2', px - 4, P(2, 0)[1] + 7, 12, fine()),
      ...write('5', P(0, 5)[0] - 14, py - 7, 12, fine()),
      // the thing the moment is about: the one dot, x first
      ...crossing(P, 2, 5),
      ...write('(2, 5)', px + 10, py - 8, 15, ACCENT),
    ],
  };
})();
// w3. a solution makes it true: put the numbers in, both sides match
const basics_check = (() => {
  const X = 40, S = 17;
  const step = (y0, y1) => path(`M ${X + 30} ${y0} L ${X + 30} ${y1} M ${X + 25} ${y1 - 5} L ${X + 30} ${y1} L ${X + 35} ${y1 - 5}`, fine());
  return {
    w: W, h: H, seed: 2003,
    prims: [
      ...write('(2, 5)', X, 14, S),
      ...write('y = 2x + 1', X + 80, 14, S),
      step(38, 52),
      ...write('5 = 2 × 2 + 1', X, 58, S),
      step(80, 94),
      // the thing the moment is about: both sides match
      ...write('5 = 5', X, 100, S + 3, { ...ACCENT, bold: true }),
      ...write('✓', X + 82, 98, S + 6, { ...ACCENT, bold: true }),
    ],
  };
})();

export const SAT_ART = { basics_rule, basics_pair, basics_check, sat_line, sat_cross, sat_algebra, sat_parallel, sat_same, sat_tickets,
  slope_rise, slope_rate, slope_start, slope_gym, slope_battery, slope_table };
