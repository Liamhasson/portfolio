// The six drawings of SAT class 3, "However, therefore" (js/lessons/sat-transitions.js), as data for
// js/pencil.js. Every transition is drawn as one of four arrows, tested before drawing (mock/arrows-test.html,
// two rounds, 18 Nov 2026):
//   same way  two arrows side by side, one from each idea, pointing the same way (nothing joins them:
//             a plain arrow from 1 into 2 read as "caused by")
//   turn      one arrow that climbs, then breaks sharply down into the second idea
//   result    a double arrow ⇒ from the first to the second (the only arrow that joins them)
//   zoom in   a big circle of things, one pulled out
// One orange thing per moment: always the arrow. The pencil draws each arrow as she passes.
import { line, path, ellipse, hatch, dots, fine, place } from '../pencil/kit.js';
import { write } from '../pencil/glyphs.js';

const ACCENT = { accent: true };
const ARROW = { ...ACCENT, bold: true, passes: 2 };
const W = 260, H = 200;

/** An arrowhead at (x, y) pointing along (dx, dy). */
function head(x, y, dx, dy, o = ARROW, s = 11) {
  const L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const p = (a, b) => `${Math.round((x - ux * s + a * uy * s * 0.6) * 10) / 10} ${Math.round((y - uy * s + b * ux * s * 0.6) * 10) / 10}`;
  return path(`M ${p(-1, 1)} L ${x} ${y} L ${p(1, -1)}`, o);
}
/** Same way: a straight arrow rising up and to the right. */
const rise = (x0, y0, x1, y1, o = ARROW) => [line(x0, y0, x1, y1, o), head(x1, y1, x1 - x0, y1 - y0, o)];
/** Turn: up to a peak, then sharply down. */
const turn = (x0, y0, px, py, x1, y1, o = ARROW) => [
  path(`M ${x0} ${y0} L ${px - 4} ${py + 4} Q ${px} ${py - 1} ${px + 4} ${py + 4} L ${x1} ${y1}`, o),
  head(x1, y1, x1 - px, y1 - py, o),
];
/** Result: a double arrow ⇒. */
const leads = (x0, x1, y, o = ARROW) => [
  line(x0, y - 5, x1 - 6, y - 5, o), line(x0, y + 5, x1 - 6, y + 5, o),
  path(`M ${x1 - 13} ${y - 14} L ${x1} ${y} L ${x1 - 13} ${y + 14}`, o),
];
/** A cross, struck through something. */
const cross = (x, y, r, o = { passes: 2 }) => [line(x - r, y - r, x + r, y + r, o), line(x + r, y - r, x - r, y + r, o)];

// ---------- s1. same way: bees pollinate crops; moreover, they make honey ----------
const tr_same = {
  w: W, h: H, seed: 2301,
  prims: [
    // a flower, the bee beside it
    line(62, 178, 64, 128, { passes: 2 }),
    path('M 63 152 Q 50 140 44 146 Q 52 156 63 152', fine()),
    ...[[0, -14], [13, -4], [8, 12], [-8, 12], [-13, -4]].map(([dx, dy]) => ellipse(64 + dx, 120 + dy, 8, 8, { passes: 1 })),
    ellipse(64, 120, 5, 5, { passes: 2 }),
    ellipse(100, 112, 11, 7, { passes: 2 }),
    hatch({ cx: 100, cy: 112, rx: 8, ry: 5 }, { gap: 3.2, alpha: 0.7 }),
    ellipse(96, 100, 6, 4, fine({ rot: -0.5 })), ellipse(105, 99, 6, 4, fine({ rot: 0.5 })),
    dots([[89, 111, 1.6]]),
    // a honey jar
    path('M 178 134 Q 174 134 174 142 L 176 176 Q 177 182 184 182 L 222 182 Q 229 182 230 176 L 232 142 Q 232 134 228 134 Z', { passes: 2 }),
    path('M 172 124 L 234 124 L 234 134 L 172 134 Z', { passes: 2 }),
    path('M 178 148 Q 203 156 228 148', fine()),
    path('M 196 151 Q 197 160 199 162', fine()),
    // the thing the moment is about: each fact with its own arrow, the same way
    ...rise(74, 92, 108, 50),
    ...rise(196, 112, 230, 70),
  ],
};

// ---------- s2. turn: the forecast promised sun; however, it rained ----------
const tr_turn = {
  w: W, h: H, seed: 2302,
  prims: [
    // the sun
    ellipse(48, 120, 18, 18, { passes: 2 }),
    ...Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return line(48 + Math.cos(a) * 24, 120 + Math.sin(a) * 24, 48 + Math.cos(a) * 32, 120 + Math.sin(a) * 32, fine()); }),
    // the cloud, raining
    path('M 180 132 Q 172 132 172 122 Q 172 110 186 112 Q 190 96 206 98 Q 220 94 226 108 Q 242 106 242 120 Q 242 132 230 132 Z', { passes: 2 }),
    ...[188, 202, 216, 230].flatMap(x => [line(x, 142, x - 4, 156, fine()), line(x - 6, 164, x - 10, 178, fine())]),
    // the thing the moment is about: one arrow that climbs, then breaks the other way
    ...turn(82, 108, 124, 46, 166, 112),
  ],
};

// ---------- s3. result: the bridge was cracked; therefore, the city closed it ----------
const tr_result = {
  w: W, h: H, seed: 2303,
  prims: [
    // an arch bridge over water, a crack through the deck
    line(10, 112, 116, 112, { passes: 2 }),
    line(10, 98, 116, 98, fine()),
    ...[22, 40, 84, 102].map(x => line(x, 98, x, 112, fine())),
    path('M 14 160 Q 63 96 112 160', { passes: 2 }),
    ...[[34, 133], [48, 122], [78, 122], [92, 133]].map(([x, y]) => line(x, 112, x, y, fine())),
    path('M 6 166 Q 20 160 34 166 Q 48 172 62 166 Q 76 160 90 166 Q 104 172 118 166', fine()),
    path('M 58 92 L 66 104 L 58 112 L 66 124', { passes: 2 }),
    // the barrier, and the closed sign above it
    path('M 174 132 L 246 132 L 246 146 L 174 146 Z', { passes: 2 }),
    ...[186, 202, 218, 234].map(x => line(x, 146, x + 10, 132, fine())),
    line(182, 146, 182, 178, { passes: 2 }), line(238, 146, 238, 178, { passes: 2 }),
    line(210, 132, 210, 112, { passes: 1 }),
    ellipse(210, 96, 16, 16, { passes: 2 }),
    ...cross(210, 96, 8, { passes: 1 }),
    // the thing the moment is about: the cause leads to the result
    ...leads(122, 166, 128),
  ],
};

// ---------- s4. zoom in: some animals use tools; for example, sea otters ----------
const tr_zoom = (() => {
  const bird = (x, y) => path(`M ${x - 7} ${y - 3} Q ${x - 3} ${y - 6} ${x} ${y} Q ${x + 3} ${y - 6} ${x + 7} ${y - 3}`, { passes: 1 });
  const fish = (x, y) => [ellipse(x, y, 8, 4, { passes: 1 }), path(`M ${x + 7} ${y} L ${x + 13} ${y - 4} L ${x + 13} ${y + 4} Z`, { passes: 1 })];
  return {
    w: W, h: H, seed: 2304,
    prims: [
      // the big idea: many animals, one gone from its place
      ellipse(68, 110, 54, 54, { passes: 2 }),
      bird(46, 82), bird(74, 72), ...fish(40, 124), ...fish(66, 144), bird(92, 130),
      ellipse(100, 96, 4, 4, ACCENT),
      // the one case: a sea otter on its back, a rock on its chest, a shell in its paws
      ...place([
            path('M 156 138 Q 168 132 180 138 Q 192 144 204 138 Q 216 132 228 138 Q 234 141 240 140', fine()),
      path('M 176 122 Q 204 106 236 116 Q 244 122 236 128 Q 204 136 176 128 Z', { passes: 2 }),
      ellipse(170, 120, 10, 9, { passes: 2 }),
      dots([[167, 118, 1.4], [174, 117, 1.4]]),
      path('M 164 112 Q 162 108 166 109 M 175 111 Q 177 107 179 110', fine()),
      ellipse(204, 112, 7, 5, { passes: 2 }),
      hatch({ cx: 204, cy: 112, rx: 5, ry: 3.5 }, { gap: 2.2, alpha: 0.7 }),
      path('M 190 106 L 186 96 M 190 106 L 191 95 M 190 106 L 196 97 Q 191 90 186 96', fine()),
      ], { x: 206 - 206 * 1.3, y: 122 - 122 * 1.3, s: 1.3 }),
      // the thing the moment is about: one pulled out of the big circle
      path('M 104 94 C 124 70 150 70 160 88', ARROW), head(162, 92, 0.4, 1),
    ],
  };
})();

// ---------- s5. the trap: two pluses go the same way, nothing turns ----------
const tr_trap = {
  w: W, h: H, seed: 2305,
  prims: [
    // the phone, its price tag going down
    path('M 30 82 Q 30 76 36 76 L 60 76 Q 66 76 66 82 L 66 142 Q 66 148 60 148 L 36 148 Q 30 148 30 142 Z', { passes: 2 }),
    line(44, 140, 52, 140, fine()),
    path('M 74 96 L 92 96 L 100 106 L 92 116 L 74 116 Z', { passes: 1 }), ellipse(78, 106, 1.6, 1.6, fine()),
    ...write('$', 82, 100, 12, fine()),
    line(90, 124, 90, 140, { passes: 1 }), path('M 85 134 L 90 141 L 95 134', { passes: 1 }),
    // the camera, a star for the better picture
    path('M 176 104 L 186 104 L 190 96 L 206 96 L 210 104 L 226 104 Q 230 104 230 108 L 230 138 Q 230 142 226 142 L 176 142 Q 172 142 172 138 L 172 108 Q 172 104 176 104 Z', { passes: 2 }),
    ellipse(201, 123, 11, 11, { passes: 2 }), ellipse(201, 123, 5, 5, fine()),
    path('M 160 84 L 163 91 L 170 91 L 164 95 L 167 102 L 160 98 L 153 102 L 156 95 L 150 91 L 157 91 Z', { passes: 1 }),
    // the wrong arrow, struck out: nothing turns here
    ...turn(106, 160, 126, 120, 146, 160, { passes: 1 }),
    ...cross(126, 142, 13),
    // the thing the moment is about: each plus with its own arrow, the same way
    ...rise(52, 66, 84, 28),
    ...rise(206, 86, 238, 48),
  ],
};

// ---------- s6. the method: cover the blank, name the arrow ----------
const tr_method = (() => {
  const cell = (cx, prims) => prims;
  return {
    w: W, h: H, seed: 2306,
    prims: [
      // a sentence, its blank covered
      ...[[22, 46, 70], [80, 46, 110], [196, 46, 238], [22, 66, 90], [100, 66, 150]].map(([x0, y, x1]) => line(x0, y, x1, y, fine())),
      path('M 120 32 L 188 32 L 188 56 L 120 56 Z', { passes: 2 }),
      hatch('M 122 34 L 186 34 L 186 54 L 122 54 Z', { gap: 3, alpha: 0.6 }),
      // the four arrows, side by side
      ...cell(0, [...rise(18, 160, 32, 136, { ...ACCENT, passes: 2 }), ...rise(38, 160, 52, 136, { ...ACCENT, passes: 2 })]),
      ...turn(76, 158, 94, 128, 112, 160, { ...ACCENT, passes: 2 }),
      ...leads(136, 180, 146, { ...ACCENT, passes: 2 }),
      ellipse(214, 146, 18, 18, { passes: 2 }), dots([[206, 140, 1.8], [214, 154, 1.8], [208, 152, 1.8]]),
      ellipse(222, 138, 3, 3, ACCENT),
      path('M 225 136 Q 238 124 248 128', { ...ACCENT, passes: 2 }), head(250, 129, 1, 0.3, { ...ACCENT, passes: 2 }, 8),
    ],
  };
})();

export const TRANSITIONS_ART = { tr_same, tr_turn, tr_result, tr_zoom, tr_trap, tr_method };
