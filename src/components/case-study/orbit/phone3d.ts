import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * The code-built phone, ported from the ScanMySMS study (Cyvore Website repo, branch review/sms,
 * site-sms/scripts/inner/devices3d.js: rrShape, slab, plate, buildPhone, its materials and light, DIST = 1100, the matrix3d
 * screen placement and the contact shadow). No model file: the body is rounded extrusions with real bevels.
 *
 * Two layers, one maths. The WebGL canvas draws the body; the app's screen is a DOM layer laid onto the glass with one
 * matrix3d under a CSS `perspective` equal to the camera's focal length (= the distance), exactly the camera's projection.
 * That layer is the GLASS rect (Liam, 5 Dec 2026: the whole screen, never clipped): the phone's own status bar sits in a
 * band below the island's top, the 390x844 app sits in the glass's safe area (below the island, above a home band, clear
 * of the corner radius), centred, contained, on the app's background, so nothing of the app is ever under the glass's
 * rounded corners or its island.
 *
 * World units are the ScanMySMS phone's CSS px (172 x 352 at scale 1). Poses are degrees and CSS px.
 */

// ---------------------------------------------------------------- the pose and the view

/** yaw / pitch / roll in degrees; x / y: the phone's centre from the view's centre in CSS px (y down); scale: 1 = 172 x 352 px. */
export type PhonePose = { yaw: number; pitch: number; roll: number; x: number; y: number; scale: number };
/** The view the phone is drawn in: the stage's size in CSS px and the camera's distance (DIST). */
export type PhoneView = { width: number; height: number; distance: number };
export type Rect = { x: number; y: number; width: number; height: number };

export const REST_POSE: PhonePose = { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, scale: 1 };
/** Camera distance in CSS px (devices3d.js). The CSS perspective is this same number. */
export const DIST = 1100;

/** buildPhone()'s body: 172 x 352, 14 deep, plan radius 32, bevel 3.4. */
export const PHONE = { width: 172, height: 352, depth: 14, radius: 32, bevel: 3.4 } as const;

/**
 * buildPhone()'s glass: plate(160, 340, 26), 0.12 above the body's face (z = depth / 2 + 0.12). The island is the one the
 * approved board drew on this glass (top 6, 15 high, about 52 wide; ScanMySMS's flat CSS island is 46 x 13 at top 6).
 */
export const GLASS = {
  width: 160, height: 340, radius: 26, z: PHONE.depth / 2 + 0.12,
  island: { top: 6, width: 52, height: 15 },
} as const;

/** The raw app screen (CSS px; the loops are this at 2x). */
export const APP_SCREEN = { width: 390, height: 844 } as const;
/** The app's background: the margins of a contained screen blend into it. */
export const APP_BACKGROUND = "#0d1020";

/** The safe area's bands, in glass units: the gap under the island, the home band, the least clearance from the corner arcs. */
const STATUS_GAP = 3, HOME_BAND = 10, CORNER_CLEAR = 1;

const D2R = Math.PI / 180;

// ---------------------------------------------------------------- the safe area (pure)

/** Is (x, y) inside a w x h rounded rect (corner radius r), at least `margin` from its edge? */
export function insideRoundedRect(x: number, y: number, rect: { width: number; height: number; radius: number }, margin = 0): boolean {
  const { width: w, height: h } = rect, r = Math.min(rect.radius, w / 2, h / 2);
  if (x < margin || y < margin || x > w - margin || y > h - margin) return false;
  const cx = Math.min(Math.max(x, r), w - r), cy = Math.min(Math.max(y, r), h - r);
  return Math.hypot(x - cx, y - cy) <= r - margin;
}

type GlassSpec = { width: number; height: number; radius: number; island: { top: number; width: number; height: number } };

/**
 * Where the app screen sits on the glass (glass units, origin at the glass's top-left): below the island and a small gap
 * (the status bar's band), above the home band, centred, at the app's own aspect (object-fit: contain), and shrunk until
 * all four corners clear the glass's corner arcs. On ScanMySMS's glass: top 24, bottom 10, about 141.4 x 306.
 */
export function safeArea(glass: GlassSpec = GLASS, screen: { width: number; height: number } = APP_SCREEN): Rect {
  const aspect = screen.width / screen.height;
  const top = glass.island.top + glass.island.height + STATUS_GAP, band = glass.height - top - HOME_BAND;
  let h = Math.min(band, glass.width / aspect);
  for (let i = 0; i < 400; i++) {
    const w = h * aspect, x = (glass.width - w) / 2, y = top + (band - h) / 2;
    const ok = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].every(([px, py]) => insideRoundedRect(px, py, glass, CORNER_CLEAR));
    if (ok) return { x, y, width: w, height: h };
    h *= 0.995;
  }
  throw new Error("safeArea: no fit");
}

/**
 * The glass layer in element px: sized so the app inside it is exactly 390 x 844 px (crisp text and video), with the glass's
 * radius, the island and the status band at the same scale. `scale` = layer px per glass unit.
 */
function glassLayer() {
  const safe = safeArea(), k = APP_SCREEN.width / safe.width, isl = GLASS.island;
  return {
    width: GLASS.width * k, height: GLASS.height * k, scale: k, radius: GLASS.radius * k,
    app: { x: safe.x * k, y: safe.y * k, width: safe.width * k, height: safe.height * k } as Rect,
    island: { x: (GLASS.width - isl.width) / 2 * k, y: isl.top * k, width: isl.width * k, height: isl.height * k } as Rect,
    statusBand: safe.y * k,
  };
}
export const GLASS_LAYER = glassLayer();

// ---------------------------------------------------------------- the screen's matrix (pure; devices3d.js's draw())

type M4 = number[];   // row-major 4x4
const mul = (a: M4, b: M4): M4 => {
  const o = new Array<number>(16).fill(0);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) o[r * 4 + c] += a[r * 4 + i] * b[i * 4 + c];
  return o;
};
const T = (x: number, y: number, z: number): M4 => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1];
const S = (s: number): M4 => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
const RX = (a: number): M4 => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1]; };
const RY = (a: number): M4 => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]; };
const RZ = (a: number): M4 => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };

/** The glass's world matrix: outer (place, pitch, scale) > inner (yaw) > roll > the glass, as createPhone() builds the scene. */
function glassModel(p: PhonePose): M4 {
  return [T(p.x, -p.y, 0), RX(p.pitch * D2R), S(p.scale), RY(p.yaw * D2R), RZ(p.roll * D2R), T(0, 0, GLASS.z)].reduce(mul);
}

/**
 * The CSS `matrix3d(...)` that lays the glass layer (GLASS_LAYER.width x height px, transform-origin 0 0, at the view's
 * top-left) onto the phone's glass. Its parent needs `perspective: <view.distance>px; perspective-origin: 50% 50%` over the
 * whole view. Element px (u, v) -> glass-local (u / k - W/2, H/2 - v / k) -> world -> camera -> view px with z + f, as in
 * devices3d.js: the camera's fov is 2 atan(h/2 / distance), so its focal length in px is the distance.
 */
export function screenMatrix(pose: PhonePose, view: PhoneView): string {
  const k = GLASS_LAYER.scale;
  const L: M4 = [1 / k, 0, 0, -GLASS.width / 2, 0, -1 / k, 0, GLASS.height / 2, 0, 0, 1 / k, 0, 0, 0, 0, 1];
  // view px: x right from the left edge, y down from the top, z toward the viewer from the perspective plane (camera z - distance + f)
  const V: M4 = [1, 0, 0, view.width / 2, 0, -1, 0, view.height / 2, 0, 0, 1, 0, 0, 0, 0, 1];
  const F = mul(mul(V, glassModel(pose)), L);
  const cols: number[] = [];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) cols.push(+F[r * 4 + c].toPrecision(9));
  return `matrix3d(${cols.join(",")})`;
}

/** Where a point of the glass layer (element px, as screenMatrix lays it) shows in the view, after the perspective. */
export function projectGlass(pose: PhonePose, view: PhoneView, u: number, v: number): { x: number; y: number } {
  const k = GLASS_LAYER.scale;
  const L: M4 = [1 / k, 0, 0, -GLASS.width / 2, 0, -1 / k, 0, GLASS.height / 2, 0, 0, 1 / k, 0, 0, 0, 0, 1];
  const V: M4 = [1, 0, 0, view.width / 2, 0, -1, 0, view.height / 2, 0, 0, 1, 0, 0, 0, 0, 1];
  const F = mul(mul(V, glassModel(pose)), L);
  const X = F[0] * u + F[1] * v + F[3], Y = F[4] * u + F[5] * v + F[7], Z = F[8] * u + F[9] * v + F[11];
  const s = view.distance / (view.distance - Z), ox = view.width / 2, oy = view.height / 2;
  return { x: ox + (X - ox) * s, y: oy + (Y - oy) * s };
}

/** How squarely the glass faces the camera: the cosine between its normal and the way to the camera (1 square on, 0
    edge-on, < 0 its back to us). */
export function glassFacing(pose: PhonePose, view: PhoneView): number {
  const m = glassModel(pose);
  const n = [m[2], m[6], m[10]], len = Math.hypot(n[0], n[1], n[2]) || 1;
  const to = [-m[3], -m[7], view.distance - m[11]], tl = Math.hypot(to[0], to[1], to[2]) || 1;
  return (n[0] * to[0] + n[1] * to[1] + n[2] * to[2]) / (len * tl);
}
/** The glass's facing below which the screen layer is hidden (devices3d.js shows it only when it faces the camera). */
export const FACING_MIN = 0.03;
/** Is the glass turned toward the camera (devices3d.js shows the screen layer only then)? */
export function glassFacesCamera(pose: PhonePose, view: PhoneView): boolean {
  return glassFacing(pose, view) > FACING_MIN;
}
/** How much of the screen layer shows (0..1): none until the glass faces the camera, then easing in as it comes round
    (full from about 70° off square on), so a phone turning to face us never pops its screen in. */
export function glassOpacity(pose: PhonePose, view: PhoneView): number {
  const x = Math.max(0, Math.min(1, (glassFacing(pose, view) - FACING_MIN) / 0.3));
  return x * x * (3 - 2 * x);
}

/** The glass's reflection slides with the turn (devices3d.js), in glass-layer px. */
export function sheenOffset(pose: PhonePose): number {
  return Math.round((-pose.yaw * D2R * 140 + pose.pitch * D2R * 40) * 2) / 2 * GLASS_LAYER.scale;
}

// ---------------------------------------------------------------- the body (devices3d.js, ported)

export function hasWebGL2(): boolean {
  try {
    const g = document.createElement("canvas").getContext("webgl2");
    if (!g) return false;
    g.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function rrShape(w: number, h: number, r: number): THREE.Shape {
  r = Math.max(0.01, Math.min(r, w / 2, h / 2));
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
/** A rounded slab w x h (plan), d thick, plan corner radius r, edge bevel b; centred; groups: 0 = faces, 1 = edges. */
function slab(w: number, h: number, d: number, r: number, b: number): THREE.BufferGeometry {
  const depth = Math.max(0.01, d - 2 * b);
  const g = new THREE.ExtrudeGeometry(rrShape(w - 2 * b, h - 2 * b, r - b), { depth, bevelEnabled: true,
    bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 20 });
  g.translate(0, 0, -depth / 2);
  g.deleteAttribute("uv");
  return toCreasedNormals(g, Math.PI / 3);
}
/** A flat rounded rectangle, UVs over the full w x h. */
function plate(w: number, h: number, r: number): THREE.BufferGeometry {
  const g = new THREE.ShapeGeometry(rrShape(w, h, r), 20), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
  return g;
}

/** The back camera, in phone units (the phone is 172 wide): the plate's size and corner, its inset from the corner, how
 *  far it and the lens barrels stand off the back, the barrels' and lens elements' radii, the lenses' diagonal offset. */
export const CAMERA = {
  plate: 74, plateRadius: 20, plateDepth: 2.4, inset: 8,
  barrel: 14, barrelDepth: 4.4, element: 5.2, lensOffset: 15, flash: 4.4,
} as const;

export type PhoneMaterials = Record<"body" | "rim" | "off" | "glass" | "lens" | "lensGlass" | "flash", THREE.MeshPhysicalMaterial>;
/** devices3d.js's phone materials: the navy body, its metal rim, the glass under the screen, the lens glass. */
export function phoneMaterials(): PhoneMaterials {
  return {
    body: new THREE.MeshPhysicalMaterial({ color: 0x14172a, roughness: 0.4, metalness: 0.1, clearcoat: 0.55, clearcoatRoughness: 0.3 }),
    rim: new THREE.MeshPhysicalMaterial({ color: 0x323856, roughness: 0.28, metalness: 0.65, clearcoat: 0.35, clearcoatRoughness: 0.2 }),
    off: new THREE.MeshPhysicalMaterial({ color: 0x080a12, roughness: 0.12, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b0d18, roughness: 0.06, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }),
    // the lens element seen through the glass: a deep blue-violet coating; the flash: a pale frosted disc (no light of its own)
    lens: new THREE.MeshPhysicalMaterial({ color: 0x1b1e52, roughness: 0.14, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }),
    lensGlass: new THREE.MeshPhysicalMaterial({ color: 0x030408, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03 }),
    flash: new THREE.MeshPhysicalMaterial({ color: 0xcfc9bd, roughness: 0.45, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
  };
}

/** devices3d.js buildPhone(): the body, the glass plate (the screen's anchor), the side buttons, the camera plate and lenses. */
export function buildPhone(M: PhoneMaterials = phoneMaterials()) {
  const W = PHONE.width, H = PHONE.height, Tk = PHONE.depth, z = Tk / 2, g = new THREE.Group();
  g.add(new THREE.Mesh(slab(W, H, Tk, PHONE.radius, PHONE.bevel), [M.body, M.rim]));
  const glass = new THREE.Mesh(plate(GLASS.width, GLASS.height, GLASS.radius), M.off); glass.position.z = GLASS.z; g.add(glass);
  const btn = (len: number, x: number, y: number) => { const m = new THREE.Mesh(slab(3.4, len, 5, 1.6, 0.9), [M.rim, M.rim]); m.position.set(x, y, 0); g.add(m); };
  btn(14, -W / 2 - 0.4, 112); btn(30, -W / 2 - 0.4, 78); btn(30, -W / 2 - 0.4, 40); btn(50, W / 2 + 0.4, 62);
  // the camera (Liam, 5 Dec: bigger, the lenses standing well proud, as on a real iPhone; no logo): a raised plate about
  // 43% of the width, two deep metal barrels with dark glass set into them (each its lens element), a flash and a mic.
  // Seen from the back: lenses top-left and bottom-right, flash top-right, mic bottom-left (x is mirrored on the back).
  const P = CAMERA, cx = W / 2 - P.inset - P.plate / 2, cy = H / 2 - P.inset - P.plate / 2;
  const back = -z - P.plateDepth;   // the plate's top
  const pl = new THREE.Mesh(slab(P.plate, P.plate, P.plateDepth, P.plateRadius, 1.1), [M.body, M.rim]);
  pl.position.set(cx, cy, -z - P.plateDepth / 2); g.add(pl);
  const disc = (r: number, m: THREE.Material, x: number, y: number, at: number) => {
    const d = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateY(Math.PI), m); d.position.set(x, y, at); g.add(d);
  };
  const o = P.lensOffset;
  for (const [dx, dy] of [[o, o], [-o, -o]]) {
    const x = cx + dx, y = cy + dy, top = back - P.barrelDepth;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(P.barrel, P.barrel, P.barrelDepth, 48, 1, true).rotateX(Math.PI / 2), M.rim);
    barrel.position.set(x, y, back - P.barrelDepth / 2); g.add(barrel);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(P.barrel - 0.8, 0.8, 12, 48), M.rim); lip.position.set(x, y, top); g.add(lip);
    disc(P.barrel - 1.6, M.lensGlass, x, y, top + 0.6);    // the black glass, set into the barrel
    const ring = new THREE.Mesh(new THREE.TorusGeometry(P.element + 2.2, 0.5, 10, 48), M.rim); ring.position.set(x, y, top + 0.5); g.add(ring);
    disc(P.element, M.lens, x, y, top + 0.55);             // the lens element, inside its ring
  }
  disc(P.flash, M.flash, cx - o, cy + o, back - 0.12);
  disc(1.3, M.glass, cx + o, cy - o, back - 0.12);         // the mic
  return { group: g, glass, bottom: -H / 2, depth: Tk, width: W };
}

// ---------------------------------------------------------------- the renderer

export interface PhoneHandle {
  setPose(p: PhonePose): void;
  /** The view's size in CSS px (the stage's box); the camera follows devices3d.js (fov from DIST). */
  setSize(width: number, height: number): void;
  render(): void;
  /**
   * Readies the light (the room's environment, PMREM) and compiles every shader, each in a task of its own after
   * createPhone, so building a phone never holds the main thread long enough to stall a scroll (the shaders compile in
   * the background where the browser can: KHR_parallel_shader_compile, renderer.compileAsync). Draw once it resolves.
   */
  prepare(): Promise<void>;
  onContextLost(cb: () => void): void;
  dispose(): void;
}

/** The next task (a macrotask): work after it runs apart from what came before. */
const nextTask = () => new Promise<void>((r) => setTimeout(r, 0));

/** The contact shadow's colour: neutral, a near-black from Orbit's night (the source tints it by panel colour; never here). */
const SHADOW = new THREE.Color(APP_BACKGROUND).multiplyScalar(0.32);
const SHADOW_GAP = 22;

/**
 * One WebGLRenderer on `canvas` (one context): devices3d.js's light (RoomEnvironment at 0.75, a warm key, a cool fill, a
 * white rim from behind), ACES at 1.05, a transparent clear, so Orbit's night shows through. Draws only when asked (the
 * stage calls render() while in view). `reduceMotion`: kept for the interface; the stage shows the still instead and never
 * builds a phone under reduced motion.
 */
export function createPhone(canvas: HTMLCanvasElement, opts: { reduceMotion: boolean; shadow?: boolean }): PhoneHandle {
  void opts.reduceMotion;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const lostCbs = new Set<() => void>();
  let lost = false, disposed = false;
  const onLost = (e: Event) => { e.preventDefault(); lost = true; lostCbs.forEach((cb) => cb()); };
  canvas.addEventListener("webglcontextlost", onLost);

  const scene = new THREE.Scene();
  let env: THREE.Texture | null = null, prepared: Promise<void> | null = null;   // the light comes in prepare()
  scene.environmentIntensity = 0.75;
  const key = new THREE.DirectionalLight(0xfff3e6, 2.3); key.position.set(-0.55, 0.85, 1);
  const fill = new THREE.DirectionalLight(0xe2e8ff, 0.6); fill.position.set(1, 0.05, 0.55);
  const rim = new THREE.DirectionalLight(0xffffff, 2.2); rim.position.set(0.6, 0.7, -1);
  scene.add(key, fill, rim);
  const camera = new THREE.PerspectiveCamera(20, 1, DIST - 650, DIST + 650);
  camera.position.set(0, 0, DIST);

  const M = phoneMaterials(), dev = buildPhone(M);
  const outer = new THREE.Group(), inner = new THREE.Group(), roll = new THREE.Group();   // outer: place, pitch, scale; inner: yaw
  outer.add(inner); inner.add(roll); roll.add(dev.group); scene.add(outer);

  // the contact shadow (alphaMap reads the green channel): a soft radial pool under the phone, in the pitched frame, not the yawed one
  const shCanvas = document.createElement("canvas"); shCanvas.width = shCanvas.height = 256;
  const x = shCanvas.getContext("2d");
  if (x) {
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (let i = 0; i <= 10; i++) { const t = i / 10, v = Math.round(255 * Math.pow(1 - t, 2.2) * (1 - t * 0.15)); g.addColorStop(t, `rgb(${v},${v},${v})`); }
    x.fillStyle = "#000"; x.fillRect(0, 0, 256, 256); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  }
  const shTex = new THREE.CanvasTexture(shCanvas);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: SHADOW, alphaMap: shTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.5 }));
  shadow.position.y = dev.bottom - SHADOW_GAP; shadow.renderOrder = -1; shadow.visible = opts.shadow !== false;
  outer.add(shadow);

  let view: PhoneView = { width: 1, height: 1, distance: DIST };
  return {
    setSize(width, height) {
      view = { width: Math.max(1, width), height: Math.max(1, height), distance: DIST };
      renderer.setSize(view.width, view.height, false);
      camera.aspect = view.width / view.height;
      camera.fov = 2 * Math.atan(view.height / 2 / DIST) / D2R;
      camera.updateProjectionMatrix();
    },
    setPose(p) {
      outer.position.set(p.x, -p.y, 0);
      outer.rotation.x = p.pitch * D2R;
      outer.scale.setScalar(p.scale);
      inner.rotation.y = p.yaw * D2R;
      roll.rotation.z = p.roll * D2R;
      // the footprint follows the turn (devices3d.js): its width and depth as seen from above
      const c = Math.abs(Math.cos(p.yaw * D2R)), s = Math.abs(Math.sin(p.yaw * D2R));
      const fx = dev.width * c + dev.depth * s, fz = dev.width * s + dev.depth * c;
      shadow.scale.set(fx * 1.25 + 26, 1, fz * 1.4 + 120);
    },
    render() {
      if (lost || disposed) return;
      renderer.render(scene, camera);
    },
    prepare() {
      return (prepared ??= (async () => {
        await nextTask();
        if (lost || disposed) return;
        const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
        env = pmrem.fromScene(room, 0.04).texture;
        scene.environment = env;
        pmrem.dispose(); room.dispose();
        await nextTask();
        if (lost || disposed) return;
        await renderer.compileAsync(scene, camera);
      })());
    },
    onContextLost(cb) { lostCbs.add(cb); },
    dispose() {
      if (disposed) return;
      disposed = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      lostCbs.clear();
      scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); });
      Object.values(M).forEach((m) => m.dispose());
      (shadow.material as THREE.Material).dispose(); shTex.dispose(); env?.dispose();
      // (no forceContextLoss: a remount (React's dev double effect, a route back) takes the same canvas's context again; a
      // lost one can't be reused. The context goes with the canvas.)
      renderer.dispose();
    },
  };
}
