import * as THREE from "three";
import { describe, expect, test } from "vitest";
import { AIM, Aim, settle } from "./aim";

const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 50); camera.position.set(0, 0, 9); camera.updateMatrixWorld();
const C = new THREE.Vector3();
describe("the vortex faces the skill it is asked for (Liam, 2026-12-29)", () => {
  test("at rest it is as it always was", () => {
    const a = new Aim(); for (let i = 0; i < 60; i++) a.step({ angle: null, hover: false }, camera, C, 1 / 60);
    expect(a.middle.angleTo(new THREE.Quaternion())).toBeLessThan(1e-3); expect(a.mouth).toBe(0);
  });
  test.each([132, 48, 164, 16, -16])("asked for %i degrees, its axis points there", (angle) => {
    const a = new Aim(); for (let i = 0; i < 180; i++) a.step({ angle, hover: true }, camera, C, 1 / 60);
    expect((Math.atan2(a.axis.y, a.axis.x) * 180) / Math.PI).toBeCloseTo(angle, 0); expect(Math.hypot(a.axis.x, a.axis.y)).toBeCloseTo(AIM.tilt, 2); expect(a.axis.z).toBeGreaterThan(0.5);
  });
  test("sand, not water: it never goes past where it is going, there or back (Liam: 'too liquidy, bouncy')", () => {
    const a = new Aim(), far = () => a.axis.x; let last = -Infinity;
    for (let i = 0; i < 240; i++) { a.step({ angle: 0, hover: true }, camera, C, 1 / 60); expect(far()).toBeGreaterThanOrEqual(last - 1e-6); last = far(); expect(a.mouth).toBeLessThanOrEqual(AIM.mouth + 1e-6); }
    for (let i = 0; i < 240; i++) { a.step({ angle: null, hover: false }, camera, C, 1 / 60); expect(far()).toBeLessThanOrEqual(last + 1e-6); last = far(); expect(a.mouth).toBeGreaterThanOrEqual(-1e-6); }
    expect(settle(1, 0, 0, 5, 3)[0]).toBeCloseTo(0, 3);   // (nor on a very slow frame)
  });
});
