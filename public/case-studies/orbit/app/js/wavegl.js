// wavegl.js: the distortion wave, drawn in WebGL over a picture of the page (see snap.js).
//
// A port of libraries.dev/waves (distortion-waves, MIT, by Jakub Antalik): its timeline, its shader
// and its progressive blur, for the "vertical" type. A soft front leaves the source at the bottom and
// grows up across the screen. Near the front the picture swells outward (a lens) and splits into
// colour; around it the picture blurs, more behind than ahead; colour rides on the front and stays on
// the screen's edges for a moment. Changed for Orbit: no hairline (no lines anywhere), no particles,
// Orbit's warm orange leads the palette, and nothing is revealed (the same screen, bent and let go).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const U = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function bezier(x1, y1, x2, y2) {
  const b = (t, p, q) => { const a = 1 - t; return 3 * a * a * t * p + 3 * a * t * t * q + t * t * t; };
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (b(m, x1, x2) < x) lo = m; else hi = m; } return b((lo + hi) / 2, y1, y2); };
}
const travelEase = bezier(0.22, 1, 0.36, 1), clearEase = bezier(0.42, 0, 0.58, 1);

// ---------- the style: the reference's vertical wave, growing with the streak ----------
const PALETTE = {
  colors: [[255, 167, 74], [126, 196, 255], [180, 40, 230], [235, 100, 160], [255, 176, 122], [154, 160, 255], [127, 217, 238]],
  ahead: [255, 122, 182], behind: [90, 190, 255],
};
export function waveStyle(level = 1) {
  const i = clamp(Math.round(level) || 1, 1, 3) - 1;
  return {
    level: i + 1,
    // travel: the reference's 2.28 s, slower for Orbit (Liam)
    anticipation: 0.5, travel: 3.0, linger: -0.35, rimFade: [2.6, 2.8, 3.03][i],
    pull: [24, 30, 36][i], inhale: 56,
    amplitude: [34, 44, 54][i], lensWidth: [150, 170, 190][i], aberration: [0.78, 0.9, 1][i],
    swell: [22, 28, 34][i], blur: [18, 22, 26][i], blurAhead: 90, blurBehind: 240,
    lead: 130, tail: [300, 340, 380][i], strength: 0.92,
    rimWidth: [14, 16, 18][i], rimUnevenness: 1, rimStrength: 0.82, rimSoftness: 343, cornerRadius: 44, rimPulse: 0.6,
    orientation: 0.5, gatherGlow: 0.33, launchGap: 0,
    palette: PALETTE,
  };
}
// How long the whole wave lasts, in seconds (the reference: about 3.2 s without its hairline).
export const waveDuration = st => st.anticipation + Math.max(st.travel * 0.6, st.linger + st.rimFade);

// ---------- the timeline: where the wave is at progress u (0..1) ----------
// src: the rect it leaves from ({x, y, w, h}); focus: the point that leans it (her answer).
export function waveAt(u, src, w, h, st, focus = null) {
  const total = waveDuration(st), a = clamp(u, 0, 1) * total, since = a - st.anticipation;
  const gather = U(0, Math.max(st.anticipation, 0.001), a), c = clamp(since / st.travel, 0, 1), d = travelEase(c);
  const m = 1.4, sx = src.x + src.w / 2, sy = src.y + src.h / 2, k = Math.min(src.w, src.h) / 2, span = src.w;
  const spine = Math.max(0, span / 2 - k);
  let lean = 0;
  if (focus) lean = clamp((focus.x - sx) / Math.max(span / 2, 1), -1, 1);
  const shift = lean * span / 2 * st.orientation, turn = lean * st.orientation * 0.45;
  const N = Math.cos(turn), I = Math.sin(turn);
  let far = 0;
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) {
    const dx = x - sx - shift, dy = y - sy;
    far = Math.max(far, Math.hypot((N * dx + I * dy) * m, -I * dx + N * dy));
  }
  const end = far + (st.swell + 60) * m, R = 1 - U(0.2, 0.55, c), C = k + Math.max(st.launchGap, 0);
  const radius = since < 0 ? C + st.inhale * (1 - gather) : C + (end + 100 - C) * d;
  const P = Math.min(0.5 * Math.max(st.gatherGlow, 0), 1), S = k - st.rimSoftness, z = far + (st.rimSoftness + st.swell) * m, G = U(0, 0.1, d);
  return {
    ox: sx + shift * G, oy: sy, tilt: turn * G,
    spine: spine * (1 - U(0, 0.45, d)), radius, moved: d, squash: 1 + (m - 1) * U(0, 0.5, d), time: a,
    energy: U(0, 0.05, c) * R, swell: st.swell * U(0, 0.3, d), width: w, height: h,
    gravity: st.pull * gather * (1 - U(0, 0.22, since)),
    glow: since < 0 ? P * gather : (P + (1 - P) * U(0, 0.07, c)) * R,
    clearRadius: S + (z - S) * clearEase((since - st.linger) / Math.max(st.rimFade, 0.01)),
    rim: st.rimStrength * U(0, 0.1, c) * (1 - U(0.9, 1, a / total)),
    launched: since > 0, hasCleared: radius > end,
  };
}

// the rim's lumps: thicker and thinner stretches along the edges, drifting
const LUMPS = 7, lumpBuf = new Float32Array(LUMPS * 3);
const fr = (i, e, t) => { const s = Math.sin(i * e + t) * 43758.5453; return s - Math.floor(s); };
export function rimLumps(time, w, h, corner, pulse) {
  const ex = Math.max(w / 2 - corner, 0), ey = Math.max(h / 2 - corner, 0), per = 4 * (ex + ey + 0.5 * Math.PI * corner);
  for (let i = 0; i < LUMPS; i++) {
    const u = fr(i, 12.9898, 1.3), c = fr(i, 78.233, 4.1), d = fr(i, 39.425, 2.7);
    const m = (0.25 + 0.3 * pulse) * Math.sin(time * (1.1 + 1.2 * u) * (1 + pulse) + i * 2.4);
    lumpBuf[i * 3] = per * (i + 0.35 * u) / LUMPS + time * (-22 + 44 * c) * (1 + 2 * pulse);
    lumpBuf[i * 3 + 1] = per / LUMPS * (0.2 + 0.25 * d);
    lumpBuf[i * 3 + 2] = (0.2 + 2.6 * c) * (1 + m);
  }
  return lumpBuf;
}

export const RING_MAX = 96;     // the most points a swell's front can have (js/dive.js RING)

// sRGB 0..255 to OKLab (the shader mixes colour in OKLab, as the reference does)
function oklab(c) {
  const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const [r, g, b] = [f(c[0]), f(c[1]), f(c[2])];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

// ---------- the shaders ----------
const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
const BLUR = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uSigma;
out vec4 outColor;
void main() {
  float r = ceil(uSigma * 3.0);
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  for (float i = -48.0; i <= 48.0; i += 1.0) {
    if (abs(i) > r) continue;
    float w = exp(-0.5 * i * i / (uSigma * uSigma));
    acc += texture(uTex, vUv + uStep * i) * w;
    wsum += w;
  }
  outColor = acc / wsum;
}`;
const COPY = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uLod;
out vec4 outColor;
void main() { outColor = textureLod(uTex, vUv, uLod); }`;
const MAIN = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec2 uPx;
uniform float uF[17];
uniform sampler2D uC0;
uniform sampler2D uC1;
uniform sampler2D uC2;
uniform int uLens;
uniform float uAmplitude;
uniform float uLensWidth;
uniform float uAberration;
uniform float uBlur;
uniform float uBlurAhead;
uniform float uBlurBehind;
uniform float uNear;
uniform vec3 uPal[9];
uniform int uPalCount;
uniform vec3 uAhead;
uniform vec3 uBehind;
uniform float uLead;
uniform float uTail;
uniform float uStrength;
uniform float uRimWidth;
uniform float uRimSoftness;
uniform float uCorner;
uniform float uUneven;
uniform float uPulse;
uniform vec3 uLumps[${LUMPS}];
uniform vec4 uRing[${RING_MAX / 4}];   // four of the front's points to a slot
uniform int uRingN;
out vec4 outColor;
const float PI = 3.14159265;

struct Field { float d; vec2 n; vec2 q; vec2 raw; float g; };

// The swell's front (js/dive.js skinAt): uRing[i] is how far the water reaches from the origin at the
// angle 2πi/uRingN; the front runs uF[3] px beyond it, along its normal
Field ringAt(vec2 raw) {
  float len = max(length(raw), 1e-3), time = uF[5], swell = uF[7];
  vec2 er = raw / len, et = vec2(-er.y, er.x);
  float a = atan(raw.y, raw.x);
  if (a < 0.0) a += 2.0 * PI;
  float fi = a / (2.0 * PI) * float(uRingN);
  int i1 = int(floor(fi));
  float f = fi - float(i1);
  int n = uRingN, i0 = (i1 + n - 1) % n, i2 = (i1 + 1) % n, i3 = (i1 + 2) % n;
  i1 = i1 % n;
  float p0 = uRing[i0 / 4][i0 % 4], p1 = uRing[i1 / 4][i1 % 4], p2 = uRing[i2 / 4][i2 % 4], p3 = uRing[i3 / 4][i3 % 4];
  float A = 3.0 * (p1 - p2) + p3 - p0, B = 2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3, C = p2 - p0;
  float r = p1 + 0.5 * f * (C + f * (B + f * A));               // Catmull-Rom, as the clip's curve
  float dr = 0.5 * (C + 2.0 * f * B + 3.0 * f * f * A) * float(n) / (2.0 * PI);
  float sl = dr / max(r, 1.0), g = sqrt(1.0 + sl * sl);
  float bend = 0.62 * sin(5.0 * a + time * 1.1) + 0.38 * sin(8.0 * a - time * 1.5 + 1.7);
  Field o;
  o.d = (len - r - uF[3]) / g + swell * bend;
  o.n = normalize(er - sl * et);
  o.q = raw; o.raw = raw; o.g = 1.0;
  return o;
}

Field fieldAt(vec2 p) {
  vec2 raw = p - vec2(uF[0], uF[1]);
  if (uRingN > 2) return ringAt(raw);
  float cs = cos(uF[14]), sn = sin(uF[14]);
  vec2 q = vec2(cs * raw.x + sn * raw.y, -sn * raw.x + cs * raw.y);
  float spine = uF[2], radius = uF[3], squash = uF[4], time = uF[5], swell = uF[7], spineY = uF[15];
  float mx = q.x * squash;
  // spineY 0: a capsule (a right answer's wave); more: a rounded box (the swell's, js/dive.js skinAt)
  vec2 v = vec2(max(abs(mx) - spine, 0.0), max(abs(q.y) - spineY, 0.0));
  float l = max(length(v), 1e-3);
  vec2 grad = vec2(v.x * sign(q.x) * squash, v.y * sign(q.y)) / l;
  float g = max(length(grad), 1e-3);
  float s = mx * 0.0058;
  float bend = 0.62 * sin(s + time * 1.1) + 0.38 * sin(s * 2.1 - time * 1.5 + 1.7);
  vec2 n = grad / g;
  Field o;
  o.d = (l - radius) / g + swell * bend;
  o.n = vec2(cs * n.x - sn * n.y, sn * n.x + cs * n.y);
  o.q = q; o.raw = raw; o.g = g;
  return o;
}

// The progressive blur: near over sharp, far over that. Every read names its level (see the reference).
vec3 side(vec2 s, float tn, float tf) {
  vec2 uv = clamp(s, vec2(0.5), uSize - 0.5) / uSize;
  vec3 col = textureLod(uC0, uv, 0.0).rgb;
  if (tn > 0.0) col = mix(col, textureLod(uC1, uv, 0.0).rgb, tn);
  if (tf > 0.0) col = mix(col, textureLod(uC2, uv, 0.0).rgb, tf);
  return col;
}
const vec3 spectrum[5] = vec3[5](
  vec3(0.571, 0.0, 0.0), vec3(0.343, 0.206, 0.0), vec3(0.086, 0.588, 0.086), vec3(0.0, 0.206, 0.343), vec3(0.0, 0.0, 0.571)
);
vec3 lensed(vec2 s, vec2 split, float tn, float tf) {
  if (dot(split, split) < 0.0625) return side(s, tn, tf);
  vec3 o = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float along = float(i) / 4.0 * 2.0 - 1.0;
    o += side(s + split * along, tn, tf) * spectrum[i];
  }
  return o;
}
float edgeSDF(vec2 p, vec2 halfSize, float radius) {
  float r = min(radius, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec2 perimeterAt(vec2 p, vec2 halfSize, float r) {
  float ex = max(halfSize.x - r, 0.0);
  float ey = max(halfSize.y - r, 0.0);
  float arc = 0.5 * PI * r;
  float P = 4.0 * (ex + ey + arc);
  float ax = abs(p.x), ay = abs(p.y);
  if (ax > ex && ay > ey) {
    vec2 v = p - vec2(sign(p.x) * ex, sign(p.y) * ey);
    float a, base;
    if (p.x >= 0.0 && p.y < 0.0) { a = atan(v.x, -v.y); base = ex; }
    else if (p.x >= 0.0) { a = atan(v.y, v.x); base = ex + arc + 2.0 * ey; }
    else if (p.y >= 0.0) { a = atan(-v.x, v.y); base = 3.0 * ex + 2.0 * arc + 2.0 * ey; }
    else { a = atan(-v.y, -v.x); base = 3.0 * ex + 3.0 * arc + 4.0 * ey; }
    return vec2(base + r * clamp(a, 0.0, 0.5 * PI), P);
  }
  bool sideHit = ax > ex ? true : (ay > ey ? false : (halfSize.x - ax) < (halfSize.y - ay));
  if (sideHit) return vec2(p.x >= 0.0 ? ex + arc + (p.y + ey) : 3.0 * ex + 3.0 * arc + 2.0 * ey + (ey - p.y), P);
  return vec2(p.y < 0.0 ? (p.x >= 0.0 ? p.x : P + p.x) : ex + 2.0 * arc + 2.0 * ey + (ex - p.x), P);
}
float rimThickness(float s, float P) {
  float t = 0.08;
  for (int i = 0; i < ${LUMPS}; i++) {
    float ds = s - uLumps[i].x;
    ds -= P * floor(ds / P + 0.5);
    float k = ds / uLumps[i].y;
    t += uLumps[i].z * exp(-k * k);
  }
  return t / 1.0498;
}
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }
vec3 paletteAt(float u) {
  float x = fract(u) * float(uPalCount);
  int i = min(int(x), uPalCount - 1);
  int j = i + 1 == uPalCount ? 0 : i + 1;
  float m = fract(x);
  m = m * m * (3.0 - 2.0 * m);
  return mix(uPal[i], uPal[j], m);
}
vec3 oklabToSRGB(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l; m = m * m * m; s = s * s * s;
  vec3 lin = clamp(vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ), 0.0, 1.0);
  return mix(12.92 * lin, 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), lin));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y) * (uSize.x / uPx.x);
  Field w = fieldAt(p);
  float energy = uF[6], gravity = uF[10];

  // the screen, through the swell
  vec2 s = p;
  vec2 split = vec2(0.0);
  if (uLens == 1) {
    float u = w.d / (uLensWidth * (w.d > 0.0 ? 0.85 : 1.5));
    float lift = exp(-u * u);
    float r = max(length(w.raw), 1.0);
    vec2 swollen = w.n * energy * uAmplitude * lift;
    vec2 inward = w.raw / r;
    s = p - swollen + inward * gravity * exp(-r / 900.0);
    split = (swollen - inward * gravity * exp(-r / 240.0)) * uAberration;
  }
  float bu = w.d / (w.d > 0.0 ? uBlurAhead : uBlurBehind);
  float radius = energy * uBlur * exp(-bu * bu);
  float tn = clamp(radius / max(uNear, 1e-3), 0.0, 1.0);
  tn = tn * tn * (3.0 - 2.0 * tn);
  float tf = clamp((radius - uNear) / max(uBlur - uNear, 1e-3), 0.0, 1.0);
  tf = tf * tf * (3.0 - 2.0 * tf);

  // the canvas owns only what the wave changes; elsewhere the real page shows through
  float moved = max(smoothstep(0.03, 0.4, length(s - p)), smoothstep(0.03, 0.4, length(split)));
  float own = max(moved, smoothstep(0.0, 0.6, radius));
  vec3 col = own > 0.0 ? lensed(s, split, tn, tf) : vec3(0.0);

  // the colour
  float d = w.d, time = uF[5], glow = uF[11], rim = uF[13];
  vec2 c = p - uSize * 0.5;
  float inset = max(-edgeSDF(c, uSize * 0.5, uCorner), 0.0);
  bool nearEdge = rim > 0.0 && inset < uRimWidth * 2.2 * (1.0 + 1.9 * uUneven);
  if (glow <= 0.0 && !nearEdge) { outColor = vec4((col + dither(gl_FragCoord.xy) / 255.0) * own, own); return; }
  float along = w.q.x * 0.0068;
  float lobes = 0.5 + 0.5 * sin(along * 1.3 + time * 1.4) * cos(along * 0.6 - time * 0.7 + 1.2);
  float bandA = 0.0;
  if (glow > 0.0 && d < uLead) {
    if (d >= 0.0) { float k = 1.0 - d / uLead; bandA = k * k * k * (k * (k * 6.0 - 15.0) + 10.0); }
    else bandA = pow(1.0 - clamp(-d / (uTail * mix(0.6, 1.3, lobes)), 0.0, 1.0), 2.3);
    bandA *= glow * uStrength * mix(0.6, 1.0, exp(-inset / 140.0));
  }
  float aroundA = atan(c.y / uSize.y, c.x / uSize.x);
  float rimA = 0.0;
  if (nearEdge) {
    vec2 edge = perimeterAt(c, uSize * 0.5, uCorner);
    float thickness = max(1.0 + (rimThickness(edge.x, edge.y) - 1.0) * uUneven, 0.04);
    float hk = inset / (uRimWidth * thickness);
    float hug = exp(-hk * hk);
    float reached = 1.0 - smoothstep(-uLead * 0.7, uLead * 0.5, d);
    float kept = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[12]) / w.g);
    float shimmer = 0.5 + 0.5 * sin(time * 3.4 - edge.x / edge.y * 4.0 * PI);
    rimA = hug * reached * kept * rim * mix(1.0, 0.7 + 0.3 * shimmer, uPulse);
  }
  float a = 1.0 - (1.0 - bandA) * (1.0 - rimA);
  if (a <= 0.0005) { outColor = vec4((col + dither(gl_FragCoord.xy) / 255.0) * own, own); return; }
  float flow = 0.62 + along * 0.2 + time * 0.13 + d * 0.0015 + 0.05 * sin(w.q.y * 0.009 + time);
  vec3 lab = paletteAt(flow);
  lab = mix(lab, uAhead, 0.5 * exp(-pow((d - 30.0) / 50.0, 2.0)));
  lab = mix(lab, uBehind, 0.5 * exp(-pow((d + 84.0) / 72.0, 2.0)));
  lab.yz *= 1.22;
  lab = mix(lab, vec3(0.99, 0.0, 0.0), 0.7 * exp(-pow((d + 8.0) / 26.0, 2.0)));
  vec3 rimLab = paletteAt(aroundA / (2.0 * PI) + time * (0.12 + 0.25 * uPulse) + inset * 0.0012);
  rimLab.yz *= 1.1;
  lab = mix(lab, rimLab, rimA / (rimA + bandA + 1e-4));
  vec3 rgb = oklabToSRGB(lab);
  float noise = dither(gl_FragCoord.xy) * 2.0 / 255.0;
  float over = clamp(a + noise, 0.0, 1.0);
  outColor = vec4(col * own * (1.0 - over) + clamp(rgb + noise, 0.0, 1.0) * over, 1.0 - (1.0 - own) * (1.0 - over));
}`;

const NEAR = 7;   // the near blur level, in CSS px (the reference's)

// ---------- the renderer ----------
export function createWaveGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true, alpha: true, depth: false, stencil: false });
  if (!gl) return null;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = frag => {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const locs = new Map();
    return { p, loc: n => { if (!locs.has(n)) locs.set(n, gl.getUniformLocation(p, n)); return locs.get(n); } };
  };
  let main, blur, copyP;
  try { main = program(MAIN); blur = program(BLUR); copyP = program(COPY); } catch (e) { console.warn('wave: WebGL shader failed', e); return null; }
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const draw = prog => { gl.useProgram(prog.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const texture = (w, h, src, mips = false) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };
  const target = (w, h) => { const tex = texture(w, h); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fb, w, h }; };
  const dropTarget = t => { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } };
  const scratches = new Map();
  const scratch = (w, h) => { const k = `${w}x${h}`; if (!scratches.has(k)) scratches.set(k, target(w, h)); return scratches.get(k); };
  let pic = null, sizePt = { w: 1, h: 1 };
  // a blurred copy: shrink by mip level, then a two-pass gaussian (the reference's method)
  function blurred(sharp, w, h, sigmaPt, prev) {
    const px = sigmaPt * (w / sizePt.w), down = Math.max(1, Math.round(px / 5));
    const bw = Math.max(1, Math.round(w / down)), bh = Math.max(1, Math.round(h / down));
    let out = prev;
    if (!out || out.w !== bw || out.h !== bh) { dropTarget(out); out = target(bw, bh); }
    const tmp = scratch(bw, bh);
    gl.viewport(0, 0, bw, bh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sharp);
    gl.useProgram(copyP.p); gl.uniform1i(copyP.loc('uTex'), 0); gl.uniform1f(copyP.loc('uLod'), Math.log2(down)); draw(copyP);
    gl.useProgram(blur.p); gl.uniform1i(blur.loc('uTex'), 0); gl.uniform1f(blur.loc('uSigma'), Math.max(px / down, 0.01));
    gl.bindFramebuffer(gl.FRAMEBUFFER, tmp.fb); gl.bindTexture(gl.TEXTURE_2D, out.tex); gl.uniform2f(blur.loc('uStep'), 1 / bw, 0); draw(blur);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.bindTexture(gl.TEXTURE_2D, tmp.tex); gl.uniform2f(blur.loc('uStep'), 0, 1 / bh); draw(blur);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return out;
  }
  const field = new Float32Array(17), ringBuf = new Float32Array(RING_MAX), pal = new Float32Array(27), ahead = new Float32Array(3), behind = new Float32Array(3);
  let palKey = null;
  return {
    // the picture to bend (a canvas from snap()), w x h CSS px; farBlur: the style's blur
    setPicture(src, w, h, farBlur) {
      sizePt = { w, h };
      const pw = src.width, ph = src.height;
      if (pic && (pic.w !== pw || pic.h !== ph)) { gl.deleteTexture(pic.sharp); dropTarget(pic.near); dropTarget(pic.far); pic = null; }
      if (pic) { gl.bindTexture(gl.TEXTURE_2D, pic.sharp); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); }
      else pic = { sharp: texture(pw, ph, src, true), near: null, far: null, w: pw, h: ph };
      pic.near = blurred(pic.sharp, pw, ph, NEAR, pic.near);
      pic.far = blurred(pic.sharp, pw, ph, Math.max(farBlur, NEAR), pic.far);
    },
    get ready() { return !!pic; },
    clear() { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },
    render(S, st) {
      if (!pic) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
      gl.useProgram(main.p);
      [pic.sharp, pic.near.tex, pic.far.tex].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(main.loc('uC' + i), i); });
      gl.uniform2f(main.loc('uSize'), sizePt.w, sizePt.h); gl.uniform2f(main.loc('uPx'), canvas.width, canvas.height);
      field[0] = S.ox; field[1] = S.oy; field[2] = S.spine; field[3] = S.radius; field[4] = S.squash; field[5] = S.time; field[6] = S.energy; field[7] = S.swell;
      field[8] = S.width; field[9] = S.height; field[10] = S.gravity; field[11] = S.glow; field[12] = S.clearRadius; field[13] = S.rim; field[14] = S.tilt; field[15] = S.spineY || 0; field[16] = 0;
      gl.uniform1fv(main.loc('uF'), field);
      const lens = S.energy > 0 || S.gravity > 0;
      gl.uniform1i(main.loc('uLens'), lens ? 1 : 0);
      gl.uniform1f(main.loc('uAmplitude'), st.amplitude); gl.uniform1f(main.loc('uLensWidth'), st.lensWidth); gl.uniform1f(main.loc('uAberration'), st.aberration);
      gl.uniform1f(main.loc('uBlur'), S.energy > 0 ? Math.max(st.blur, NEAR) : 0); gl.uniform1f(main.loc('uBlurAhead'), st.blurAhead); gl.uniform1f(main.loc('uBlurBehind'), st.blurBehind); gl.uniform1f(main.loc('uNear'), NEAR);
      const n = Math.min(st.palette.colors.length, 9);
      if (palKey !== st.palette) { palKey = st.palette; for (let i = 0; i < n; i++) pal.set(oklab(st.palette.colors[i]), i * 3); ahead.set(oklab(st.palette.ahead)); behind.set(oklab(st.palette.behind)); }
      gl.uniform3fv(main.loc('uPal'), pal); gl.uniform1i(main.loc('uPalCount'), n); gl.uniform3fv(main.loc('uAhead'), ahead); gl.uniform3fv(main.loc('uBehind'), behind);
      gl.uniform1f(main.loc('uLead'), st.lead); gl.uniform1f(main.loc('uTail'), st.tail); gl.uniform1f(main.loc('uStrength'), st.strength);
      gl.uniform1f(main.loc('uRimWidth'), st.rimWidth); gl.uniform1f(main.loc('uRimSoftness'), st.rimSoftness); gl.uniform1f(main.loc('uCorner'), st.cornerRadius);
      gl.uniform1f(main.loc('uUneven'), st.rimUnevenness); gl.uniform1f(main.loc('uPulse'), st.rimPulse);
      gl.uniform3fv(main.loc('uLumps'), rimLumps(S.time, sizePt.w, sizePt.h, st.cornerRadius, st.rimPulse));
      const rn = S.ring ? Math.min(S.ring.length, RING_MAX) : 0;
      if (rn) { ringBuf.set(S.ring.subarray ? S.ring.subarray(0, rn) : S.ring.slice(0, rn)); gl.uniform4fv(main.loc('uRing'), ringBuf); }
      gl.uniform1i(main.loc('uRingN'), rn);
      draw(main);
    },
  };
}
