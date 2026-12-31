import * as THREE from "three";
import { describe, expect, test } from "vitest";
import { Balance, middleOf } from "./balance";

const FRAME: [number, number, number, number] = [0, 0, 0.6, 1.2];
describe("the cloud's weight stays in the middle (Liam, 2026-12-29)", () => {
  test("what the frame hides doesn't count", () => {
    expect(middleOf([[0.1, 0.1, 1], [2, 2, 1]], FRAME)).toEqual([0.1, 0.1]);
    expect(middleOf([[2, 2, 1]], FRAME)).toBeNull();
  });
  test("over a minute and a half its middle is never more than 3% of the window off", () => {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const n = 4000, packed = new Uint32Array(n * 2);
    for (let i = 0; i < n; i++) packed[i * 2] = ((Math.floor(rnd() * 2047)) | (Math.floor(rnd() * 1023) << 11) | (Math.floor(rnd() * 2047) << 21)) >>> 0;
    const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 50); camera.position.set(0, 0, 9); camera.updateMatrixWorld();
    const b = new Balance(packed, n, new THREE.Vector3(-2, -2, -2), new THREE.Vector3(4, 4, 4));
    const o = { dt: 1 / 30, centre: new THREE.Vector3(), home: new THREE.Vector3(), turn: new THREE.Matrix3(), radius: 2, camera, shift: [0, 0] as [number, number], frame: FRAME, aim: new THREE.Quaternion() };
    let worst = 0;
    for (let t = 0; t < 90; t += 1 / 30) {
      const by = b.step({ ...o, time: t });
      const at = (b as unknown as { at: [number, number, number][] }).at;
      if (t > 6) { const m = middleOf(at.map(([x, y, s]) => [x + by[0], y + by[1], s] as const), FRAME)!; worst = Math.max(worst, Math.abs(m[0]), Math.abs(m[1])); }
    }
    expect(worst / 2).toBeLessThan(0.03);
  }, 20000);
});
