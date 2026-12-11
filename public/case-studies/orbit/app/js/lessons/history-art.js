// The five drawings of the history class (lessons/uk-history.js), as data for js/pencil.js.
// Same rules as tree-art.js: { w, h, seed, prims }, never larger than 300 × 240, written in the order
// a hand would draw them, one orange thing per beat (the thing the beat is about).
//
// They read as one timeline: every sketch ends in the same ruled line along its foot with a tick in
// the middle, so as the view drifts from one beat to the next the line carries on under them.
// Nothing here shows a person's face, an office-holder or a picture from the Guide (Q3).
import { guide, line, path, ellipse, hatch, dots, fine, place } from '../pencil/kit.js';

const ACCENT = { accent: true };
const W = 260, H = 170, FOOT = 156;

/** The timeline along the foot of every sketch, with its tick. */
const timeline = () => [
  guide(4, FOOT, W - 4, FOOT),
  line(8, FOOT, W - 8, FOOT, { passes: 2 }),
  line(W / 2, FOOT - 7, W / 2, FOOT + 7, { passes: 2 }),
];
/** A few strokes of sea between x0 and x1 at height y. */
const sea = (x0, x1, y) => {
  const out = [];
  for (let x = x0, i = 0; x < x1 - 14; x += 22, i++) {
    const yy = y + (i % 2) * 3;
    out.push(path(`M ${x} ${yy} Q ${x + 6} ${yy - 4} ${x + 11} ${yy} Q ${x + 16} ${yy + 4} ${x + 22} ${yy}`, fine()));
  }
  return out;
};
/** A coast on the right: a low cliff from x down to the sea. */
const coast = x => [
  path(`M ${x} 112 C ${x + 10} 96 ${x + 22} 92 ${x + 40} 90 L ${W - 8} 88`, { passes: 2 }),
  hatch(`M ${x + 2} 112 C ${x + 12} 98 ${x + 24} 95 ${x + 40} 93 L ${W - 8} 91 L ${W - 8} 118 L ${x} 118 Z`, { gap: 3.2, alpha: 0.6 }),
];
/** A crown around (0, 0), about 44 wide. */
const crown = (o = {}) => [
  path('M -22 10 L -22 -8 L -11 2 L 0 -14 L 11 2 L 22 -8 L 22 10 Z', { passes: 2, ...o }),
  line(-22, 4, 22, 4, fine(o)),
  ...(o.accent ? [hatch('M -21 9 L -21 5 L 21 5 L 21 9 Z', { ...ACCENT, gap: 2 })] : []),
];

// ---------- h01. AD 43: a Roman ship comes ashore; a standard planted on the coast ----------
const rome_lands = {
  w: W, h: H, seed: 4301,
  prims: [
    ...timeline(),
    ...coast(150),
    ...sea(14, 160, 116),
    // the ship: hull, mast, square sail, oars
    path('M 40 104 C 54 116 104 116 122 102', { passes: 2 }),
    line(40, 104, 122, 102),
    line(80, 104, 80, 54),
    path('M 62 60 L 98 60 L 100 92 L 60 92 Z', { passes: 1 }),
    hatch('M 63 62 L 97 62 L 98 90 L 62 90 Z', { gap: 4, alpha: 0.5 }),
    ...[52, 64, 76, 88, 100, 112].map(x => line(x, 110, x - 8, 122, fine())),
    // the standard on the shore: a pole, a crossbar, a small eagle (the thing the beat is about)
    line(214, 88, 214, 30, { ...ACCENT, bold: true, passes: 2 }),
    line(204, 42, 224, 42, { ...ACCENT, passes: 2 }),
    path('M 204 28 Q 209 20 214 26 Q 219 20 224 28', { ...ACCENT, passes: 2 }),
    ellipse(214, 24, 3, 3, { ...ACCENT, passes: 1 }),
  ],
};

// ---------- h02. AD 410: the shore is empty, the ship small and leaving ----------
const rome_leaves = {
  w: W, h: H, seed: 4102,
  prims: [
    ...timeline(),
    ...coast(150),
    ...sea(14, 160, 116),
    // the standard's pole, left behind with nothing on it
    line(214, 88, 214, 44, { passes: 1, alpha: 0.7 }),
    line(206, 52, 222, 52, fine()),
    // the ship, small, heading away to the left, with its wake behind it (the beat: it goes)
    ...place([
      path('M -26 0 C -18 8 14 8 24 -1', { ...ACCENT, bold: true, passes: 2 }),
      line(-26, 0, 24, -1, ACCENT),
      line(0, 0, 0, -30, ACCENT),
      path('M -12 -27 L 11 -27 L 12 -6 L -13 -6 Z', { ...ACCENT, passes: 1 }),
    ], { x: 58, y: 104 }),
      ...[0, 1, 2].map(i => path(`M ${92 + i * 18} ${106 + i} Q ${98 + i * 18} ${103 + i} ${104 + i * 18} ${106 + i}`, fine())),
  ],
};

// ---------- h03. 789: a longship with a carved prow, shields along its side ----------
const longship = {
  w: W, h: H, seed: 7893,
  prims: [
    ...timeline(),
    ...sea(14, W - 14, 122),
    // hull, rising at both ends
    path('M 44 72 C 50 100 70 112 130 112 C 190 112 210 100 216 72', { passes: 2 }),
    path('M 58 100 C 90 106 170 106 202 100', fine()),
    // mast and a striped sail
    line(130, 106, 130, 26),
    path('M 96 32 L 164 32 L 168 86 L 92 86 Z', { passes: 1 }),
    ...[46, 60, 74].map(y => line(94, y, 166, y, fine())),
    hatch('M 97 34 L 163 34 L 164 46 L 96 46 Z', { gap: 3, alpha: 0.6 }),
    hatch('M 95 60 L 165 60 L 166 74 L 94 74 Z', { gap: 3, alpha: 0.6 }),
    // round shields
    ...[78, 102, 126, 150, 174].map(x => ellipse(x, 100, 9, 8, fine())),
    // the carved prow (the thing the beat is about: the raiders)
    path('M 216 72 C 222 54 234 46 240 52 C 244 58 236 62 230 58', { ...ACCENT, bold: true, passes: 2 }),
    dots([[236, 52, 1.3]], ACCENT),
    path('M 44 72 C 38 60 30 58 26 64', { passes: 2 }),
  ],
};

// ---------- h04. 1066: a hill, a battle flag on it, a crown fallen on the slope ----------
const hastings = {
  w: W, h: H, seed: 10664,
  prims: [
    ...timeline(),
    path('M 10 132 C 60 126 90 70 140 66 C 190 64 220 116 250 130', { passes: 2 }),
    hatch('M 30 130 C 70 122 96 76 140 72 C 184 70 214 114 240 128 L 240 134 L 30 134 Z', { gap: 4, alpha: 0.45 }),
    // the flag at the top
    line(140, 66, 140, 22, { passes: 2 }),
    path('M 140 24 L 172 30 L 140 40', { passes: 1 }),
    // a sword stuck in the ground
    line(92, 102, 100, 70, { passes: 2 }),
    line(88, 80, 104, 84, { passes: 1 }),
    // the crown, fallen and tilted (the thing the beat is about: who rules changes)
    ...place(crown(ACCENT), { x: 196, y: 98, rot: 0.45, s: 0.95 }),
  ],
};

// ---------- h05. 1215: a charter with its seal; the crown drawn under the ruled lines ----------
const charter = {
  w: W, h: H, seed: 12155,
  prims: [
    ...timeline(),
    // the sheet, its rolled top and foot
    path('M 66 18 L 194 18', { passes: 2 }),
    ellipse(66, 22, 6, 5, fine()), ellipse(194, 22, 6, 5, fine()),
    path('M 70 24 L 70 92 M 190 24 L 190 92', { passes: 2 }),
    path('M 66 96 L 194 96', { passes: 2 }),
    // the writing: ruled lines (no words; it isn't the Guide's text)
    ...[34, 44, 54, 64, 74].map((y, i) => path(`M 80 ${y} L ${176 - (i % 2) * 18} ${y}`, fine())),
    // the line the king is under, then the crown below it
    line(84, 112, 176, 112, { passes: 2 }),
    ...place(crown(), { x: 130, y: 134, s: 0.7 }),
    // the seal hanging from the foot (the thing the beat is about: it is sealed, it binds)
    line(178, 96, 186, 112, fine(ACCENT)),
    ellipse(190, 122, 12, 12, { ...ACCENT, bold: true, passes: 2 }),
    hatch({ cx: 190, cy: 122, rx: 9, ry: 9 }, { ...ACCENT, gap: 2.4 }),
  ],
};

export const HISTORY_ART = { rome_lands, rome_leaves, longship, hastings, charter };
