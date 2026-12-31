import { DataUtils } from "three";

/**
 * The six things the hero's sand becomes, as places for its grains (Liam, 2026-12-30: "I want to have the things spinning
 * around themselves"): Orbit, solid, his spheres circling him on his app's own rings; Cyvore's cat, cut out of its pixels
 * with some thickness; Nordic Logic's mark before its grid of dots, a wave of light going through it; After Heartbreaks,
 * the film itself playing in the sand; the single on a spinning record; the Brahma pendant, from its own model. In units of the thing's
 * half height, y up, z toward the viewer. three/sand/ways.ts moves and lights them.
 */
export const KEYS = ["apps", "websites", "brands", "films", "music", "3d"] as const;
/** How each one moves (ways.ts reads these as numbers). */
export const KIND = { orbit: 1, solid: 2, mark: 3, film: 4, record: 5, phone: 6 } as const;

export const PLACES = [512, 512] as const;
const N = PLACES[0] * PLACES[1];

export interface Thing {
  kind: number;
  /** Half its width and height, for fitting it in and for the cursor (units). */ w: number; h: number;
  /** half floats: x, y, z, and which part it is */ places: Uint16Array;
  /** its colour (sRGB), then in the lower half of the picture its normal */ skin: Uint8Array;
  video?: HTMLVideoElement;
  /** what its screen shows `age` seconds in (true: something moved) */ screen?: { canvas: HTMLCanvasElement; draw: (age: number) => boolean };
  /** how long it stays, when it has something to tell (s) */ stay?: number;
}

export type Breathe = () => Promise<void>;
type Put = (x: number, y: number, z: number, part: number, rgb: readonly number[], n: readonly [number, number, number]) => void;

/** Even all over, whatever share of it is drawn (the sand draws its first so-many grains): each next one falls in the widest
 *  gap. Two directions along a surface, and a third by chance. */
function evenly(): () => [number, number, number] {
  let a = Math.random(), b = Math.random();
  return () => { a = (a + 0.7548776662466927) % 1; b = (b + 0.5698402909980532) % 1; return [a, b, Math.random()]; };
}

/** Fills every place: `at(i, put)` puts the i-th. In slices, so it never holds a frame up. */
export async function evenFill(breathe: Breathe, at: (i: number, put: Put) => void): Promise<Pick<Thing, "places" | "skin">> {
  const places = new Uint16Array(N * 4), skin = new Uint8Array(N * 8), half = DataUtils.toHalfFloat;
  let j = 0;
  const put: Put = (x, y, z, part, rgb, n) => {
    places[j * 4] = half(x); places[j * 4 + 1] = half(y); places[j * 4 + 2] = half(z); places[j * 4 + 3] = half(part);
    skin[j * 4] = rgb[0]; skin[j * 4 + 1] = rgb[1]; skin[j * 4 + 2] = rgb[2]; skin[j * 4 + 3] = 255;
    for (const c of [0, 1, 2]) skin[(N + j) * 4 + c] = Math.round((n[c] * 0.5 + 0.5) * 255);
  };
  for (let i = 0; i < N; i++) { if (i % 16384 === 16383) await breathe(); j = i; at(i, put); }
  return { places, skin };
}

const TAU = Math.PI * 2;
const onBall = (u: number, v: number): [number, number, number] => { const y = u * 2 - 1, a = v * TAU, r = Math.sqrt(1 - y * y); return [r * Math.cos(a), y, r * Math.sin(a)]; };

// ---------- Orbit ----------
/** From his app (js/field.js, js/orbit.js): his orange and ink, and his eyes. Here a unit is his head's radius. */
export const ORBIT = { being: [255, 138, 76], ink: [23, 26, 46], eye: { x: 0.37, y: 0.09, rx: 0.15, ry: 0.23 }, spheres: 10, sphere: (i: number) => 0.17 + 0.04 * (i % 3) } as const;
export function orbit(breathe: Breathe): Promise<Thing> {
  const { eye } = ORBIT, weights = [11, 1, 0.9, ...Array.from({ length: ORBIT.spheres }, (_, i) => 13 * ORBIT.sphere(i) ** 2)];
  const total = weights.reduce((a, b) => a + b); const ends = weights.map(((s) => (w: number) => (s += w / total))(0));
  const part = evenly(), own = weights.map(evenly);   // (each part even by itself)
  return evenFill(breathe, (_, put) => {
    const u = part()[0]; let k = ends.findIndex((e) => u < e); if (k < 0) k = 0;
    const [a, b, c] = own[k]();
    if (k === 0) { const n = onBall(a, b); return put(...n, 0, ORBIT.being, n); }
    if (k === 1) {   // his ears: a soft cone each, up and to the side
      const sg = c < 0.5 ? -1 : 1, lean = 0.86 * sg, q = Math.sqrt(a), t = b * TAU, r = 0.25 * q, up = 0.93 + 0.36 * (1 - q) - 0.05 * (1 - q) ** 6;
      const o: [number, number, number] = [Math.sin(lean), Math.cos(lean), 0], s: [number, number, number] = [Math.cos(lean), -Math.sin(lean), 0];
      const x = Math.cos(t), z = Math.sin(t), n: [number, number, number] = [o[0] * 0.55 + s[0] * x * 0.83, o[1] * 0.55 + s[1] * x * 0.83, z * 0.83];
      return put(o[0] * up + s[0] * r * x, o[1] * up + s[1] * r * x, r * z, 0, ORBIT.being, n);
    }
    if (k === 2) {   // his eyes: on the head, a hair in front of it (parts 11 and 12: they blink)
      const right = c < 0.5, q = Math.sqrt(a), t = b * TAU, x = (right ? eye.x : -eye.x) + eye.rx * q * Math.cos(t), y = eye.y + eye.ry * q * Math.sin(t), z = Math.sqrt(1.035 ** 2 - x * x - y * y);
      return put(x, y, z, right ? 12 : 11, ORBIT.ink, [x, y, z]);
    }
    const n = onBall(a, b), r = ORBIT.sphere(k - 3);   // his spheres, round their own middles: ways.ts carries them round him
    put(n[0] * r, n[1] * r, n[2] * r, k - 2, ORBIT.being, n);
  }).then((t) => ({ ...t, kind: KIND.orbit, w: 2.35, h: 1.3 }));
}

// ---------- cut out of a flat picture, with thickness ----------
export interface Raster { w: number; h: number; data: Uint8ClampedArray }
export interface Face { x: number; y: number; nx: number; ny: number; nz: number }
/** Every side of every filled cell that shows: its front, its back, and where a neighbour is empty. */
export function facesOf({ w, h, data }: Raster): { flat: Face[]; sides: Face[] } {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 127, flat: Face[] = [], sides: Face[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!on(x, y)) continue;
    flat.push({ x, y, nx: 0, ny: 0, nz: 1 }, { x, y, nx: 0, ny: 0, nz: -1 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on(x + dx, y + dy)) sides.push({ x, y, nx: dx, ny: -dy, nz: 0 });
  }
  return { flat, sides };
}
/** `deep`: half its thickness, in cells. Gives one point on it: x, y, z in half heights of `r`. */
export function cutter(r: Raster, deep: number) {
  const { flat, sides } = facesOf(r), share = flat.length / (flat.length + sides.length * deep * 2), H = r.h / 2, which = evenly(), front = evenly(), side = evenly();
  const on = (x: number, y: number) => r.data[(y * r.w + x) * 4 + 3] > 127;
  return (): { p: [number, number, number]; n: [number, number, number]; rgb: number[] } => {
    let x: number, y: number, z: number, n: [number, number, number], cx: number, cy: number;
    if (which()[0] < share || !sides.length) {
      let c: number;
      do { const [a, b, e] = front(); x = a * r.w; y = b * r.h; c = e; cx = Math.floor(x); cy = Math.floor(y); } while (!on(cx, cy));
      z = c < 0.5 ? deep : -deep; n = [0, 0, Math.sign(z)];
    } else {
      const [a, b, e] = side(), f = sides[Math.floor(e * sides.length)]; cx = f.x; cy = f.y; n = [f.nx, f.ny, 0];
      x = f.nx ? f.x + (f.nx + 1) / 2 : f.x + b; y = f.ny ? f.y + (1 - f.ny) / 2 : f.y + b; z = (a * 2 - 1) * deep;
    }
    const c = (cy * r.w + cx) * 4;
    return { p: [(x - r.w / 2) / H, (H - y) / H, z / H], n, rgb: [r.data[c], r.data[c + 1], r.data[c + 2]] };
  };
}
async function picture(src: string): Promise<HTMLImageElement> { const im = new Image(); im.src = src; await im.decode(); return im; }
function raster(im: HTMLImageElement, cut: [number, number, number, number], w: number, h: number): Raster {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true })!;
  x.imageSmoothingEnabled = w !== cut[2]; x.drawImage(im, ...cut, 0, 0, w, h);
  return { w, h, data: x.getImageData(0, 0, w, h).data };
}

/** (his outline, lifted off the black page) */
const INK = [66, 54, 78];
export async function cat(breathe: Breathe): Promise<Thing> {
  const cut = cutter(raster(await picture("/hero/cat.png"), [2, 56, 31, 25], 31, 25), 2.2);   // (he sits: one cell of his sheet, a pixel a cell)
  return { ...(await evenFill(breathe, (_, put) => { const { p, n, rgb } = cut(); put(...p, 0, rgb[0] + rgb[1] + rgb[2] < 200 ? INK : rgb, n); })), kind: KIND.solid, w: 1.4, h: 1.14 };
}

// ---------- the mark before its grid ----------
export const GRID = { step: 0.118, dot: 0.017, z: -0.5, w: 1.62, h: 1.06 } as const;
export async function mark(breathe: Breathe): Promise<Thing> {
  const im = await picture("/hero/teaser/shape-brands.png"), cut = cutter(raster(im, [0, 0, im.width, im.height], 184, 160), 11), S = 0.6;
  const dots: [number, number][] = [], { step, w, h } = GRID;
  for (let y = -Math.floor(h / step); y * step <= h; y++) for (let x = -Math.floor(w / step); x * step <= w; x++) if ((x * step / w) ** 2 + (y * step / h) ** 2 <= 1) dots.push([x * step, y * step]);
  const spot = evenly();
  return {
    ...(await evenFill(breathe, (i, put) => {
      if (i % 5 < 2) {   // (part 1: a dot; ways.ts finds its middle again from the grid)
        const [a, b, c] = spot(), [x, y] = dots[Math.floor(c * dots.length)], n = onBall(a, b);
        return put(x + n[0] * GRID.dot, y + n[1] * GRID.dot, GRID.z + n[2] * GRID.dot, 1, [226, 214, 206], [0, 0, 1]);
      }
      const { p, n, rgb } = cut(); put(p[0] * S, p[1] * S, p[2] * S, 0, rgb, n);
    })), kind: KIND.mark, w, h,
  };
}

// ---------- the film ----------
/** Its picture's shape (film.mp4: scripts/hero/cut-film.sh: the drums and the bass; Liam, 2026-12-30: "something with more action"). */
export const FILM = 1.45;
export async function film(breathe: Breathe): Promise<Thing> {
  const video = document.createElement("video"); Object.assign(video, { src: "/hero/teaser/film.mp4", muted: true, loop: true, playsInline: true, preload: "auto" });
  const spot = evenly();
  const made = await evenFill(breathe, (_, put) => {   // (even all over; what is black in the film is left empty: ways.ts)
    const [a, b, c] = spot(); put((a * 2 - 1) * FILM, b * 2 - 1, (c - 0.5) * 0.04, 0, [255, 255, 255], [0, 0, 1]);
  });
  return { ...made, kind: KIND.film, w: 1.24, h: 1, video };
}

// ---------- the record: its grooves drawn in sand, the single's cover on its label ----------
/** Its label's radius, its grooves, and how long it takes to go round (s): 33 a minute, as a record does. */
export const RECORD = { label: 0.46, hole: 0.03, rings: 24, round: 1.8 } as const;
export async function record(breathe: Breathe): Promise<Thing> {
  const im = await picture("/hero/record.webp"), S = im.width, { data } = raster(im, [0, 0, S, S], S, S), OWN = 0.56;   // (the label's share of that picture)
  const { label, hole, rings } = RECORD, spot = evenly(), step = (1 - label) / rings;
  const made = await evenFill(breathe, (_, put) => {
    const [a, b, c] = spot(), t = b * TAU; let r = Math.sqrt(hole * hole + a * (1 - hole * hole));
    if (r < label) {
      const q = ((r / label) * OWN * S) / 2, o = (Math.floor(S / 2 - q * Math.sin(t)) * S + Math.floor(S / 2 + q * Math.cos(t))) * 4;
      return put(r * Math.cos(t), r * Math.sin(t), 0.012, 1, [data[o], data[o + 1], data[o + 2]], [0, 0, 1]);
    }
    r = label + step * (Math.min(Math.floor((r - label) / step), rings - 1) + 0.5 + (c - 0.5) * 0.42);   // (into the nearest groove)
    put(r * Math.cos(t), r * Math.sin(t), 0, 0, [92, 78, 76], [0, 0, 1]);
  });
  return { ...made, kind: KIND.record, w: 1.02, h: 0.86 };
}

// ---------- the pendant: points on its own model (scripts/hero/bake-pendant-sand.mjs) ----------
export async function pendant(breathe: Breathe): Promise<Thing> {
  const v = new DataView(await (await fetch("/hero/teaser/pendant-sand.bin")).arrayBuffer()), n = v.byteLength / 8;
  const made = await evenFill(breathe, (i, put) => {
    const o = (i % n) * 8, j = () => (Math.random() - 0.5) * (i < n ? 0 : 0.012), l = 0.25 + (0.75 * v.getUint8(o + 7)) / 109;
    put(v.getInt8(o) / 254 + j(), v.getInt16(o + 2, true) / 32767 + j(), v.getInt8(o + 1) / 254 + j(), 1, [Math.min(l * 196, 255), Math.min(l * 142, 255), Math.min(l * 74, 255)], [v.getInt8(o + 4) / 127, v.getInt8(o + 5) / 127, v.getInt8(o + 6) / 127]);
  });
  return { ...made, kind: KIND.solid, w: 0.39, h: 1 };
}

/** In the order of the words. */
export const MAKERS: readonly ((b: Breathe) => Promise<Thing>)[] = [orbit, cat, mark, film, record, pendant];
