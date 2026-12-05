// Round 2 of the history drawings (lab only: sketch-compare.html). Liam: "slightly vague and not
// intuitive enough on their own". Each one shows something happening, readable without its caption,
// with less shading than round 1 so it doesn't get busier:
//  - one stage: the same British coast on the right in every sketch, so only what changes is new
//  - one verb each, shown by direction: ships come in, ships go out, a raid lands, a flag falls,
//    the crown sits under the law
//  - signs people already know, as bold outlines that still read at thumbnail size: Rome's eagle
//    standard, a dragon prow and round shields, a kite shield, a crown
//  - one orange thing per beat, as before
// Facts only from the class's fact sheet (H01-H05). No faces, no office-holders, no horned helmets.
// Same size and foot as round 1 (260 x 170, the ruled line at y 156), so the line camera can use them.
// Round 2b (Liam): the orange thing moves as she scrolls past the moment. A sketch's moving part is in
// `moves`: [{ at(t) -> prims }], t = 0 at rest (nothing moves while she reads) to 1 once the view has
// gone past; it runs backwards when she scrolls back. Everything else stays a still drawing.
import { guide, line, path, poly, ellipse, hatch, dots, fine, place } from '../pencil/kit.js';

const ACCENT = { accent: true };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const W = 260, H = 170, FOOT = 156;

const timeline = () => [
  guide(4, FOOT, W - 4, FOOT),
  line(8, FOOT, W - 8, FOOT, { passes: 2 }),
  line(W / 2, FOOT - 7, W / 2, FOOT + 7, { passes: 2 }),
];
/** Britain: the same low cliff on the right in every sketch, outline only, with a few tufts on top. */
const coast = (x = 150) => [
  path(`M ${x} 116 C ${x + 10} 98 ${x + 22} 92 ${x + 40} 90 L ${W - 8} 88`, { passes: 2, entry: true }),
  ...[x + 52, x + 74, x + 92].map(t => path(`M ${t} 89 L ${t + 2} 84 M ${t + 4} 89 L ${t + 6} 85`, fine())),
];
/** A few strokes of sea between x0 and x1. */
const sea = (x0, x1, y, step = 26) => {
  const out = [];
  for (let x = x0, i = 0; x < x1 - 14; x += step, i++) {
    const yy = y + (i % 2) * 3;
    out.push(path(`M ${x} ${yy} Q ${x + 6} ${yy - 4} ${x + 11} ${yy} Q ${x + 16} ${yy + 4} ${x + 22} ${yy}`, fine()));
  }
  return out;
};
/** The sea in depth: rows of waves, smaller and closer together the further away (higher up) they are,
 *  so ships far off still sit on water. Each row stops short of the cliff. */
const OCEAN = [{ y: 126, s: 1, step: 34 }, { y: 108, s: 0.78, step: 28 }, { y: 92, s: 0.58, step: 22 }, { y: 79, s: 0.42, step: 17 }];
const ocean = (x1 = 150) => OCEAN.flatMap((r, j) => {
  const out = [];
  for (let x = 8 + (j % 2) * r.step * 0.5, i = 0; x < x1 - 22 * r.s - j * 4; x += r.step, i++) {
    const y = r.y + (i % 2) * 2 * r.s, a = 0.9 - j * 0.12;
    out.push(path(`M ${x} ${y} Q ${x + 6 * r.s} ${y - 4 * r.s} ${x + 11 * r.s} ${y} Q ${x + 16 * r.s} ${y + 4 * r.s} ${x + 22 * r.s} ${y}`, fine({ alpha: a })));
  }
  return out;
});
/** A Roman ship around (0, 0) at the waterline, about 70 wide. dir 1: bow to the right; -1: to the left. */
const romanShip = (dir = 1, o = {}, oars = false) => {
  const X = v => v * dir;
  return [
    path(`M ${X(-34)} 0 C ${X(-24)} 10 ${X(22)} 10 ${X(32)} -3 Q ${X(38)} -8 ${X(36)} -15`, { passes: 2, ...o }),
    line(X(-34), 0, X(30), -1, o),
    line(0, 0, 0, -42, o),
    path(`M ${X(-15)} -38 L ${X(15)} -38 L ${X(17)} -12 L ${X(-17)} -12 Z`, { passes: 1, ...o }),
    ...(oars ? [-22, -11, 0, 11].map(x => line(X(x), 5, X(x - 7), 15, fine(o))) : []),
  ];
};
/** A short wake behind a ship (to the side it came from). */
const wake = (x, y, dir = 1, s = 1) => [0, 1].map(i => {
  const x0 = x - dir * (6 + i * 12) * s, y0 = y + i;
  return path(`M ${x0} ${y0} Q ${x0 - dir * 5 * s} ${y0 - 3 * s} ${x0 - dir * 10 * s} ${y0}`, fine());
});
/** Rome's standard without its eagle: the pole and the square banner with a fringe. Foot at (0, 0). */
const standard = (o = {}) => [
  // the pole, hidden where the banner hangs in front of it
  line(0, 0, 0, -26, { bold: true, passes: 2, ...o }),
  line(0, -46, 0, -56, { bold: true, passes: 2, ...o }),
  line(-14, -46, 14, -46, { passes: 2, ...o }),
  path('M -12 -46 L -12 -26 L 12 -26 L 12 -46', { passes: 1, ...o }),
  ...[-8, -3, 2, 7].map(x => line(x, -26, x, -21, fine(o))),
];
/** The eagle on top of the standard, seen from the front the way Rome showed it: body and fanned tail,
 *  head turned to the side with a hooked beak, and two big spread wings with four flight feathers each.
 *  lift: how far the wings are raised (radians; 0 = straight out). Sits on (0, -56). */
const WING = [[0, 0], [7, -5], [16, -9], [25, -9], [31, -6], [27, -3], [29, 1], [22, -1], [23, 4], [16, 1], [16, 6], [9, 2], [4, 4]];
function eagle(lift, o = {}) {
  const sx = 4, sy = -66, wing = side => poly(WING.map(([x, y]) => {
    const c = Math.cos(lift), sn = Math.sin(lift);
    return [sx * side + side * (x * c + y * sn), sy + (-x * sn + y * c)];
  }), { passes: 2, ...o });
  return [
    ellipse(0, -63, 4.5, 7.5, { passes: 2, ...o }),                                       // body
    path('M -4 -57 L -7 -51 L -2 -53 L 0 -50 L 2 -53 L 7 -51 L 4 -57', { passes: 1, ...o }),   // tail
    ellipse(0, -73.5, 3.6, 3.6, { passes: 2, ...o }),                                    // head
    path('M 3 -75 L 8.5 -73.5 L 6 -71.5 L 3 -72', { passes: 1, ...o }),                    // hooked beak
    wing(-1), wing(1),
  ];
}
/** The standard's pole once the eagle and banner are gone: a T with two loose cords. */
const barePole = () => [
  line(0, 0, 0, -46, { passes: 1, alpha: 0.8 }),
  line(-14, -46, 14, -46, { passes: 1, alpha: 0.8 }),
  path('M -12 -46 Q -13 -40 -11 -36 M 12 -46 Q 13 -41 11 -38', fine()),
];
/** A few short waves under a ship far away (so it sits on the sea, not in the sky). */
const swell = (x, y, s = 1) => [0, 1].map(i => path(`M ${x - 18 * s + i * 16 * s} ${y + 3 * s} Q ${x - 13 * s + i * 16 * s} ${y} ${x - 8 * s + i * 16 * s} ${y + 3 * s}`, fine()));
/** A crown around (0, 0), about 44 wide. */
const crown = (o = {}) => [
  path('M -22 10 L -22 -8 L -11 2 L 0 -14 L 11 2 L 22 -8 L 22 10 Z', { passes: 2, ...o }),
  line(-22, 4, 22, 4, fine(o)),
  ...(o.accent ? [hatch('M -21 9 L -21 5 L 21 5 L 21 9 Z', { ...ACCENT, gap: 2 })] : []),
];
/** A small hut with a pitched roof, its foot at (0, 0). */
const hut = (s = 1) => place([
  path('M -9 0 L -9 -11 M 9 0 L 9 -11', { passes: 1 }),
  path('M -12 -9 L 0 -20 L 12 -9', { passes: 2 }),
  line(-2, 0, -2, -6, fine()), line(2, 0, 2, -6, fine()),
], { x: 0, y: 0, s });

// ---------- h01. AD 43: three ships sail in to the coast, Rome's standard goes up on it ----------
// react: how Orbit answers the sketch's move as the view passes (js/lineboard.js), and where the thing he
// watches is at t, in the sketch's own px and layer.
const rome_lands = {
  w: W, h: H, seed: 4311, exit: [252, 88, 'mid'],
  react: { kind: 'flap', at: t => [214, 26, 'front'] },
  prims: [
    ...timeline(),
    ...coast(),
    ...ocean(),
    // the fleet, coming in from far away (small, higher) to the shore (big, low)
    ...place(romanShip(1), { x: 26, y: 72, s: 0.42 }),
    ...place(romanShip(1), { x: 56, y: 94, s: 0.62 }),
    ...place(romanShip(1, {}, true), { x: 104, y: 112 }), ...wake(68, 113, 1),
    // the thing the beat is about: Rome's standard planted on Britain (its eagle is in moves)
    ...place(standard(ACCENT), { x: 214, y: 89 }),
  ],
  // as she scrolls past, the eagle beats its wings: up and down twice, then rests with them raised
  moves: [{ at: t => place(eagle(0.42 + 0.5 * Math.sin(ease(clamp(t, 0, 1)) * Math.PI * 4) * Math.sin(Math.PI * clamp(t, 0, 1)), ACCENT), { x: 214, y: 89 + 56 * 0.12, s: 1.12 }) }],
};

// ---------- h02. AD 410: the same three ships sail away; the pole stands bare ----------
const rome_leaves = {
  w: W, h: H, seed: 4112, exit: [214, 43, 'mid'],
  react: { kind: 'watch', at: t => { const u = ease(clamp(t, 0, 1)); return [114 - 46 * u, 100 - 26 * u, 'back']; } },
  prims: [
    ...timeline(),
    ...coast(),
    ...ocean(),
    // the pole left behind, nothing on it
    ...place(barePole(), { x: 214, y: 89 }),
  ],
  // the thing the beat is about: the army going. At rest the three ships are just leaving, smaller the
  // further out they are; as she scrolls past they sail on out, further, higher, smaller, and the last
  // one goes over the horizon (fades at the left edge).
  // (on the back layer in the line camera: they're far out, so they stay in view longer as she passes)
  moves: [{ layer: 'back', at: t => {
    const u = ease(clamp(t, 0, 1)), out = [];
    [[114, 110, 0.66, 46, 26], [68, 92, 0.46, 36, 16], [30, 74, 0.3, 24, 7]].forEach(([x, y, s, dx, dy]) => {
      const X = x - dx * u, Y = y - dy * u, S = s * (1 - 0.35 * u), fade = clamp((X - 2) / 16, 0, 1);
      if (fade <= 0.02) return;
      const o = { ...ACCENT, alpha: fade };
      out.push(...place(romanShip(-1, o), { x: X, y: Y, s: S }));
      out.push(...wake(X + 26 * S, Y + 1, -1, S * 1.05).map(p => ({ ...p, alpha: 0.8 * fade })));
    });
    return out;
  } }],
};

// ---------- h03. 789: a longship runs up to the coast; huts on top ----------
// The longship around (0, 0) at its keel, about 180 wide: hull rising at both ends, round shields,
// a striped sail, and at the bow (right) a dragon's head.
const longshipBody = [
  path('M -86 -40 C -80 -12 -60 0 0 0 C 60 0 80 -12 86 -40', { passes: 2 }),
  path('M -72 -12 C -40 -6 40 -6 72 -12', fine()),
  line(0, -6, 0, -92),
  path('M -36 -86 L 36 -86 L 40 -30 L -40 -30 Z', { passes: 1 }),
  hatch('M -33 -84 L -15 -84 L -16 -32 L -36 -32 Z', { gap: 3, alpha: 0.55 }),
  hatch('M 15 -84 L 33 -84 L 37 -32 L 16 -32 Z', { gap: 3, alpha: 0.55 }),
  ...[-52, -26, 0, 26, 52].map(x => ellipse(x, -12, 10, 9, { passes: 1 })),
  dots([-52, -26, 0, 26, 52].map(x => [x, -12, 1.6])),
  path('M -86 -40 C -92 -54 -100 -56 -104 -48', { passes: 2 }),
];
// The dragon: a tall neck curving up out of the bow with spines down its back, the head turned forward
// with an open mouth, teeth, an eye and a horn swept back.
const dragon = [
  path('M 86 -40 C 96 -60 88 -82 100 -98', { ...ACCENT, bold: true, passes: 2 }),                 // the neck's front
  path('M 78 -44 C 88 -64 78 -88 94 -104', { ...ACCENT, bold: true, passes: 2 }),                 // its back
  path('M 81 -54 L 74 -57 L 81 -61 M 80 -70 L 73 -74 L 81 -77 M 84 -86 L 78 -92 L 87 -94', { ...ACCENT, passes: 1 }),   // spines
  path('M 94 -104 C 98 -112 110 -112 118 -106 L 132 -104 L 128 -100 L 112 -100', { ...ACCENT, bold: true, passes: 2 }),  // skull, snout
  path('M 100 -98 L 112 -95 L 128 -93', { ...ACCENT, bold: true, passes: 2 }),                    // the open lower jaw
  path('M 114 -100 L 116 -97 L 119 -100 L 121 -97 L 124 -100', { ...ACCENT, passes: 1 }),         // teeth
  path('M 98 -108 L 88 -116 L 101 -112', { ...ACCENT, passes: 1 }),                               // horn
  dots([[106, -106, 1.8]], ACCENT),                                                                // eye
];
const longship = {
  w: W, h: H, seed: 7913, exit: [160, 57, 'front'],
  react: { kind: 'start', at: t => [158, 56, 'front'] },
  prims: [
    ...timeline(),
    ...coast(),
    // the village on the cliff: two huts
    ...place(hut(1), { x: 206, y: 89 }), ...place(hut(0.8), { x: 232, y: 88 }),
    ...sea(10, 150, 136, 30),
    // the thing the beat is about: the raiders, the dragon's head running at the shore
    ...place([...longshipBody, ...dragon], { x: 80, y: 132, s: 0.7 }),
  ],
};

// ---------- h04. 1066: on the hill one flag stands with a kite shield; the other flag lies fallen,
// and the crown rolls down the slope ----------
const kite = (o = {}) => [
  path('M -10 -16 Q 0 -20 10 -16 Q 10 4 0 20 Q -10 4 -10 -16 Z', { passes: 2, ...o }),
  line(0, -18, 0, 16, fine(o)), line(-9, -6, 9, -6, fine(o)),
];
const hastings = {
  w: W, h: H, seed: 10674, exit: [174, 29, 'mid'],
  react: { kind: 'tip', at: t => { const u = ease(clamp(t, 0, 1)); return [lerp(200, 230, u), lerp(100, 120, u), 'front']; } },
  prims: [
    ...timeline(),
    path('M 10 134 C 60 128 90 72 140 68 C 190 66 220 118 250 132', { passes: 2, entry: true }),
    // the winners' flag at the top, a kite shield leaning on it
    line(140, 68, 140, 20, { passes: 2 }),
    path('M 140 22 L 174 29 L 140 38', { passes: 1 }),
    ...place(kite(), { x: 124, y: 60, rot: -0.15 }),
  ],
  // as she scrolls past, the losers' flag (the same shape as the winners') finishes falling flat on the
  // slope, and the thing the beat is about, the crown, rolls on down the hill
  moves: [{ at: t => {
    const u = ease(clamp(t, 0, 1));
    const a = lerp(0, -1.05, u), c = Math.cos(a), sn = Math.sin(a), bx = 80, by = 112;
    const R = (x, y) => [bx + (x - bx) * c - (y - by) * sn, by + (x - bx) * sn + (y - by) * c];
    const top = R(46, 84), p1 = R(47, 86), p2 = R(38, 106), p3 = R(56, 96);
    return [
      line(bx, by, top[0], top[1], { passes: 2 }),
      path(`M ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} L ${p3[0]} ${p3[1]}`, { passes: 1 }),
      ...place(crown(ACCENT), { x: lerp(200, 230, u), y: lerp(100, 120, u), rot: 0.5 + 1.3 * u, s: 0.95 }),
    ];
  } }],
};

// ---------- h05. 1215: the charter and its seal, and the crown right under it ----------
const charter = {
  w: W, h: H, seed: 12165, exit: [212, 14, 'mid'],
  react: { kind: 'nod', at: t => { const up = Math.sin(Math.PI * Math.min(1, clamp(t, 0, 1) / 0.7)); return [lerp(192, 168, up), lerp(114, 72, up), 'front']; } },
  prims: [
    ...timeline(),
    // the sheet, its rolled top and foot
    path('M 66 14 L 194 14', { passes: 2, entry: true }),
    ellipse(66, 18, 6, 5, fine()), ellipse(194, 18, 6, 5, fine()),
    path('M 70 20 L 70 82 M 190 20 L 190 82', { passes: 2 }),
    path('M 66 86 L 194 86', { passes: 2 }),
    // three ruled lines of writing (no words)
    ...[32, 46, 60].map((y, i) => path(`M 82 ${y} L ${178 - (i % 2) * 22} ${y}`, fine())),
    // the king under the law: the crown right under the sheet, big enough to read
    ...place(crown(), { x: 124, y: 118, s: 1.15 }),
  ],
  // the thing the beat is about: the seal that binds it. As she scrolls past it swings up, stamps the
  // charter's corner (leaving its mark there) and drops back to hang from its cord.
  moves: [{ at: t => {
    const u = clamp(t, 0, 1), up = Math.sin(Math.PI * Math.min(1, u / 0.7)), press = u > 0.32 ? 1 : 0;
    const x = lerp(192, 168, up), y = lerp(114, 72, up), r = 13 * (1 - 0.12 * up * (u > 0.3 && u < 0.42 ? 1 : 0));
    return [
      ...(press ? [ellipse(168, 72, 10, 10, { ...ACCENT, passes: 1, alpha: 0.75 }), hatch({ cx: 168, cy: 72, rx: 7, ry: 7 }, { ...ACCENT, gap: 3, alpha: 0.5 })] : []),
      line(178, 86, x - 4, y - 10, fine(ACCENT)),
      ellipse(x, y, r, r, { ...ACCENT, bold: true, passes: 2 }),
      hatch({ cx: x, cy: y, rx: r - 3, ry: r - 3 }, { ...ACCENT, gap: 2.4 }),
    ];
  } }],
};

export const HISTORY_ART_V2 = { rome_lands, rome_leaves, longship, hastings, charter };

/** The line camera's join: the stroke the line becomes as it arrives (marked entry), and where it
 *  leaves from (spec.exit: [u, v, layer]). */
export const entryOf = spec => spec.prims.find(p => p.entry);
/** A sketch's moving parts at t (0 at rest .. 1 scrolled past), as a spec to draw on top of the still one. */
export function movesAt(spec, t) {
  if (!spec.moves) return null;
  return { w: spec.w, h: spec.h, seed: spec.seed + 1, prims: spec.moves.flatMap(m => m.at(t)) };
}
