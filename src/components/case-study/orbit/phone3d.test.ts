import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  APP_SCREEN,
  DIST,
  GLASS,
  GLASS_LAYER,
  REST_POSE,
  buildPhone,
  glassFacesCamera,
  insideRoundedRect,
  projectGlass,
  safeArea,
  screenMatrix,
  type PhonePose,
} from "./phone3d";

const VIEW = { width: 1440, height: 900, distance: DIST };
type Pt = [number, number];

/** What the browser does with the layer: the element's matrix3d, then the parent's `perspective: distance` about the view's centre. */
function cssProject(matrix: string, view: typeof VIEW, u: number, v: number): Pt {
  const e = matrix.replace(/^matrix3d\(|\)$/g, "").split(",").map(Number);
  expect(e).toHaveLength(16);
  const w = e[3] * u + e[7] * v + e[15];
  const X = (e[0] * u + e[4] * v + e[12]) / w, Y = (e[1] * u + e[5] * v + e[13]) / w, Z = (e[2] * u + e[6] * v + e[14]) / w;
  const k = view.distance / (view.distance - Z), ox = view.width / 2, oy = view.height / 2;
  return [ox + (X - ox) * k, oy + (Y - oy) * k];
}

/** devices3d.js's own draw, rebuilt with three.js: the camera at DIST, outer (place, pitch, scale) > inner (yaw) > roll,
 *  and buildPhone()'s glass plate projected to view px. Corners: top-left, top-right, bottom-left, bottom-right. */
function glassCorners(pose: PhonePose, view: typeof VIEW): Pt[] {
  const camera = new THREE.PerspectiveCamera(2 * Math.atan(view.height / 2 / view.distance) * 180 / Math.PI, view.width / view.height,
    view.distance - 650, view.distance + 650);
  camera.position.set(0, 0, view.distance);
  camera.updateMatrixWorld();
  const outer = new THREE.Group(), inner = new THREE.Group(), roll = new THREE.Group(), dev = buildPhone();
  outer.position.set(pose.x, -pose.y, 0);
  outer.rotation.x = pose.pitch * Math.PI / 180;
  outer.scale.setScalar(pose.scale);
  inner.rotation.y = pose.yaw * Math.PI / 180;
  roll.rotation.z = pose.roll * Math.PI / 180;
  outer.add(inner); inner.add(roll); roll.add(dev.group);
  outer.updateMatrixWorld(true);
  dev.glass.geometry.computeBoundingBox();
  const b = dev.glass.geometry.boundingBox!;
  return ([[b.min.x, b.max.y], [b.max.x, b.max.y], [b.min.x, b.min.y], [b.max.x, b.min.y]] as Pt[]).map(([x, y]) => {
    const p = new THREE.Vector3(x, y, 0).applyMatrix4(dev.glass.matrixWorld).project(camera);
    return [(p.x + 1) / 2 * view.width, (1 - p.y) / 2 * view.height] as Pt;
  });
}

const layerCorners = (m: string, view = VIEW): Pt[] =>
  ([[0, 0], [GLASS_LAYER.width, 0], [0, GLASS_LAYER.height], [GLASS_LAYER.width, GLASS_LAYER.height]] as Pt[]).map(([u, v]) => cssProject(m, view, u, v));

function expectClose(a: Pt[], b: Pt[], tol: number) {
  a.forEach((p, i) => {
    expect(Math.abs(p[0] - b[i][0])).toBeLessThan(tol);
    expect(Math.abs(p[1] - b[i][1])).toBeLessThan(tol);
  });
}

describe("buildPhone", () => {
  it("has the ScanMySMS phone's glass: 160 x 340, just above the 14-deep body", () => {
    const dev = buildPhone();
    dev.glass.geometry.computeBoundingBox();
    const b = dev.glass.geometry.boundingBox!;
    expect(b.max.x - b.min.x).toBeCloseTo(GLASS.width, 5);
    expect(b.max.y - b.min.y).toBeCloseTo(GLASS.height, 5);
    expect(dev.glass.position.z).toBeCloseTo(GLASS.z, 5);
    expect(dev.width).toBe(172);
    expect(dev.depth).toBe(14);
  });
});

describe("screenMatrix", () => {
  it("at rest, lays the glass layer exactly on buildPhone()'s glass (within 0.5 px)", () => {
    const m = screenMatrix(REST_POSE, VIEW);
    expect(m).toMatch(/^matrix3d\(/);
    expectClose(layerCorners(m), glassCorners(REST_POSE, VIEW), 0.5);
  });

  it("follows the 3D draw at a turned, moved and scaled pose too (within 0.5 px)", () => {
    const pose: PhonePose = { yaw: 18, pitch: 8, roll: -3, x: 120, y: -40, scale: 1.6 };
    const view = { width: 1200, height: 800, distance: DIST };
    expectClose(layerCorners(screenMatrix(pose, view), view), glassCorners(pose, view), 0.5);
  });

  it("at yaw 18 the left edge is taller than the right", () => {
    const [tl, tr, bl, br] = layerCorners(screenMatrix({ ...REST_POSE, yaw: 18 }, VIEW));
    expect(bl[1] - tl[1]).toBeGreaterThan(br[1] - tr[1] + 1);
  });

  it("is pure: the same pose gives the same string", () => {
    const pose: PhonePose = { yaw: 12, pitch: 6, roll: 0, x: 0, y: 0, scale: 1.2 };
    expect(screenMatrix(pose, VIEW)).toBe(screenMatrix({ ...pose }, { ...VIEW }));
  });
});

describe("the safe area (Liam, 5 Dec: the whole screen, never clipped)", () => {
  it("fits the 390 x 844 app below the island, above the home band, centred, at the app's own aspect", () => {
    const r = safeArea();
    const islandBottom = GLASS.island.top + GLASS.island.height;
    expect(r.y).toBeGreaterThan(islandBottom);
    expect(r.y).toBeCloseTo(24, 5);                               // the board's fit: top 24
    expect(GLASS.height - (r.y + r.height)).toBeCloseTo(10, 5);   // bottom 10
    expect(r.x).toBeCloseTo(GLASS.width - r.x - r.width, 5);      // centred
    expect(r.width / r.height).toBeCloseTo(APP_SCREEN.width / APP_SCREEN.height, 6);
  });

  it("the layer holds the app at exactly 390 x 844 px, where the safe area is", () => {
    const r = safeArea(), k = GLASS_LAYER.scale;
    expect(GLASS_LAYER.app.width).toBeCloseTo(APP_SCREEN.width, 6);
    expect(GLASS_LAYER.app.height).toBeCloseTo(APP_SCREEN.height, 6);
    expect(GLASS_LAYER.app.x / k).toBeCloseTo(r.x, 6);
    expect(GLASS_LAYER.app.y / k).toBeCloseTo(r.y, 6);
    expect(GLASS_LAYER.width / k).toBeCloseTo(GLASS.width, 6);
    expect(GLASS_LAYER.height / k).toBeCloseTo(GLASS.height, 6);
  });

  it("at rest, none of the app's four corners falls outside the rounded glass or inside the island", () => {
    const m = screenMatrix(REST_POSE, VIEW);
    const [gtl, gtr, gbl] = layerCorners(m);
    const s = (gtr[0] - gtl[0]) / GLASS.width;   // the glass on screen, in px per glass unit
    const glassOnScreen = { width: gtr[0] - gtl[0], height: gbl[1] - gtl[1], radius: GLASS.radius * s };
    const island = GLASS.island, iw = island.width * s, ih = island.height * s;
    const il = (glassOnScreen.width - iw) / 2, it_ = island.top * s;
    const a = GLASS_LAYER.app;
    const corners = ([[a.x, a.y], [a.x + a.width, a.y], [a.x, a.y + a.height], [a.x + a.width, a.y + a.height]] as Pt[])
      .map(([u, v]) => cssProject(m, VIEW, u, v)).map(([x, y]) => [x - gtl[0], y - gtl[1]] as Pt);
    for (const [x, y] of corners) {
      expect(insideRoundedRect(x, y, glassOnScreen, 1)).toBe(true);
      expect(x > il && x < il + iw && y > it_ && y < it_ + ih).toBe(false);
    }
  });

  it("insideRoundedRect: the glass's own corner is outside, its centre inside", () => {
    expect(insideRoundedRect(1, 1, GLASS)).toBe(false);
    expect(insideRoundedRect(80, 170, GLASS)).toBe(true);
    expect(insideRoundedRect(GLASS.radius, 0.5, GLASS)).toBe(true);
  });
});

describe("glassFacesCamera", () => {
  it("is true at rest and false with the phone's back to the camera", () => {
    expect(glassFacesCamera(REST_POSE, VIEW)).toBe(true);
    expect(glassFacesCamera({ ...REST_POSE, yaw: 180 }, VIEW)).toBe(false);
  });
});

describe("projectGlass", () => {
  it("puts a point of the glass layer where the browser draws it (the hero aims Orbit and the cards with it)", () => {
    const view = { width: 712, height: 1200, distance: DIST };
    for (const pose of [REST_POSE, { yaw: -18, pitch: 8, roll: 0, x: 0, y: 17, scale: 2.55 }, { yaw: 12, pitch: -6, roll: -3, x: -40, y: 60, scale: 1.4 }]) {
      const m = screenMatrix(pose, view);
      for (const [u, v] of [[0, 0], [GLASS_LAYER.width, GLASS_LAYER.height], [GLASS_LAYER.app.x + 195, GLASS_LAYER.app.y + 85]] as Pt[]) {
        const [x, y] = cssProject(m, view, u, v), p = projectGlass(pose, view, u, v);
        expect(Math.abs(p.x - x)).toBeLessThan(0.01);
        expect(Math.abs(p.y - y)).toBeLessThan(0.01);
      }
    }
  });
});

