import * as THREE from "three";
import { FRAME } from "./frame";
import { swirlAt } from "./swirl";

/**
 * The loose cloud's weight, kept on the middle of the frame (Liam, 2026-12-29: "it looks like nothing is really in the
 * center"): the vortex turns about a fixed point, but its grains gather above it, then below it, a tenth of the window
 * either way over half a minute. A few hundred of them are followed here (swirl.ts's own mirror of the shader), and the
 * cloud is moved slowly against wherever their middle has gone.
 */
export const BALANCE = { grains: 360, perFrame: 60, follow: 0.9, most: 0.22 } as const;

type V2 = [number, number];

/** The weighted middle of points on the screen, as the frame lets them be seen (frame.ts): null when none are. */
export function middleOf(points: readonly (readonly [number, number, number])[], frame: readonly [number, number, number, number]): V2 | null {
  let x = 0, y = 0, w = 0;
  for (const [px, py, size] of points) {
    const d = Math.hypot((px - frame[0]) / frame[2], (py - frame[1]) / frame[3]);
    const s = Math.min(Math.max((d - FRAME.full) / (1 - FRAME.full), 0), 1), k = size * (1 - s * s * (3 - 2 * s));
    x += px * k; y += py * k; w += k;
  }
  return w > 1e-6 ? [x / w, y / w] : null;
}

export class Balance {
  /** How far the cloud is moved (NDC). */
  readonly by: V2 = [0, 0];
  private readonly rest: THREE.Vector3[] = [];
  private readonly at: [number, number, number][] = [];
  private next = 0;
  private readonly p = new THREE.Vector3();

  /** `packed`: the field's aPos (its chaos place is packed 11/10/11 bits over the cloud's box). */
  constructor(packed: ArrayLike<number>, count: number, lo: THREE.Vector3, size: THREE.Vector3) {
    for (let i = 0; i < BALANCE.grains; i++) {
      const v = packed[Math.floor(((i + 0.5) / BALANCE.grains) * count) * 2] >>> 0;
      this.rest.push(new THREE.Vector3((v & 2047) / 2047, ((v >>> 11) & 1023) / 1023, (v >>> 21) / 2047).multiply(size).add(lo));
    }
  }

  /** Each frame: some of the grains are looked up again, and the cloud moves a little against their middle's error. */
  step(o: { time: number; dt: number; centre: THREE.Vector3; home: THREE.Vector3; turn: THREE.Matrix3; radius: number; camera: THREE.Camera; shift: V2; frame: readonly [number, number, number, number]; aim: THREE.Quaternion }): V2 {
    const c: [number, number, number] = [o.centre.x, o.centre.y, o.centre.z];
    for (let k = 0; k < BALANCE.perFrame; k++) {
      const i = this.next; this.next = (i + 1) % BALANCE.grains;
      this.p.copy(this.rest[i]).sub(o.home).applyMatrix3(o.turn).add(o.centre);
      const s = swirlAt([this.p.x, this.p.y, this.p.z], [0.5, 0.5, 0.5], c, o.radius, o.time);
      this.p.set(...s.pos).sub(o.centre).applyQuaternion(o.aim).add(o.centre).project(o.camera);   // (turned as aim.ts turns it)
      this.at[i] = [this.p.x, this.p.y, s.size];
    }
    if (this.at.length < BALANCE.grains) return this.by;
    const [sx, sy] = [o.shift[0] + this.by[0], o.shift[1] + this.by[1]];
    const m = middleOf(this.at.map(([x, y, s]) => [x + sx, y + sy, s] as const), o.frame);
    if (m) {
      const k = 1 - Math.exp(-BALANCE.follow * o.dt);
      [0, 1].forEach((a) => { this.by[a] = Math.min(Math.max(this.by[a] - (m[a] - o.frame[a]) * k, -BALANCE.most), BALANCE.most); });
    }
    return [this.by[0], this.by[1]];
  }
}
