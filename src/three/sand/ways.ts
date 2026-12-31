import * as THREE from "three";
import { FILM, GRID, PLACES, type Thing } from "@/lib/hero-things";
import { FLOW, PHONE } from "@/lib/hero-scan";
import { lids, turned, ways, type Shown } from "@/lib/hero-ways";

/** The sand's part of the hero's things (lib/hero-ways.ts): where a grain goes, and what colour and light it takes there. */
export const waysUniforms = () => ({
  uWay: { value: new THREE.Vector4(0, 1, 0, 1.2) },   // how far from the vortex, from the thing before; the grains' gain
  uWayKind: { value: new THREE.Vector4() },           // the thing before's kind, this one's; a unit of each (world)
  uWayTurn: { value: new THREE.Vector4() },           // how far round themselves they are; Orbit's clock, his eyes
  uWayX: { value: new THREE.Vector3(1, 0, 0) }, uWayY: { value: new THREE.Vector3(0, 1, 0) }, uWayZ: { value: new THREE.Vector3(0, 0, 1) },
  uWayLook: { value: new THREE.Vector2() },           // toward the cursor
  uWaySeed: { value: new THREE.Vector3() }, uWayIn: { value: new THREE.Vector4(1, 0, 0.1, 0) },   // this change (lib/hero-implosion.ts): the side that goes first, the core, the turn
  uWayRadius: { value: 1 },
  uWayPlacesA: { value: null as THREE.Texture | null }, uWayPlacesB: { value: null as THREE.Texture | null },
  uWaySkinA: { value: null as THREE.Texture | null }, uWaySkinB: { value: null as THREE.Texture | null },
  uWayFilm: { value: null as THREE.Texture | null }, uWayScreen: { value: null as THREE.Texture | null },
});

const f = (n: number) => n.toFixed(4);
export const WAYS_GLSL = /* glsl */ `
uniform vec4 uWay;
uniform vec4 uWayKind;
uniform vec4 uWayTurn;
uniform vec3 uWayX;
uniform vec3 uWayY;
uniform vec3 uWayZ;
uniform vec2 uWayLook;
uniform float uWayRadius;
uniform vec3 uWaySeed;
uniform vec4 uWayIn;      // the side that goes first (x, y; its length: how much it leads), the core's size, how far it turns
uniform sampler2D uWayPlacesA;
uniform sampler2D uWayPlacesB;
uniform sampler2D uWaySkinA;
uniform sampler2D uWaySkinB;
uniform sampler2D uWayFilm;
uniform sampler2D uWayScreen;   // the phone's screen: its colours, and beside them its heights
vec4 wayColour = vec4(0.0);   // its colour there (linear), and how much of it is that
float waySize = 1.0;
float wayOn = 0.0;            // 0..1: how far it is in its place
float wayEase(float t) { t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
mat2 wayTurn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
vec3 wayYaw(vec3 v, float a) { return vec3(v.x * cos(a) + v.z * sin(a), v.y, -v.x * sin(a) + v.z * cos(a)); }
vec3 wayTip(vec3 v, float a) { return vec3(v.x, v.y * cos(a) - v.z * sin(a), v.y * sin(a) + v.z * cos(a)); }

/** Where his i-th sphere is round Orbit (his app's js/field.js: three tilted rings, one the other way; he stands inside them). */
vec3 waySphere(float i, float time) {
  float n = 4.0, j = i, k = 0.0; vec4 R = vec4(2.15, 0.32, -0.38, 0.55);
  if (i > 6.5) { n = 3.0; j = i - 7.0; k = 2.0; R = vec4(1.75, 0.4, 0.06, 0.85); }
  else if (i > 3.5) { n = 3.0; j = i - 4.0; k = 1.0; R = vec4(2.45, -0.26, 0.34, -0.38); }
  float a = j / n * 6.2831853 + k * 1.3 + time * R.w;
  vec3 p = vec3(cos(a) * R.x, -sin(a) * R.x * sin(R.y), sin(a) * R.x * cos(R.y));
  p.xy = vec2(p.x * cos(R.z) - p.y * sin(R.z), p.x * sin(R.z) + p.y * cos(R.z) - 0.1);
  return p;
}

/** Scan My SMS (lib/hero-scan.ts): its screen's grains take their colour and height from the screen; the scan is a front of blocks across
 *  the message, the ones it just passed going through the blues, a few coming loose behind it; then the badge. age: s since it landed. */
void wayScan(inout vec3 p, inout vec3 col, inout float size, inout float ay, inout float ax, float part, float age, float h, float idle) {
  const float H = ${f(PHONE.h / 2)}, B = 4.5;
  float t = mod(age, ${f(FLOW.round)}), keep = 1.0 - smoothstep(${f(FLOW.fades)}, ${f(FLOW.round - 0.1)}, t);
  size = 0.9;
  if (part > 3.5) {
    vec2 at = vec2(p.x * H + ${f(PHONE.w / 2 - PHONE.inset)}, H - p.y * H - ${f(PHONE.inset)});   // (cells on the screen)
    vec2 uv = clamp(at / vec2(${f(PHONE.sw)}, ${f(PHONE.sh)}), 0.004, 0.996);
    float up = textureLod(uWayScreen, vec2(0.5 + uv.x * 0.5, uv.y), 0.0).r;
    col = pow(textureLod(uWayScreen, vec2(uv.x * 0.5, uv.y), 0.0).rgb, vec3(2.2)); p.z += 0.085 * up;
    vec2 blk = (floor(at / B) + 0.5) * B, edge = abs(blk - vec2(${f(PHONE.message[0] + PHONE.message[2] / 2)}, ${f(PHONE.message[1] + PHONE.message[3] / 2)}));
    float s0 = (t - ${f(FLOW.scan[0])}) / ${f(FLOW.scan[1] - FLOW.scan[0])};
    if (s0 > 0.0 && s0 < 1.0 && edge.x < ${f(PHONE.message[2] / 2 + 2)} && edge.y < ${f(PHONE.message[3] / 2 + 2)}) {
      float past = mix(${f(PHONE.message[0] - 4)}, ${f(PHONE.message[0] + PHONE.message[2] + 26)}, s0) - blk.x, r = hash(vec3(blk, floor(age / ${f(FLOW.round)}))), crest = past / (4.5 * B);
      if (crest > 0.0 && crest < 1.0 && r < 0.7) {
        col = crest < 0.34 ? vec3(0.025, 0.105, 0.38) : crest < 0.67 ? vec3(0.17, 0.30, 0.64) : vec3(0.50, 0.61, 0.84);
        p.z += 0.09 * (1.0 - crest);
      } else if (r > 0.86 && h < 0.45 && past > 0.0 && past < 60.0) {
        float s = past / 60.0; vec2 c = (vec2(blk.x - ${f(PHONE.w / 2 - PHONE.inset)}, H - ${f(PHONE.inset)} - blk.y)) / H;
        p.xy = c + (p.xy - c) * (1.0 - s); p += vec3(-0.2 * s, 0.0, 0.4 * s * (1.4 - s));
        col = r > 0.95 ? vec3(0.8, 0.09, 0.03) : vec3(0.17, 0.30, 0.64); size *= 1.0 - s * s;
      }
    }
  } else if (part > 2.5) {   // (blocked)
    vec3 c = vec3(${f(PHONE.badge[0])}, ${f(PHONE.badge[1])}, 0.2);
    float up = smoothstep(${f(FLOW.blocked)}, ${f(FLOW.blocked + 0.32)}, t) * keep;
    p = c + (p - c) * up; size *= up;
  }
  ay += -0.24 + 0.26 * idle; ax += 0.06;
}

/** One thing's place, colour and light for a grain. */
struct WayThing { vec3 at; vec3 colour; float size; };
WayThing wayThing(sampler2D places, sampler2D skin, ivec2 cell, float kind, float unit, float turn, float h, float h2) {
  vec4 pl = texelFetch(places, cell, 0);
  vec3 p = pl.xyz, col = pow(texelFetch(skin, cell, 0).rgb, vec3(2.2)), n = texelFetch(skin, cell + ivec2(0, ${PLACES[1]}), 0).rgb * 2.0 - 1.0;
  float part = floor(pl.w + 0.5), size = 0.7, light = 1.0, vivid = 1.7;
  float ay = uWayLook.x * 0.3, ax = -uWayLook.y * 0.22, idle = sin(uTime * 0.55);
  // (never two grains on one spot)
  p += (vec3(h, h2, fract(h * 7.31 + h2)) - 0.5) * (kind > 1.5 && kind < 2.5 && part > 0.5 ? 0.003 : kind > 5.5 ? 0.007 : 0.014);
  if (kind < 1.5) {
    if (part > 0.5 && part < 10.5) p += waySphere(part - 1.0, uWayTurn.z);
    else {
      if (part > 10.5) { p.y = ${f(0.09)} + (p.y - ${f(0.09)}) * max(uWayTurn.w, 0.08); size = 0.5; }
      p = wayYaw(p, turn + 0.16 * idle); n = wayYaw(n, turn + 0.16 * idle);
    }
    p.y += 0.03 * sin(uTime * 1.7);   // (he breathes)
  } else if (kind < 2.5) { p = wayYaw(p, turn); n = wayYaw(n, turn); ax += 0.1; size = part > 0.5 ? 0.62 : 0.8; }
  else if (kind < 3.5) {
    ay += 0.42 * idle; ax += 0.06;
    if (part > 0.5) {
      // the grid: a wave of light goes through it, corner to corner, lifting and lighting its dots
      vec2 dot0 = floor(p.xy / ${f(GRID.step)} + 0.5) * ${f(GRID.step)}, away = p.xy - dot0;
      float along = dot0.x * 0.83 + dot0.y * 0.55, front = fract(uTime * 0.3) * 4.6 - 2.3;
      float wave = exp(-pow((along - front) / 0.3, 2.0)), edge = 1.0 - smoothstep(0.45, 1.0, length(dot0 / vec2(${f(GRID.w)}, ${f(GRID.h)})));
      p = vec3(dot0 + away * (0.7 + 1.0 * wave), p.z + 0.34 * wave);
      col *= (0.1 + 1.5 * wave) * (0.25 + 0.75 * edge); size = mix(0.3, 0.6, wave) * (0.5 + 0.5 * edge); n = vec3(0.0);
    }
  } else if (kind < 4.5) {
    // the film: each grain its own bit of the picture; what is black in it is left empty, so there is no frame
    vec2 uv = vec2(p.x * ${f(0.5 / FILM)} + 0.5, p.y * 0.5 + 0.5);
    col = pow(textureLod(uWayFilm, uv, 0.0).rgb, vec3(2.2));
    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722)), rim = min(min(uv.x, 1.0 - uv.x) * ${f(FILM)}, min(uv.y, 1.0 - uv.y));
    size = 0.6 * smoothstep(0.004, 0.05, lum) * smoothstep(h2 * 0.12, h2 * 0.12 + 0.05, rim);
    p.z += (sqrt(lum) - 0.4) * 0.3; col = pow(col, vec3(1.35)) * 0.85; vivid = 1.28; n = vec3(0.0); ay += 0.13 * idle;
  } else if (kind < 5.5) {
    // the record, going round on its middle; the light on its grooves stands still, as it does on a real one
    p.xy = wayTurn(-turn) * p.xy;
    float r = length(p.xy);
    if (part < 0.5) {
      vec2 dir = p.xy / r;
      float shine = pow(abs(dot(dir, vec2(-0.62, 0.785))), 30.0) + 0.4 * pow(abs(dot(dir, vec2(0.93, 0.37))), 40.0);
      float gap = smoothstep(0.0, 0.012, abs(r - 0.64)) * smoothstep(0.0, 0.012, abs(r - 0.82));   // (between its songs)
      light = (0.1 + 9.0 * shine) * (0.3 + 0.7 * gap) + 0.55 * smoothstep(0.97, 0.985, r); size = 0.5; vivid = 1.25;
    } else { light = 1.15; size = 0.6; vivid = 1.45; }
    n = vec3(0.0); ax -= 0.62; ay += 0.2 * idle;
  }
  if (kind > 5.5) wayScan(p, col, size, ay, ax, part, turn, h, idle);
  p = wayTip(wayYaw(p, ay), ax);
  if (dot(n, n) > 0.1) {   // lit from the upper left, as the vortex is; what turns, turns through the light
    n = normalize(wayTip(wayYaw(n, ay), ax));
    if (kind > 1.5 && kind < 2.5 && part > 0.5) {   // (brass: a raking light, and its shine)
      float nl = max(dot(n, normalize(vec3(-0.72, 0.5, 0.48))), 0.0);
      light = 0.05 + 1.5 * pow(nl, 1.6) + 1.1 * pow(max(dot(n, normalize(vec3(-0.42, 0.3, 0.86))), 0.0), 18.0) + 0.3 * pow(max(dot(n, normalize(vec3(0.9, 0.1, 0.25))), 0.0), 2.0);
      size *= smoothstep(-0.25, 0.05, n.z);   // (its far side never shows through)
    } else light = kind < 1.5 ? 0.62 + 0.5 * max(dot(n, normalize(vec3(-0.5, 0.6, 0.62))), 0.0) : 0.34 + 0.95 * max(dot(n, normalize(vec3(-0.5, 0.45, 0.74))), 0.0);
  }
  // (more of its colour than it has: the page's film look takes some away again)
  col = max(mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, vivid), 0.0) * light;
  return WayThing(p * unit, col, size);
}

/** When a grain is let go as the page scrolls (0 first .. 1 last): the thing wears away from one side to the other, in
 *  patches, never a piece at once: some grains of each go first and some hold on (Liam, 2026-12-30: "break into particles and drift into the center"). */
float wayLate(int id, float h) {
  vec4 pl = texelFetch(uWayPlacesB, ivec2(id % ${PLACES[0]}, (id / ${PLACES[0]}) % ${PLACES[1]}), 0);
  vec2 q = pl.xy + (pl.w > 0.5 && uWayKind.y < 1.5 ? vec2(fract(pl.w * 0.37) * 2.0 - 1.0, 0.0) : vec2(0.0));
  float patches = sin(q.x * 3.7 + q.y * 5.1) + sin(q.y * 6.3 - q.x * 2.9 + 1.7) + 0.7 * sin(q.x * 9.1 + q.y * 7.7 + 0.6);
  return clamp(0.46 + 0.14 * q.x - 0.07 * q.y + 0.07 * patches + 0.62 * (h - 0.5), 0.0, 1.0);
}
/** Its way from there into the ball: never straight across. The wind takes it up and round the middle, in streams that do not
 *  keep together, out before it comes in, and it falls into its place in the ball from there. T: its place in the thing,
 *  B: in the ball, C: the ball's middle, R: its radius, t: how far it is. */
vec3 wayCarry(vec3 T, vec3 B, vec3 C, float R, float t, float h, float h2, float time) {
  if (t <= 0.0) return T;
  if (t >= 1.0) return B;
  vec3 a = T - C, axis = normalize(uWayZ * 0.82 + uWayY * 0.5 - uWayX * 0.22);
  // (neighbours go together, as gusts take them; h, h2: each a little its own way)
  vec3 g = a / R;
  float gust = sin(g.x * 2.3 + g.y * 1.7) + sin(g.y * 3.1 - g.x * 1.3 + 2.1);
  float round = 3.5 + 0.7 * gust + 2.2 * (h - 0.5), k = 4.0 * t * (1.0 - t);
  // (it comes loose first, and only then is it carried: moving off together, the thing would bend like rubber)
  float loose = smoothstep(0.0, 0.16, t) * (1.0 - smoothstep(0.45, 1.0, t));
  float in_ = smoothstep(0.15, 1.0, t), turn = round * t * smoothstep(-0.12, 0.45, t);
  vec3 b = B - C;
  // (its place in the ball, turned back, so that the way round ends exactly there)
  float cb = cos(-round), sb = sin(-round);
  b = b * cb + cross(axis, b) * sb + axis * dot(axis, b) * (1.0 - cb);
  vec3 d = mix(a, b, in_);
  float far = mix(length(a), length(b), in_) + R * k * (0.06 + 0.16 * gust + 0.6 * h2 * h2);
  d *= mix(1.0, far / sqrt(dot(d, d) + 0.02 * R * R), min(k * 2.0, 1.0));
  float ct = cos(turn), st = sin(turn);
  d = d * ct + cross(axis, d) * st + axis * dot(axis, d) * (1.0 - ct);
  // (the air is rough: broad and fine, and it moves on by itself when the page stands still)
  vec3 w = d / R * 1.5 + vec3(0.0, time * 0.22, time * 0.13), w2 = d / R * 4.3 - vec3(time * 0.3, 0.0, time * 0.2);
  vec3 rough = vec3(snoise(w), snoise(w + vec3(31.4, 0.0, 0.0)), snoise(w + vec3(0.0, 47.2, 0.0))) * 0.36
    + vec3(snoise(w2), snoise(w2 + vec3(13.7, 0.0, 0.0)), snoise(w2 + vec3(0.0, 23.9, 0.0))) * 0.17;
  vec3 own = normalize(vec3(h, h2, fract(h * 13.7 + h2 * 5.3)) - 0.5 + 1e-3) * (0.06 + 0.36 * h2 * h2);
  return C + d + (rough * max(k, loose * 0.8) + own * loose) * R;
}

/** From one thing to the next: an implosion. The thing before falls in on its middle, faster and faster, packs tight there, and
 *  opens as the next one, never bigger than the things are. Everything is measured from the middle, which never moves.
 *  A, B: its places, r: three chances of its own, m: how far the change is, g: how much of it is the next thing's. */
vec3 wayImplode(vec3 A, vec3 B, vec3 r, float m, float R, out float g, out float tight) {
  // (one side goes first, in patches, some grains before the others: other ones each time)
  float late = clamp(0.5 - 1.3 * dot(A.xy, uWayIn.xy) / R + 0.22 * snoise(A / R * 5.0 + uWaySeed) + 0.4 * (r.x - 0.5), 0.0, 1.0);
  float t = clamp((m * 1.4 - late * 0.4) / 0.52, 0.0, 1.0), fall = t * t * (1.6 * t * (1.0 - t) + t);
  g = wayEase((m * 1.18 - 0.18 * r.y - 0.44) / 0.56); tight = smoothstep(0.5, 1.0, fall) * (1.0 - smoothstep(0.1, 0.7, g));
  // (its place in the core lies the way it came, and then the way it goes: it never has to cross the middle)
  vec3 any = normalize(r - 0.5 + 1e-3), way = normalize(mix(A / (length(A) + 1e-4), B / (length(B) + 1e-4), smoothstep(0.0, 0.5, g)) + any * 1.3);
  vec3 core = way * R * uWayIn.z * pow(r.z, 0.4), at = mix(A, core, fall);
  at.xy = wayTurn(uWayIn.w * fall * (1.0 - g)) * at.xy;
  return mix(at, B, g);
}

vec3 wayMove(vec3 p, vec3 c, int id, float h, float h2) {
  if (uWay.x <= 0.0) return vec3(0.0);
  vec3 d = p - c;
  vec3 l = vec3(dot(d, uWayX), dot(d, uWayY), dot(d, uWayZ));
  ivec2 cell = ivec2(id % ${PLACES[0]}, (id / ${PLACES[0]}) % ${PLACES[1]});
  WayThing b = wayThing(uWayPlacesB, uWaySkinB, cell, uWayKind.y, uWayKind.w, uWayTurn.y, h, h2);
  vec3 to = b.at, pic = b.colour; float size = b.size;
  if (uWay.y < 1.0) {
    WayThing a = wayThing(uWayPlacesA, uWaySkinA, cell, uWayKind.x, uWayKind.z, uWayTurn.x, h, h2);
    vec3 r = vec3(hash(vec3(h, h2, uWaySeed.x)), hash(vec3(h2, h, uWaySeed.y)), hash(vec3(h + h2, h2 * 3.1, uWaySeed.z)));
    float g, tight;
    to = wayImplode(a.at, b.at, r, uWay.y, uWayRadius, g, tight);
    pic = mix(a.colour, b.colour, smoothstep(0.0, 0.6, g)); size = mix(mix(a.size, b.size, g), 0.6, tight);
  }
  // out of the first burst: each grain is still flying out when it is caught, swept round with the others and set down in
  // its place, the middle first and the arms last (never in on itself and out again: that was a second start)
  float late = 0.6 * min(length(l.xy) / (uWayRadius * 1.3), 1.0) + 0.4 * h;
  float s = wayEase(uWay.x * 1.6 - late * 0.6), fall = 4.0 * s * (1.0 - s);
  vec3 at = mix(l, to, s);
  at.xy = wayTurn(fall * 0.85) * at.xy * (1.0 - 0.12 * fall);
  wayOn = s;
  wayColour = vec4(pic * (0.9 + 0.2 * h2), smoothstep(0.35, 0.95, wayOn));
  waySize = mix(1.0, size, wayOn);
  return uWayX * at.x + uWayY * at.y + uWayZ * at.z - d;
}
`;

/** Hands the page's wish to the sand. `px`: a pixel's size at the cloud's middle (world). Each thing's grains go to the
 *  graphics card once and stay there. */
export class WaysDriver {
  private made = new Map<Thing, { places: THREE.DataTexture; skin: THREE.DataTexture }>();
  private film: THREE.VideoTexture | null = null;
  private screen: THREE.CanvasTexture | null = null;
  private of({ thing, age }: Shown) {
    let t = this.made.get(thing);
    if (!t) {
      t = { places: new THREE.DataTexture(thing.places, PLACES[0], PLACES[1], THREE.RGBAFormat, THREE.HalfFloatType), skin: new THREE.DataTexture(thing.skin, PLACES[0], PLACES[1] * 2) };
      t.places.needsUpdate = t.skin.needsUpdate = true;
      this.made.set(thing, t);
    }
    if (thing.video && !this.film) { this.film = new THREE.VideoTexture(thing.video); this.film.colorSpace = THREE.NoColorSpace; this.film.generateMipmaps = false; }
    if (thing.screen) {
      const moved = thing.screen.draw(age);
      if (!this.screen) { this.screen = new THREE.CanvasTexture(thing.screen.canvas); Object.assign(this.screen, { colorSpace: THREE.NoColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter, flipY: false }); }
      else if (moved) this.screen.needsUpdate = true;
    }
    return t;
  }
  update(u: Record<string, THREE.IUniform>, cam: THREE.Camera, centre: THREE.Vector3, px: number, radius: number): void {
    const to = ways.on ? ways.to : null;
    (u.uWay.value as THREE.Vector4).set(to ? ways.k : 0, ways.m, 0, 1.2);
    const z = (u.uWayZ.value as THREE.Vector3).setFromMatrixPosition(cam.matrixWorld).sub(centre).normalize();
    const x = (u.uWayX.value as THREE.Vector3).setFromMatrixColumn(cam.matrixWorld, 1).cross(z).normalize();
    (u.uWayY.value as THREE.Vector3).copy(z).cross(x);
    if (!to) return;
    const from = ways.from ?? to, b = this.of(to), a = this.of(from);
    u.uWayPlacesA.value = a.places; u.uWaySkinA.value = a.skin; u.uWayPlacesB.value = b.places; u.uWaySkinB.value = b.skin; u.uWayFilm.value = this.film; u.uWayScreen.value = this.screen;
    (u.uWayKind.value as THREE.Vector4).set(from.thing.kind, to.thing.kind, from.size * px, to.size * px);
    (u.uWayTurn.value as THREE.Vector4).set(turned(from.thing.kind, from.age), turned(to.thing.kind, to.age), ways.clock, lids(ways.clock));
    (u.uWayLook.value as THREE.Vector2).set(ways.look[0], ways.look[1]);
    const c = ways.change;
    (u.uWaySeed.value as THREE.Vector3).set(...c.seed); (u.uWayIn.value as THREE.Vector4).set(Math.cos(c.side) * c.leads, Math.sin(c.side) * c.leads, c.core, c.twist);
    u.uWayRadius.value = radius;
  }
  dispose(): void { this.made.forEach((t) => { t.places.dispose(); t.skin.dispose(); }); this.made.clear(); this.film?.dispose(); this.film = null; this.screen?.dispose(); this.screen = null; }
}
