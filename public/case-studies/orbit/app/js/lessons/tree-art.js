// The ten drawings of the class "How does a tree grow?" (SPEC-CLASS §4), as data for js/pencil.js,
// and the four of Go deeper (glucose, chloroplast, cellulose, heavy_water).
//
// Each is { w, h, seed, prims }: CSS px, (0, 0) top-left, never larger than 300 × 240.
// The primitives are written in the order a hand would draw them; the pencil then sorts them into phases:
// construction lines, main lines, detail, shade, and last the one orange thing the beat is about.
// No arrows and no numbers: direction is shown by the order things are drawn in and by drifting marks.
// The picture language is the same all the way through: light = rays, water = drops, air = dots.
import { guide, gring, line, path, poly, ellipse, hatch, tone, dots, fine, box, place, tf, arc, cubicAt, flow, drop } from '../pencil/kit.js';

const r2 = v => Math.round(v * 100) / 100;
const ACCENT = { accent: true };

/** The corners of the six-sided sugar ring, the same shape everywhere (beat 6, glucose, cellulose). */
const hexAt = (cx, cy, r) => Array.from({ length: 6 }, (_, i) => [r2(cx + Math.cos((i * Math.PI) / 3) * r), r2(cy + Math.sin((i * Math.PI) / 3) * r)]);
/** Its six sides, as separate strokes the way a hand goes round it. Tagged so tests can find the shape. */
const hexSides = (pts, o = {}) => pts.map((p, i) => line(...p, ...pts[(i + 1) % 6], { tag: 'ring6', ...o }));
/** Oxygen as the class draws it: a pair of small rings, drawn late and slowly. */
const o2 = (x, y, r, rot, o = {}) => place([ellipse(-r, 0, r, r, { passes: 1, ...o }), ellipse(r, 0, r, r, { passes: 1, ...o })], { x, y, rot }).map(p => ({ ...p, phase: 5, pace: 1.5 }));

/** A ray of light from (x0, y0) to (x1, y1): a few strokes with gaps, drawn in the direction it travels. */
function ray(x0, y0, x1, y1, parts = [0.52, 0.3, 0.18], gap = 5, o = {}) {
  const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
  const ink = L - gap * (parts.length - 1), out = [];
  let s = 0;
  for (const share of parts) {
    const e = s + ink * share;
    out.push(line(r2(x0 + ux * s), r2(y0 + uy * s), r2(x0 + ux * e), r2(y0 + uy * e), { passes: 1, over: [0, 0.8], ...o }));
    s = e + gap;
  }
  return out;
}

/**
 * A leaf around (0, 0): its base at the origin, its tip at (L, 0), widest a third of the way along.
 * `up` and `lo` are how far each side bulges. `veinStyle` and `ribStyle` are options for those strokes.
 */
function leaf({ L = 150, up = 40, lo = 37, veins = 5, shade = 'lo', stalk = true, veinStyle = fine(), ribStyle = {}, edge = {}, axis = [-0.12, 1.08], ring = true } = {}) {
  const top = [[0, 0], [L * 0.1, -up * 1.3], [L * 0.6, -up * 1.05], [L, 0]], bot = [[0, 0], [L * 0.13, lo * 1.3], [L * 0.62, lo * 1.02], [L, 0]];
  const d = ([, a, b, c]) => `C ${r2(a[0])} ${r2(a[1])} ${r2(b[0])} ${r2(b[1])} ${c[0]} ${c[1]}`, back = ([z, a, b]) => `C ${r2(b[0])} ${r2(b[1])} ${r2(a[0])} ${r2(a[1])} ${z[0]} ${z[1]}`;
  const ribY = x => -4 * 2 * (x / L) * (1 - x / L);
  const P = [
    guide(L * axis[0], 0, L * axis[1], 0),
    path(`M 0 0 ${d(top)}`, edge),
    path(`M 0 0 ${d(bot)}`, edge),
  ];
  if (ring) P.splice(1, 0, gring(L * 0.47, (lo - up) * 0.4, L * 0.54, (up + lo) * 0.5));
  if (stalk) P.push(path(`M 1 0 Q ${-L * 0.09} 1 ${-L * 0.2} ${-L * 0.05}`, { bold: true, ...edge }));
  P.push(poly(Array.from({ length: 13 }, (_, i) => [r2((L * i) / 12), r2(ribY((L * i) / 12))]), ribStyle));
  for (let i = 0; i < veins; i++) {
    const f = 0.12 + (0.6 * i) / Math.max(1, veins - 1), x = L * f, y = ribY(x);
    for (const side of [top, bot]) {   // each vein leaves the midrib and runs forward to just short of the edge
      const e = cubicAt(...side, Math.min(0.95, f * 0.72 + 0.36));
      const ex = x + (e.x - x) * 0.94, ey = y + (e.y - y) * 0.94;
      P.push(path(`M ${r2(x)} ${r2(y)} Q ${r2(x + (ex - x) * 0.38)} ${r2(y + (ey - y) * 0.6)} ${r2(ex)} ${r2(ey)}`, veinStyle));
    }
  }
  if (shade) P.push(hatch(`M 0 0 Q ${L / 2} -4 ${L} 0 ${back(shade === 'up' ? top : bot)} Z`, { gap: 4.2 }));
  return P;
}

/** A dial with a needle. `deg`: where the needle points (160 = at rest on the left, 20 = as far as it goes). */
function dial(cx, cy, r, deg, { hot = false, swing = false } = {}) {
  const at = (a, rr) => [r2(cx + Math.cos((a * Math.PI) / 180) * rr), r2(cy - Math.sin((a * Math.PI) / 180) * rr)];
  const P = [ellipse(cx, cy, r, r, { guides: 1.22 })];
  for (let i = 0; i <= 6; i++) { const a = 160 - (140 * i) / 6; P.push(line(...at(a, r * 0.7), ...at(a, r * 0.92), fine({ over: [0, 0.4] }))); }
  P.push(dots([[cx, cy, 1.1]]));
  if (swing) P.push(poly(arc(cx, cy, r * 0.5, 160, deg + 6, 14), fine({ accent: hot, alpha: 0.85 })));   // the needle's swing, traced
  P.push(line(...at(deg + 180, r * 0.16), ...at(deg, r * 0.82), { accent: hot, bold: true, passes: 2, over: [0, 0.6] }));
  return P;
}

/** A small scale seen from the front: a plate, a neck, a body with a dial. (cx, top) is the middle of the plate's top. */
function scale(cx, top, deg, { plate = 76, body = 80, deep = 44, r = 15, hot = false, swing = false } = {}) {
  const y0 = top + 13, y1 = y0 + deep, w0 = body * 0.74;
  return [
    box(cx - plate / 2, top, plate, 6),
    line(cx - 9, top + 6, cx - 10, y0, { passes: 1 }), line(cx + 9, top + 6, cx + 10, y0, { passes: 1 }),
    path(`M ${cx - w0 / 2} ${y0} L ${cx + w0 / 2} ${y0} M ${cx + w0 / 2} ${y0} L ${cx + body / 2} ${y1} M ${cx + body / 2} ${y1} L ${cx - body / 2} ${y1} M ${cx - body / 2} ${y1} L ${cx - w0 / 2} ${y0}`),
    ...dial(cx, y0 + deep * 0.53, r, deg, { hot, swing }),
    hatch(`M ${cx + w0 / 2 - 7} ${y0 + 2} L ${cx + w0 / 2 - 1} ${y0 + 2} L ${cx + body / 2 - 2} ${y1 - 2} L ${cx + body / 2 - 12} ${y1 - 2} Z`, { gap: 2.8 }),
  ];
}

// ---------- 1. seed: a seed beside a paperclip ----------

const seed = (() => {
  // the paperclip's wire: three straights and three turns, written flat and then turned
  const wire = [[34, 0], [103, 0], ...arc(103, 17, 17, 90, -90, 12), [15, 34], ...arc(15, 20.5, 13.5, -90, -270, 10), [92, 7], ...arc(92, 17.5, 10.5, 90, -90, 9), [40, 28]];
  const clip = { x: 26, y: 50, rot: -0.3, s: 1 };
  const at = tf(clip), pit = { x: 174, y: 74, rot: -0.22, s: 1.1 };
  return {
    w: 240, h: 106, seed: 101,
    prims: [
      guide(8, 88, 232, 88),
      guide(...at(-16, 17), ...at(136, 17)),
      guide(...at(-6, -1), ...at(128, -1)), guide(...at(-6, 35), ...at(128, 35)),
      ...place([poly(wire, { passes: 2, amp: 0.35 }), poly(wire.slice(0, 16), { passes: 1, alpha: 0.5 })], clip),
      tone({ cx: 90, cy: 88, rx: 64, ry: 4 }, { alpha: 1.3, angle: -0.1 }),
      hatch({ cx: 92, cy: 89, rx: 46, ry: 3 }, { gap: 3.4, alpha: 0.7 }),
      // the seed: a pip, pointed at one end and round at the other
      ...place([
        guide(-14, 2, 50, -3), gring(19, -1, 23, 16),
        path('M 0 0 C 6 -9 20 -15 30 -9 C 38 -4 38 8 29 11 C 19 14 6 8 0 0', { ...ACCENT, bold: true, passes: 2 }),
        path('M 13 -8 Q 23 -11 30 -5', fine(ACCENT)),
        hatch('M 4 3 C 14 6 28 5 35 -2 C 37 5 34 10 29 11 C 19 14 8 9 4 3 Z', { ...ACCENT, gap: 2.4 }),
      ], pit),
      tone({ cx: 196, cy: 88, rx: 25, ry: 3.2 }, { alpha: 1.3, angle: -0.1 }),
      hatch({ cx: 197, cy: 89, rx: 17, ry: 2.4 }, { gap: 3, alpha: 0.7 }),
    ],
  };
})();

// ---------- 2 and 10. the tree ----------

/** The tree around (0, 0) = the foot of its trunk on the ground; it stands about 216 tall. */
function treePrims({ person = true } = {}) {
  const C = [0, -142], RX = 97, RY = 67;
  const on = (deg, k = 1) => [r2(C[0] + Math.cos((deg * Math.PI) / 180) * RX * k), r2(C[1] + Math.sin((deg * Math.PI) / 180) * RY * k)];
  // the crown: bumps round an ellipse, from the right of the trunk, over the top, to its left
  const anchors = [66, 30, -6, -42, -78, -116, -150, -186, -220, -248], radii = [0.9, 1, 1.02, 0.97, 1.01, 1.03, 0.98, 1.02, 0.96, 0.9];
  const bumps = [];
  for (let i = 0; i + 1 < anchors.length; i++) {
    const [x0, y0] = on(anchors[i], radii[i]), [x1, y1] = on(anchors[i + 1], radii[i + 1]);
    const [cx, cy] = on((anchors[i] + anchors[i + 1]) / 2, ((radii[i] + radii[i + 1]) / 2) * 1.24);
    bumps.push(`M ${x0} ${y0} Q ${cx} ${cy} ${x1} ${y1}`);
  }
  const P = [
    guide(-126, 0, 136, 0),
    guide(0, -218, 0, 8),
    gring(C[0], C[1], RX * 1.02, RY * 1.02),
    gring(-44, -122, 46, 40), gring(46, -128, 46, 40), gring(2, -170, 48, 34),
    // trunk and the two limbs it splits into
    path('M -25 0 C -13 -12 -11 -42 -10 -72 C -10 -86 -16 -94 -32 -110'),
    path('M 27 0 C 14 -12 11 -42 11 -70 C 12 -86 20 -98 38 -114'),
    path('M -2 -86 C -8 -98 -14 -104 -22 -118 M 2 -86 C 6 -100 14 -108 26 -122', { passes: 1 }),
    path(bumps.join(' ')),
    path('M -62 -126 Q -38 -150 -12 -132 M 8 -150 Q 34 -172 60 -148 M -32 -168 Q -8 -186 22 -172 M 32 -110 Q 54 -124 72 -106 M -54 -98 Q -32 -112 -12 -100', fine()),
    path('M -118 1 L -30 0 M 32 0 L 126 1', { passes: 1 }),
    path('M -44 0 L -46 -5 M -52 0 L -55 -4 M 46 0 L 48 -5 M 60 0 L 63 -4 M -96 1 L -98 -3', fine()),
  ];
  if (person) P.push(
    ellipse(96, -18.5, 2.7, 2.7, { passes: 1 }),
    path('M 96 -15.5 L 96 -7 M 96 -7 L 93 0 M 96 -7 L 99 0 M 96 -13.5 L 92 -8 M 96 -13.5 L 100 -9', { passes: 1, over: 0.3 }),
  );
  P.push(
    // shade: the crown's underside and right, the ground under it
    hatch('M 30 -82 Q 80 -84 97 -130 Q 72 -100 30 -98 Z', { gap: 3.4 }),
    hatch('M -86 -106 Q -62 -78 -20 -80 Q -52 -90 -72 -114 Z', { gap: 3.6 }),
    hatch('M -60 -124 Q -38 -144 -14 -130 Q -36 -130 -52 -116 Z', { gap: 3.2, alpha: 0.8 }),
    hatch('M 10 -148 Q 34 -168 58 -146 Q 34 -152 16 -140 Z', { gap: 3.2, alpha: 0.8 }),
    tone('M -84 -104 Q 0 -62 90 -112 Q 60 -122 26 -112 L 0 -96 L -24 -110 Q -56 -118 -84 -104 Z', { alpha: 0.8 }),
    tone({ cx: 12, cy: 4, rx: 76, ry: 4 }, { alpha: 1.2, angle: -0.1 }),
    // the wood: the one orange thing
    hatch('M -22 -2 C -11 -14 -9 -42 -8 -72 C -8 -82 -12 -90 -22 -102 L -6 -96 L 0 -84 L 8 -98 L 26 -108 C 14 -94 10 -84 9 -70 C 9 -42 12 -14 24 -2 Z', { ...ACCENT, gap: 2.6 }),
  );
  return P;
}

const tree = { w: 280, h: 240, seed: 202, prims: place(treePrims(), { x: 132, y: 229 }) };

const tree_air = (() => {
  const s = 0.84, o = { x: 140, y: 229, s };
  // air flowing in from every side: each stream is one long stroke from outside that ends in a curl inside the
  // crown, with a few dots of air riding it, closer together as they go in
  const streams = [
    ['M 8 70 C 40 52 66 86 96 82 C 112 80 112 64 102 64 C 95 64 95 73 101 74', [[18, 65], [44, 67], [66, 78], [82, 82]]],
    ['M 6 136 C 36 148 60 116 90 118 C 106 119 108 134 98 135 C 91 135 91 127 97 126', [[16, 139], [40, 135], [60, 124], [76, 119]]],
    ['M 26 204 C 40 176 66 170 86 152 C 96 142 90 132 82 138', [[31, 195], [48, 178], [66, 167]]],
    ['M 272 66 C 240 50 214 84 186 80 C 170 78 170 62 180 62 C 187 62 187 71 181 72', [[262, 62], [238, 64], [216, 75], [200, 80]]],
    ['M 274 140 C 244 152 220 120 192 122 C 176 123 174 138 184 139 C 191 139 191 131 185 130', [[264, 143], [240, 139], [220, 128], [206, 123]]],
    ['M 256 206 C 242 178 216 172 196 154 C 186 144 192 134 200 140', [[251, 197], [234, 180], [216, 169]]],
    ['M 112 6 C 132 22 116 44 134 62 C 144 72 154 64 148 56', [[117, 12], [124, 30], [124, 46]]],
  ];
  const air = { ...ACCENT, passes: 1 };
  return {
    w: 280, h: 240, seed: 202,
    prims: [
      ...place(treePrims({ person: false }), o),
      ...streams.flatMap(([d, at]) => [path(d, air), dots(at.map(([x, y], i) => [x, y, 2.2 - i * 0.3]), ACCENT)]),
    ],
  };
})();

// ---------- 3. leaf_sun: light falling on a leaf ----------

const leaf_sun = (() => {
  const sun = [50, 42], R = 20;
  const L = { x: 240, y: 142, rot: Math.PI + 0.1, s: 1.1 };
  // a beam: three rays side by side, from the sun down onto the leaf's face
  const ux = 0.8, uy = 0.6, rays = [[-15, 118], [0, 100], [15, 78]].flatMap(([off, len]) => {
    const x = sun[0] + ux * (R + 12) - uy * off, y = sun[1] + uy * (R + 12) + ux * off;
    return ray(x, y, x + ux * len, y + uy * len, [0.46, 0.32, 0.22], 7, { ...ACCENT, bold: true });
  });
  const ticks = [100, 142, 184, 226, 268, 310, 352].map(a => {
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
    return line(r2(sun[0] + c * (R + 6)), r2(sun[1] + s * (R + 6)), r2(sun[0] + c * (R + 13)), r2(sun[1] + s * (R + 13)), { passes: 1, over: [0, 0.6] });
  });
  return {
    w: 280, h: 200, seed: 303,
    prims: [
      ellipse(sun[0], sun[1], R, R, { guides: true, passes: 2 }),
      ...ticks,
      ...place(leaf({ shade: 'up' }), L),
      ...rays,
    ],
  };
})();

// ---------- 4. roots_water: roots pulling water up the trunk ----------

const roots_water = (() => {
  const wet = { ...ACCENT, passes: 1, over: [0, 0.5] };
  const up = (x0, y0, x1, y1, n, len = 8) => {   // short strokes climbing from (x0, y0) to (x1, y1)
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, out = [];
    for (let i = 0; i < n; i++) { const s = (L - len) * (n > 1 ? i / (n - 1) : 0); out.push(line(r2(x0 + ux * s), r2(y0 + uy * s), r2(x0 + ux * (s + len)), r2(y0 + uy * (s + len)), { ...wet, bold: true })); }
    return out;
  };
  return {
    w: 260, h: 220, seed: 404,
    prims: [
      guide(6, 76, 254, 76),
      guide(130, 6, 130, 212),
      // the trunk's foot, cut off at the top
      path('M 108 9 C 109 40 106 60 92 76 M 152 9 C 151 40 154 60 170 76'),
      path('M 105 12 Q 118 5 130 11 Q 142 17 155 9', fine()),
      path('M 121 22 Q 119 42 117 62 M 139 18 Q 141 38 143 58 M 130 34 Q 131 46 129 60', fine({ alpha: 0.7 })),
      path('M 10 77 L 92 76 M 170 76 L 250 77', { passes: 1 }),
      // the big roots: each two lines closing to a point, then running on as a hair
      path('M 92 76 C 74 84 56 92 30 118 M 104 85 C 86 93 64 101 30 118'),
      path('M 170 76 C 188 84 208 94 232 116 M 158 85 C 176 93 200 103 232 116'),
      path('M 121 86 C 122 120 125 160 128 202 M 140 86 C 137 120 132 160 128 202'),
      path('M 104 85 Q 113 92 121 86 M 140 86 Q 149 92 158 85', { passes: 1 }),
      path('M 30 118 Q 18 130 12 148 M 232 116 Q 244 128 248 146', { passes: 1 }),
      path('M 64 98 Q 58 130 40 160 M 54 134 Q 66 150 70 172 M 196 100 Q 204 132 222 162 M 207 134 Q 196 152 190 176', { passes: 1 }),
      path('M 124 130 Q 104 146 92 170 M 135 142 Q 152 154 164 178 M 127 174 Q 114 186 106 198 M 80 92 Q 84 112 78 132 M 180 92 Q 178 114 184 134', { passes: 1 }),
      path('M 40 160 L 34 168 M 40 160 L 44 169 M 70 172 L 66 181 M 92 170 L 86 178 M 164 178 L 170 186 M 222 162 L 228 170 M 222 162 L 217 171 M 190 176 L 186 185 M 12 148 L 9 157 M 248 146 L 251 155', fine()),
      // the soil
      hatch('M 12 80 L 82 80 L 72 90 L 12 90 Z', { gap: 5, alpha: 0.8 }),
      hatch('M 178 80 L 248 80 L 248 90 L 188 90 Z', { gap: 5, alpha: 0.8 }),
      ellipse(42, 100, 5, 3, fine()), ellipse(214, 192, 6, 4, fine()), ellipse(84, 204, 4.5, 3, fine()), ellipse(230, 96, 4, 2.6, fine()),
      dots([[24, 132], [78, 122], [150, 112], [176, 140], [240, 196], [20, 196], [150, 206], [204, 112], [58, 110], [110, 150], [228, 140]], { r: 0.9, alpha: 0.7 }),
      // the water: drops in the soil by the root tips, then short strokes climbing the roots and the trunk
      ...drop(27, 180, 1.35, ACCENT), ...drop(74, 194, 1.2, ACCENT), ...drop(100, 186, 1, ACCENT),
      ...drop(168, 198, 1.1, ACCENT), ...drop(198, 196, 1.2, ACCENT), ...drop(236, 182, 1.35, ACCENT),
      ...up(128, 194, 131, 96, 6), ...up(44, 110, 96, 84, 3), ...up(218, 108, 164, 84, 3),
      ...up(122, 72, 121, 16, 4, 9), ...up(139, 78, 139, 14, 4, 9),
    ],
  };
})();

// ---------- 5. leaf_air: the underside of a leaf, its pores, air drifting in ----------

const leaf_air = (() => {
  const L = { x: 28, y: 186, rot: -0.5, s: 0.62 }, at = tf(L);
  const spot = at(78, 12), Z = [194, 92], ZR = 74;
  // the two lines from the spot on the leaf to the big circle: a closer look
  const link = sign => {
    const a = Math.atan2(Z[1] - spot[1], Z[0] - spot[0]) + sign * 1.45;
    return line(r2(spot[0] + Math.cos(a) * 9), r2(spot[1] + Math.sin(a) * 9), r2(Z[0] + Math.cos(a) * ZR), r2(Z[1] + Math.sin(a) * ZR), fine({ alpha: 0.75, over: [0, 0.5] }));
  };
  // a pore: two bean-shaped cells with a slit between them
  const pore = (x, y, rot, s = 1) => place([
    ellipse(0, 0, 17, 10, { passes: 2 }),
    ellipse(0, 0, 8.5, 3.2, { passes: 2, bold: true }),
    path('M -17 0 L -8.5 0 M 8.5 0 L 17 0', fine()),
    hatch({ cx: 0, cy: 0, rx: 8, ry: 2.8 }, { gap: 1.8 }),
  ], { x, y, rot, s });
  const P1 = [166, 66], P2 = [218, 106], P3 = [164, 128], AIR = { r0: 2.4, r1: 1.5, tail: 6 };
  return {
    w: 280, h: 200, seed: 505,
    prims: [
      ...place(leaf({ shade: 'lo', veins: 4, veinStyle: { passes: 1 } }), L),
      ellipse(spot[0], spot[1], 9, 9, { passes: 1 }),
      link(1), link(-1),
      guide(Z[0] - ZR - 12, Z[1], Z[0] + ZR + 9, Z[1]), guide(Z[0], Z[1] - ZR - 9, Z[0], Z[1] + ZR + 12),
      ellipse(Z[0], Z[1], ZR, ZR, { passes: 2 }),
      ...pore(...P1, -0.3), ...pore(...P2, 0.3, 1.05), ...pore(...P3, 0.1, 0.95),
      // the leaf's skin between the pores
      path('M 128 100 Q 146 92 160 100 Q 174 108 190 98 M 196 58 Q 212 66 232 60 M 190 140 Q 206 134 222 144 Q 236 150 250 138 M 138 46 Q 148 38 164 40 M 236 84 Q 246 88 262 82', fine({ alpha: 0.6 })),
      tone({ cx: Z[0], cy: Z[1], rx: ZR - 3, ry: ZR - 3 }, { alpha: 0.7 }),
      // air: dots drifting in from all round, closing in on the slits
      ...flow([112, 22], [146, 24], [164, 63], 7, ACCENT, AIR), ...flow([270, 50], [256, 82], [222, 104], 7, ACCENT, AIR), ...flow([214, 180], [200, 150], [168, 130], 7, ACCENT, AIR),
      dots([[134, 128, 1.7], [230, 28, 1.7], [250, 150, 1.7], [186, 16, 1.6]], ACCENT),
    ],
  };
})();

// ---------- 6. sugar: light joins water and air into sugar; oxygen leaves ----------

const sugar = (() => {
  const L = { x: 54, y: 128, rot: -0.04, s: 1.4 };
  const C = [146, 124], HR = 26;
  const hex = hexAt(C[0], C[1], HR);
  const sides = hexSides(hex, { ...ACCENT, bold: true, passes: 2, over: [0.5, 2.5] });
  const stub = (i, len) => { const [x, y] = hex[i], ux = (x - C[0]) / HR, uy = (y - C[1]) / HR; return [r2(x + ux * len), r2(y + uy * len)]; };
  const ends = [stub(5, 15), stub(0, 13), stub(2, 13)];
  const pair = (x, y, r, rot) => place([ellipse(-r, 0, r, r, { passes: 1 }), ellipse(r, 0, r, r, { passes: 1 })], { x, y, rot }).map(p => ({ ...p, phase: 5, pace: 1.5 }));
  const faint = fine({ alpha: 0.5 });
  return {
    w: 300, h: 220, seed: 606,
    prims: [
      // the leaf, seen flat: the room it all happens in
      ...place(leaf({ up: 52, lo: 48, veins: 4, shade: null, ring: false, veinStyle: faint, ribStyle: { ...faint, passes: 1 } }), L),
      gring(C[0], C[1], HR + 1, HR + 1), guide(C[0] - 40, C[1], C[0] + 40, C[1]), guide(C[0], C[1] - 38, C[0], C[1] + 38),
      // in: light from above, water up the stalk, air from below
      ...ray(74, 22, 119, 92, [0.46, 0.32, 0.22], 7), ...ray(92, 12, 133, 76, [0.46, 0.32, 0.22], 7), ...ray(110, 6, 148, 66, [0.46, 0.32, 0.22], 7),
      ...drop(30, 122, 1.2, {}, -1.75), ...drop(65, 117, 1.35, {}, -1.65), ...drop(100, 114, 1.5, {}, -1.6),
      ...flow([96, 212], [112, 190], [134, 158], 7, {}, { r0: 2, r1: 1.2, tail: 5 }), ...flow([178, 212], [172, 190], [158, 160], 6, {}, { r0: 2, r1: 1.2, tail: 5 }),
      // joined: a ring of six, the shape of a sugar
      ...sides,
      ...[5, 0, 2].map((i, k) => line(...hex[i], ...ends[k], { ...ACCENT, passes: 1, over: [0, 0.5] })),
      dots([...hex.map(([x, y]) => [x, y, 2.3]), ...ends.map(([x, y]) => [x, y, 2.3])], ACCENT),
      hatch(hex, { ...ACCENT, gap: 4.5, alpha: 0.55 }),
      // out: oxygen, in pairs, leaving the leaf
      ...pair(196, 96, 3.2, -0.6), ...pair(220, 72, 3.5, 0.3), ...pair(247, 48, 3.8, -0.4), ...pair(274, 24, 4.1, 0.5),
    ],
  };
})();

// ---------- 7. pot_scale: a willow in a pot on a scale ----------

const pot_scale = (() => {
  // the willow: a few branches up and out, and from them long thin shoots that arch over and hang
  const dome = x => 16 + ((x - 131) / 56) ** 2 * 34;
  const hang = [[78, 98], [88, 112], [98, 84], [107, 104], [117, 74], [125, 92], [137, 88], [146, 72], [155, 106], [164, 86], [174, 110], [184, 96]];
  const shoots = hang.map(([x, end]) => {
    const dir = x < 131 ? -1 : 1, y = dome(x), reach = 6 + Math.abs(x - 131) * 0.16;
    return [[r2(x - dir * reach * 1.6), r2(y + 20)], [r2(x - dir * reach * 0.7), r2(y - 6)], [r2(x + dir * 2), r2(y + 12)], [r2(x + dir * 1), end]];
  });
  const leaves = shoots.flatMap((sh, si) => Array.from({ length: 5 }, (_, i) => {
    const c = cubicAt(...sh, 0.5 + i * 0.115), side = (i + si) % 2 ? 1 : -1;
    const a = Math.atan2(c.dy, c.dx) + side * 0.5;
    return line(r2(c.x), r2(c.y), r2(c.x + Math.cos(a) * 5.5), r2(c.y + Math.sin(a) * 5.5), fine({ over: [0, 0.4] }));
  }));
  const top = 160;
  return {
    w: 260, h: 220, seed: 707,
    prims: [
      guide(130, 6, 130, 214), guide(40, 217, 220, 217),
      gring(131, 62, 60, 52),
      // the scale
      ...scale(130, top, 34, { plate: 148, body: 132, deep: 41, r: 17, hot: true, swing: true }),
      // the pot, full of soil
      box(96, top - 43, 68, 8), path(`M 100 ${top - 35} L 108 ${top - 1} M 160 ${top - 35} L 152 ${top - 1}`),
      path(`M 100 ${top - 43} Q 130 ${top - 53} 160 ${top - 43}`, { passes: 1 }),
      hatch(`M 100 ${top - 43} Q 130 ${top - 53} 160 ${top - 43} Z`, { gap: 2.2 }), hatch(`M 100 ${top - 43} Q 130 ${top - 53} 160 ${top - 43} Z`, { gap: 3, angle: 0.6, alpha: 0.8 }),
      hatch(`M 146 ${top - 34} L 159 ${top - 34} L 152 ${top - 2} L 142 ${top - 2} Z`, { gap: 3 }),
      // trunk and branches
      path('M 127 114 C 126 102 128 90 127 80 M 133 114 C 133 102 133 90 133 80'),
      path('M 127 82 C 122 66 110 52 94 46 M 129 80 C 127 62 122 46 116 36 M 132 80 C 134 60 140 44 147 34 M 133 82 C 140 66 154 54 170 48', { passes: 1 }),
      ...shoots.map(sh => path(`M ${sh[0]} C ${sh[1]} ${sh[2]} ${sh[3]}`.replace(/,/g, ' '), { passes: 1 })),
      ...leaves,
    ],
  };
})();

// ---------- 8. weigh_three: light, water, air, each weighed ----------

const weigh_three = (() => {
  const top = 124, sun = [22, 24];
  const rays = [[30, top - 3], [50, top - 3], [70, top - 3]].flatMap(([x, y]) => {
    const d = Math.hypot(x - sun[0], y - sun[1]), ux = (x - sun[0]) / d, uy = (y - sun[1]) / d;
    return ray(sun[0] + ux * 17, sun[1] + uy * 17, x, y, [0.5, 0.3, 0.2], 6, { ...ACCENT, bold: true });
  });
  const sunTicks = [100, 150, 200, 250, 300, 350].map(a => {
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
    return line(r2(sun[0] + c * 12.5), r2(sun[1] + s * 12.5), r2(sun[0] + c * 17), r2(sun[1] + s * 17), fine({ over: [0, 0.4] }));
  });
  return {
    w: 300, h: 200, seed: 808,
    prims: [
      guide(6, 182, 294, 182), guide(8, top, 292, top),
      ...scale(52, top, 160, { hot: true }), ...scale(150, top, 48), ...scale(248, top, 136),
      // light: nothing on the plate but the light itself
      ellipse(sun[0], sun[1], 9, 9, { passes: 2 }), ...sunTicks,
      // water: a glass of it
      path('M 132 70 L 137 123 M 168 70 L 163 123'), path('M 137 123 L 163 123', { passes: 1 }),
      ellipse(150, 70, 18, 4, { passes: 1 }), ellipse(150, 88, 16, 3.4, fine()),
      hatch('M 134.5 89 L 165.5 89 L 162.5 122 L 137.5 122 Z', { gap: 3 }),
      ...drop(150, 48, 1.2),
      // air: a jar of it, lid on
      path('M 230 80 L 230 118 Q 230 123 235 123 M 266 80 L 266 118 Q 266 123 261 123'), path('M 235 123 L 261 123', { passes: 1 }),
      path('M 230 80 Q 231 74 236 73 M 266 80 Q 265 74 260 73', { passes: 1 }),
      box(234, 65, 28, 8),
      dots([[240, 88, 1.5], [254, 84, 1.5], [247, 96, 1.5], [258, 100, 1.5], [238, 104, 1.5], [250, 110, 1.5], [242, 116, 1.5], [259, 114, 1.5]]),
      ...rays,
    ],
  };
})();

// ---------- 9. log_fire: a log burning, smoke rising, a small heap of ash ----------

const log_fire = (() => {
  const smoke = o => ({ layer: 'line', passes: 1, alpha: 0.72, tag: 'smoke', phase: 5, pace: 1.5, ...o });
  return {
    w: 280, h: 220, seed: 909,
    prims: [
      guide(10, 208, 272, 208),
      guide(40, 191, 236, 173),
      gring(70, 188, 9, 19, -0.09),
      // the log: its cut end with rings, its length, its far end
      ellipse(70, 188, 8, 18, { rot: -0.09, passes: 2 }),
      path('M 69 170 L 200.5 158 M 72 206 L 203.5 194'),
      path('M 200.5 158 C 211 160 214 191 203.5 194', { passes: 2 }),
      ellipse(70, 188, 5, 11.5, fine({ rot: -0.09 })), ellipse(70, 188, 2.2, 5, fine({ rot: -0.09 })),
      path('M 71 188 L 76 179', fine()),
      path('M 90 175 L 124 172 M 136 185 L 180 181 M 98 197 L 150 192 M 162 167 L 190 164 M 168 190 L 196 187', fine()),
      ellipse(152, 178, 5, 3, fine()),
      hatch('M 84 196 L 206 184 L 205 193 L 78 205 Z', { gap: 3 }),
      hatch('M 108 167.5 L 180 161 L 181 169 L 110 176 Z', { gap: 2.4, angle: 0.5 }),
      tone({ cx: 138, cy: 210, rx: 86, ry: 4 }, { alpha: 1.2, angle: -0.1 }),
      // the heap of ash: small
      path('M 222 207 Q 240 189 263 207', { passes: 2 }), path('M 218 208 L 268 208', { passes: 1 }),
      dots([[234, 202, 0.7], [242, 198, 0.7], [250, 202, 0.7], [240, 204, 0.6], [247, 205, 0.6], [256, 205, 0.6], [229, 205, 0.6]]),
      hatch('M 244 196 Q 256 199 262 207 L 246 207 Z', { gap: 2.6 }),
      // the fire
      path('M 120 167 C 110 148 128 136 130 120 C 131 110 136 102 142 90 C 144 104 158 116 158 134 C 158 146 166 152 164 163', { ...ACCENT, bold: true, passes: 2 }),
      path('M 102 168 C 96 156 104 146 108 134 C 112 144 119 150 119 162', { ...ACCENT, passes: 2 }),
      path('M 165 163 C 173 152 171 140 177 126 C 181 138 191 146 185 161', { ...ACCENT, passes: 2 }),
      path('M 134 164 C 128 150 140 142 142 126 C 146 138 152 148 148 162', { ...ACCENT, passes: 1 }),
      hatch('M 134 164 C 128 150 140 142 142 126 C 146 138 152 148 148 162 Z', { ...ACCENT, gap: 3 }),
      // the smoke: rubbed in, then a few loose lines up through it, wider as it goes
      tone('M 142 86 C 126 76 118 62 122 48 C 108 44 100 30 108 20 C 114 8 132 6 142 14 C 150 4 172 4 180 14 C 196 12 204 28 194 38 C 190 52 176 56 168 56 C 166 70 156 80 142 86 Z', { tag: 'smoke', phase: 5, alpha: 0.5 }),
      path('M 143 86 C 128 70 154 58 140 40 C 130 26 148 18 142 8', smoke()),
      path('M 152 80 C 166 68 150 56 164 44 C 176 34 166 22 178 12', smoke({ alpha: 0.6 })),
      path('M 132 76 C 120 66 130 56 120 46 C 112 38 118 28 110 20', smoke({ alpha: 0.6 })),
      path('M 172 52 C 182 44 180 34 192 28 M 122 34 C 114 28 118 18 110 12', smoke({ layer: 'detail', alpha: 0.9 })),
      ellipse(126, 22, 5, 4, smoke({ layer: 'detail', turns: 0.8 })), ellipse(160, 24, 5.5, 4.4, smoke({ layer: 'detail', turns: 0.8 })), ellipse(186, 16, 4.5, 3.6, smoke({ layer: 'detail', turns: 0.8 })),
      dots([[106, 40], [182, 44], [98, 14], [150, 10], [200, 22], [134, 12]], { r: 1.3, tag: 'smoke', phase: 5, alpha: 0.9 }),
    ],
  };
})();


// ====================== Go deeper ======================

// ---------- D1. glucose: the sugar from beat 6, looked at closer: a ring of six ----------

const glucose = (() => {
  const L = { x: 38, y: 160, rot: -0.3, s: 0.56 }, at = tf(L);
  const small = at(74, 4), C = [204, 100], R = 46, Z = R + 8;
  const ring = hexAt(C[0], C[1], R), tiny = hexAt(small[0], small[1], 8);
  const stub = (i, len) => { const [x, y] = ring[i], ux = (x - C[0]) / R, uy = (y - C[1]) / R; return [r2(x + ux * len), r2(y + uy * len)]; };
  const ends = [stub(0, 18), stub(2, 16), stub(4, 16)];
  // the two lines from the little ring in the leaf to the big one: a closer look
  const link = sign => {
    const a = Math.atan2(C[1] - small[1], C[0] - small[0]) + sign * 1.45;
    return line(r2(small[0] + Math.cos(a) * 13), r2(small[1] + Math.sin(a) * 13), r2(C[0] + Math.cos(a) * Z), r2(C[1] + Math.sin(a) * Z), fine({ alpha: 0.75, over: [0, 0.5] }));
  };
  const faint = fine({ alpha: 0.55 });
  return {
    w: 300, h: 220, seed: 1101,
    prims: [
      guide(C[0] - Z - 10, C[1], C[0] + Z + 10, C[1]), guide(C[0], C[1] - Z - 8, C[0], C[1] + Z + 8),
      gring(C[0], C[1], Z, Z),
      // beat 6's leaf, small, with its sugar
      ...place(leaf({ up: 46, lo: 42, veins: 3, shade: null, ring: false, veinStyle: faint, ribStyle: { ...faint, passes: 1 } }), L),
      ...hexSides(tiny, { passes: 1, over: [0, 0.6] }),
      ellipse(small[0], small[1], 13, 13, { passes: 1 }),
      link(1), link(-1),
      tone({ cx: C[0], cy: C[1], rx: Z - 3, ry: Z - 3 }, { alpha: 0.5 }),
      // the ring itself, bold, with its corners and the arms that stick out
      ...hexSides(ring, { ...ACCENT, bold: true, passes: 2, over: [0.5, 2.5] }),
      ...[0, 2, 4].map((i, k) => line(...ring[i], ...ends[k], { ...ACCENT, passes: 1, over: [0, 0.5] })),
      dots([...ring.map(([x, y]) => [x, y, 3]), ...ends.map(([x, y]) => [x, y, 2.6])], ACCENT),
      hatch(ring, { ...ACCENT, gap: 5, alpha: 0.5 }),
    ],
  };
})();

// ---------- D2. chloroplast: one leaf cell, light falling on the small green parts inside it ----------

const chloroplast = (() => {
  const X0 = 62, Y0 = 56, X1 = 284, Y1 = 220, K = 24;   // the cell, a rounded box
  const wall = (i, o) => path(`M ${X0 + K + i} ${Y0 + i} L ${X1 - K - i} ${Y0 + i} Q ${X1 - i} ${Y0 + i} ${X1 - i} ${Y0 + K + i} L ${X1 - i} ${Y1 - K - i} Q ${X1 - i} ${Y1 - i} ${X1 - K - i} ${Y1 - i} L ${X0 + K + i} ${Y1 - i} Q ${X0 + i} ${Y1 - i} ${X0 + i} ${Y1 - K - i} L ${X0 + i} ${Y0 + K + i} Q ${X0 + i} ${Y0 + i} ${X0 + K + i} ${Y0 + i}`, o);
  // a chloroplast: a long bean, with the stacks inside it that catch the light
  const plast = (x, y, rot, s = 1) => place([
    ellipse(0, 0, 17, 8, { ...ACCENT, bold: true, passes: 2 }),
    path('M -9 -3 L -3 -3 M -10 0 L -3 0 M -9 3 L -3 3 M 3 -3 L 9 -3 M 3 0 L 10 0 M 3 3 L 9 3', { layer: 'detail', passes: 1 }),
    hatch({ cx: 0, cy: 0, rx: 15, ry: 6 }, { ...ACCENT, gap: 4, alpha: 0.4 }),
  ], { x, y, rot, s });
  return {
    w: 300, h: 230, seed: 1202,
    prims: [
      guide(X0 - 12, Y0, X1 + 8, Y0), guide(X0, Y0 - 10, X0, Y1 + 6),
      // the cell's wall, gone round twice, and the walls of the cells next to it
      wall(0, { passes: 2 }), wall(5, fine({ alpha: 0.8 })),
      path(`M ${X0} 128 L 18 134 M ${X0} 196 L 16 204 M 150 ${Y0} L 158 22`, { passes: 1 }),
      // the nucleus
      ellipse(236, 178, 21, 16, { passes: 2 }), dots([[240, 175, 3]]),
      tone({ cx: 236, cy: 178, rx: 18, ry: 13 }, { alpha: 0.8 }),
      // light from above, falling into the cell
      ...ray(12, 8, 80, 78, [0.46, 0.32, 0.22], 7), ...ray(42, 4, 128, 62, [0.46, 0.32, 0.22], 7), ...ray(86, 4, 186, 70, [0.46, 0.32, 0.22], 7),
      // the chloroplasts
      ...plast(98, 94, 0.35), ...plast(150, 82, -0.15), ...plast(206, 92, 0.2), ...plast(258, 104, -0.45, 0.9),
      ...plast(112, 150, -0.3), ...plast(166, 138, 0.25), ...plast(116, 196, 0.1, 0.95), ...plast(178, 192, -0.2, 0.9),
    ],
  };
})();

// ---------- D4. cellulose: glucose rings linked into a chain, chains packed side by side as fibres ----------

const cellulose = (() => {
  const r = 16, xs = [44, 97, 150, 203, 256], ys = [56, 63, 56, 63, 56];
  const rings = xs.map((x, i) => hexAt(x, ys[i], r));
  const links = rings.slice(0, -1).map((h, i) => line(...h[0], ...rings[i + 1][3], { ...ACCENT, bold: true, passes: 2, over: [0, 1] }));
  // the fibres: chains lying side by side, a little wavy, frayed at one end
  const fibres = Array.from({ length: 6 }, (_, i) => {
    const y = 148 + i * 10, w = i % 2 ? 2.2 : -2.2;
    return path(`M 28 ${y} C 90 ${r2(y + w)} 150 ${r2(y - w)} 214 ${y} C 236 ${r2(y + w * 0.5)} 252 ${y} 262 ${r2(y + (i - 3) * 1.6)}`, { passes: 1, over: [0, 0.6] });
  });
  return {
    w: 300, h: 230, seed: 1303,
    prims: [
      guide(10, 60, 290, 60), guide(18, 140, 282, 140), guide(18, 208, 282, 208),
      // fibres first, in graphite, with their shade
      ...fibres,
      path('M 28 148 L 28 198', { passes: 2 }),
      hatch('M 30 150 L 150 150 L 150 196 L 30 196 Z', { gap: 6, alpha: 0.55 }),
      // a closer look: from the bundle up to one chain
      line(40, 140, 30, 88, fine({ alpha: 0.75, over: [0, 0.5] })), line(258, 140, 272, 88, fine({ alpha: 0.75, over: [0, 0.5] })),
      ...rings.map(h => hatch(h, { gap: 4, alpha: 0.5 })),
      // the chain: the same rings as the sugar, joined corner to corner, running on past both ends
      ...rings.flatMap(h => hexSides(h, { ...ACCENT, passes: 1, over: [0.5, 1.5] })),
      ...links,
      line(...rings[0][3], 14, ys[0], { ...ACCENT, passes: 1 }), line(...rings[4][0], 286, ys[4], { ...ACCENT, passes: 1 }),
      dots(rings.flatMap(h => h.map(([x, y]) => [x, y, 1.8])), { phase: 5 }),
    ],
  };
})();

// ---------- Qd2 wrong. heavy_water: two flasks; the marked oxygen of the water is the oxygen that comes out ----------

const heavy_water = (() => {
  const flask = cx => path(`M ${cx - 13} 72 L ${cx - 13} 112 L ${cx - 55} 206 Q ${cx - 56} 213 ${cx - 48} 213 L ${cx + 48} 213 Q ${cx + 56} 213 ${cx + 55} 206 L ${cx + 13} 112 L ${cx + 13} 72`, { passes: 2 });
  const lip = cx => path(`M ${cx - 17} 70 L ${cx + 17} 70`, { passes: 1 });
  const water = cx => [
    path(`M ${cx - 30} 150 Q ${cx - 15} 147 ${cx} 150 Q ${cx + 15} 153 ${cx + 30} 150`, fine()),
    hatch(`M ${cx - 30} 151 L ${cx + 30} 151 L ${cx + 52} 208 L ${cx - 52} 208 Z`, { gap: 5.5, alpha: 0.45 }),
  ];
  const sprig = cx => place(leaf({ L: 60, up: 14, lo: 13, veins: 2, shade: null, ring: false, veinStyle: fine({ alpha: 0.6 }) }), { x: cx - 4, y: 208, rot: -1.45, s: 0.62 });
  const bubbles = cx => [ellipse(cx - 1, 166, 2.4, 2.4, fine()), ellipse(cx + 3, 158, 2, 2, fine())];
  const drops = (cx, o) => [...drop(cx - 32, 194, 0.8, o), ...drop(cx + 30, 196, 0.8, o), ...drop(cx + 16, 170, 0.72, o), ...drop(cx - 18, 172, 0.72, o)];
  const A = 78, B = 222, AIR = { r0: 2, r1: 1.4, tail: 5 };
  return {
    w: 300, h: 230, seed: 1404,
    prims: [
      guide(8, 215, 292, 215), guide(A, 60, A, 214), guide(B, 60, B, 214),
      flask(A), flask(B), lip(A), lip(B),
      ...water(A), ...water(B),
      ...sprig(A), ...sprig(B),
      ...bubbles(A), ...bubbles(B),
      // left: marked water, plain air in. Right: plain water, marked air in.
      ...drops(A, ACCENT), ...drops(B, {}),
      ...flow([10, 22], [40, 28], [A - 4, 96], 6, {}, AIR),
      ...flow([292, 22], [262, 28], [B + 4, 96], 6, ACCENT, AIR),
      // the oxygen that comes out: marked on the left, plain on the right
      ...o2(A + 8, 52, 3.4, -0.4, ACCENT), ...o2(A + 20, 32, 3.7, 0.3, ACCENT), ...o2(A + 34, 12, 4, -0.3, ACCENT),
      ...o2(B - 8, 52, 3.4, 0.4), ...o2(B - 20, 32, 3.7, -0.3), ...o2(B - 34, 12, 4, 0.3),
    ],
  };
})();

export const ART = { seed, tree, leaf_sun, roots_water, leaf_air, sugar, pot_scale, weigh_three, log_fire, tree_air, glucose, chloroplast, cellulose, heavy_water };
