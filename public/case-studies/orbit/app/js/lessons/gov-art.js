// The five drawings of the Life in the UK government class (js/lessons/uk-government.js), as data for
// js/pencil.js. One orange thing per moment, the thing the moment is about:
//   g1 the rulebook   a book, a scroll and a sheet, three different papers; orange: the loop round
//                     them all (the rules are all of them, not one)
//   g2 the monarch    a crown over a new law; orange: the signature at the foot (approves, doesn't write)
//   g3 the election   a ballot box, a paper going in, a calendar with a 5; orange: the cross on the paper
//   g4 the government two benches facing each other across the floor; orange: the arrow between them
//   g5 devolution     a big building and three smaller ones; orange: the arrows handing powers down
import { line, path, ellipse, hatch, dots, fine, box } from '../pencil/kit.js';
import { write } from '../pencil/glyphs.js';

const ACCENT = { accent: true };
const BOLD = { ...ACCENT, bold: true, passes: 2 };
const W = 260, H = 200;

/** An arrowhead at (x, y) pointing along (dx, dy). */
function head(x, y, dx, dy, o = BOLD, s = 10) {
  const L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const p = (a, b) => `${Math.round((x - ux * s + a * uy * s * 0.6) * 10) / 10} ${Math.round((y - uy * s + b * ux * s * 0.6) * 10) / 10}`;
  return path(`M ${p(-1, 1)} L ${x} ${y} L ${p(1, -1)}`, o);
}
/** Text lines on a page: [x0, x1] at each y. */
const lines = (x0, x1, ys) => ys.map((y, i) => line(x0, y, i % 2 ? x1 - 8 : x1, y, fine()));

// ---------- g1. no single rulebook: laws, court decisions and customs ----------
const gov_rules = {
  w: W, h: H, seed: 2501,
  prims: [
    // a closed book, standing (the laws)
    path('M 40 70 L 84 64 L 88 150 L 44 156 Z', { passes: 2 }),
    path('M 44 156 L 50 162 L 92 156 L 88 150', { passes: 1 }),
    line(84, 64, 90, 70, fine()), line(90, 70, 92, 156, fine()),
    line(50, 90, 76, 86, fine()), line(51, 100, 72, 97, fine()),
    // a scroll (the court decisions)
    path('M 112 76 L 148 76 L 148 146 L 112 146 Z', { passes: 2 }),
    ellipse(130, 74, 22, 6, { passes: 2 }), ellipse(130, 148, 22, 6, { passes: 2 }),
    ...lines(118, 142, [92, 102, 112, 122, 132]),
    // a loose sheet, its corner folded (the customs, some written, some not)
    path('M 172 78 L 208 72 L 222 84 L 228 144 L 182 150 Z', { passes: 2 }),
    path('M 208 72 L 210 86 L 222 84', fine()),
    ...[[184, 96, 214], [185, 106, 218], [186, 116, 212], [187, 126, 220]].map(([x0, y, x1]) => line(x0, y, x1, y - 3, fine())),
    // the thing the moment is about: one loop round all three, not one book
    path('M 30 114 C 26 52 110 34 136 40 C 190 34 246 54 240 112 C 244 170 182 182 132 178 C 74 182 26 168 30 114', BOLD),
  ],
};

// ---------- g2. the monarch is head of state, but doesn't rule ----------
const gov_crown = {
  w: W, h: H, seed: 2502,
  prims: [
    // the crown
    path('M 94 74 L 88 34 L 110 54 L 130 26 L 150 54 L 172 34 L 166 74 Z', { passes: 2 }),
    path('M 92 74 Q 130 84 168 74 L 168 84 Q 130 94 92 84 Z', { passes: 2 }),
    hatch('M 94 76 Q 130 85 166 76 L 166 82 Q 130 91 94 82 Z', { gap: 3, alpha: 0.6 }),
    dots([[88, 32, 3], [130, 24, 3], [172, 32, 3]]),
    ellipse(130, 62, 5, 7, fine()),
    // a new law on the desk: the text written by others
    path('M 78 108 L 182 108 L 182 186 L 78 186 Z', { passes: 2 }),
    ...lines(90, 170, [122, 132, 142, 152]),
    // the thing the moment is about: the monarch's signature at the foot, not the words above it
    path('M 112 172 C 116 160 124 160 122 170 C 120 178 130 176 134 166 C 136 160 140 172 146 170 C 152 168 156 164 162 168', BOLD),
  ],
};

// ---------- g3. a General Election, at least every five years; the most votes wins ----------
const gov_ballot = {
  w: W, h: H, seed: 2503,
  prims: [
    // the ballot box, its slot
    path('M 40 104 L 150 104 L 150 186 L 40 186 Z', { passes: 2 }),
    path('M 40 104 L 60 90 L 168 90 L 150 104', { passes: 2 }),
    line(168, 90, 168, 172, { passes: 1 }), line(168, 172, 150, 186, { passes: 1 }),
    path('M 78 98 L 128 98', { passes: 2 }),
    hatch('M 46 150 L 144 150 L 144 182 L 46 182 Z', { gap: 4, alpha: 0.4 }),
    // the paper on its way in
    path('M 86 30 L 124 22 L 132 80 L 94 88 Z', { passes: 2 }),
    ...[[92, 40, 110], [93, 50, 106], [94, 60, 112]].map(([x0, y, x1]) => line(x0, y, x1, y - 3, fine())),
    box(114, 52, 10, 10, fine()),
    // a calendar: five years
    path('M 196 60 L 244 60 L 244 120 L 196 120 Z', { passes: 2 }),
    line(196, 74, 244, 74, { passes: 1 }),
    line(206, 54, 206, 64, { passes: 2 }), line(234, 54, 234, 64, { passes: 2 }),
    ...write('5', 213, 82, 28, { passes: 2 }),
    // the thing the moment is about: her cross on the paper
    line(114, 52, 124, 62, BOLD), line(124, 52, 114, 62, BOLD),
  ],
};

// ---------- g4. the government, and the opposition facing it ----------
const gov_benches = (() => {
  const bench = x => [
    path(`M ${x} 30 L ${x + 34} 30 L ${x + 34} 180 L ${x} 180 Z`, { passes: 2 }),
    line(x + 17, 34, x + 17, 176, fine()),
  ];
  const heads = (x, ys) => ys.map(y => ellipse(x, y, 7, 7, { passes: 1 }));
  return {
    w: W, h: H, seed: 2504,
    prims: [
      // the government's benches, left, and the opposition's, right
      ...bench(26), ...heads(43, [48, 76, 104, 132, 160]),
      ...bench(200), ...heads(217, [48, 76, 104, 132, 160]),
      // the table between them, its two boxes
      path('M 104 70 L 156 70 L 156 140 L 104 140 Z', { passes: 2 }),
      box(112, 78, 12, 10, fine()), box(136, 122, 12, 10, fine()),
      hatch('M 106 72 L 154 72 L 154 138 L 106 138 Z', { gap: 5, alpha: 0.35 }),
      // the thing the moment is about: face to face, the opposition tests the government
      line(72, 104, 188, 104, BOLD),
      head(188, 104, 1, 0), head(72, 104, -1, 0),
    ],
  };
})();

// ---------- g5. since 1997, some powers handed down ----------
const gov_devolve = (() => {
  const small = (x, y) => [
    path(`M ${x - 22} ${y} L ${x + 22} ${y} L ${x + 22} ${y + 34} L ${x - 22} ${y + 34} Z`, { passes: 2 }),
    path(`M ${x - 26} ${y} L ${x} ${y - 14} L ${x + 26} ${y}`, { passes: 2 }),
    line(x, y + 34, x, y + 18, fine()), line(x - 6, y + 18, x + 6, y + 18, fine()),
    line(x - 14, y + 10, x - 8, y + 10, fine()), line(x + 8, y + 10, x + 14, y + 10, fine()),
  ];
  return {
    w: W, h: H, seed: 2505,
    prims: [
      // the big building, its clock tower
      path('M 84 40 L 176 40 L 176 84 L 84 84 Z', { passes: 2 }),
      path('M 150 40 L 150 6 L 164 6 L 164 40', { passes: 2 }),
      ellipse(157, 18, 4, 4, fine()),
      ...[96, 110, 124, 138].map(x => line(x, 52, x, 74, fine())),
      line(84, 84, 176, 84, { passes: 1 }),
      // three smaller ones below
      ...small(40, 150), ...small(130, 156), ...small(220, 150),
      // the thing the moment is about: powers handed down to each
      path('M 104 90 Q 70 104 48 126', BOLD), head(48, 126, -0.7, 1),
      line(130, 92, 130, 130, BOLD), head(130, 132, 0, 1),
      path('M 156 90 Q 190 104 212 126', BOLD), head(212, 126, 0.7, 1),
    ],
  };
})();

export const GOV_ART = { gov_rules, gov_crown, gov_ballot, gov_benches, gov_devolve };
