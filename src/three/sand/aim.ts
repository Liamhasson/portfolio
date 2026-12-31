import * as THREE from "three";
import { SWIRL } from "./swirl";

/**
 * The vortex faces the skill it is asked for (Liam, 2026-12-29: "the middle of the vortex needs to aim towards where we
 * are hovering"): the whole cloud turns, as one heavy body, until its axis points at that place on the ring, and opens
 * along the axis, from its middle out to the mouth. It is sand, not water: it eases to where it is going, never past it,
 * and holds still there; its outside follows its middle a little later.
 */
export const AIM = {
  pace: 4.4,       // 1/s: how fast it turns (critically damped: it arrives in about a second and never swings back)
  lag: 5,          // 1/s: how closely the outside follows the middle
  tilt: 0.5,      // how far the axis leans from the lens toward the ring (its sine), for a skill
  round: 0.6,      // how much of the way it goes when it is only going round by itself
  mouth: 0.32,      // the opening's radius at the mouth (cloud radii)
  throat: 0.5,    // the opening at the middle, beside the mouth's
  dark: 0.82,      // how much less light comes down it: it reads as a way in, not as thinner sand
} as const;

/** One value easing to another with no overshoot: [value, speed] a step on. */
export function settle(x: number, v: number, to: number, w: number, dt: number): [number, number] {
  const e = Math.exp(-w * dt), d = x - to, k = (v + w * d) * dt;
  return [to + (d + k) * e, (v - w * k) * e];
}

export interface AimAsk { /** Degrees on the ring; null: at rest. */ angle: number | null; hover: boolean }

export class Aim {
  /** The axis across the view (right, up), for the middle and the outside: the third part is toward the lens. */
  private readonly now = new THREE.Vector2(); private readonly speed = new THREE.Vector2(); private readonly rim = new THREE.Vector2();
  private readonly restAxis = new THREE.Vector3(...SWIRL.axis).normalize();
  private started = false;
  private mouthV = 0; private heldV = 0;
  /** The opening (cloud radii), and 0..1: held for the visitor. */
  mouth = 0; held = 0;
  readonly axis = new THREE.Vector3(0, 0, 1);
  readonly middle = new THREE.Quaternion(); readonly outside = new THREE.Quaternion();

  step(ask: AimAsk, camera: THREE.Camera, centre: THREE.Vector3, dt: number): void {
    // (seen from the cloud's own middle: it needn't stand on the lens's axis)
    const rz = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld).sub(centre).normalize();
    const rx = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).cross(rz).normalize(), ry = rz.clone().cross(rx);
    const rest = new THREE.Vector2(this.restAxis.dot(rx), this.restAxis.dot(ry));
    if (!this.started) { this.started = true; this.now.copy(rest); this.rim.copy(rest); }
    const to = rest.clone();
    if (ask.angle !== null) {
      const t = (ask.angle * Math.PI) / 180, lean = AIM.tilt;
      to.lerp(new THREE.Vector2(Math.cos(t) * lean, Math.sin(t) * lean), ask.hover ? 1 : AIM.round);
    }
    [this.now.x, this.speed.x] = settle(this.now.x, this.speed.x, to.x, AIM.pace, dt);
    [this.now.y, this.speed.y] = settle(this.now.y, this.speed.y, to.y, AIM.pace, dt);
    this.rim.lerp(this.now, 1 - Math.exp(-AIM.lag * dt));
    const on = ask.hover && ask.angle !== null;
    [this.mouth, this.mouthV] = settle(this.mouth, this.mouthV, on ? AIM.mouth : 0, on ? 5 : 3, dt);
    [this.held, this.heldV] = settle(this.held, this.heldV, on ? 1 : 0, 4, dt);
    const world = (v: THREE.Vector2) => rx.clone().multiplyScalar(v.x).addScaledVector(ry, v.y).addScaledVector(rz, Math.sqrt(Math.max(1 - v.lengthSq(), 0.05))).normalize();
    this.axis.copy(world(this.now));
    this.middle.setFromUnitVectors(this.restAxis, this.axis);
    this.outside.setFromUnitVectors(this.restAxis, world(this.rim));
  }

  write(u: Record<string, THREE.IUniform>, radius: number): void {
    const { middle: a, outside: b, axis } = this;
    (u.uAimA.value as THREE.Vector4).set(a.x, a.y, a.z, a.w); (u.uAimB.value as THREE.Vector4).set(b.x, b.y, b.z, b.w);
    (u.uAimAxis.value as THREE.Vector4).set(axis.x, axis.y, axis.z, this.mouth < 1e-3 ? 0 : this.mouth);
    u.uAimR.value = radius;
  }
}

export const aimUniforms = () => ({ uAimA: { value: new THREE.Vector4(0, 0, 0, 1) }, uAimB: { value: new THREE.Vector4(0, 0, 0, 1) }, uAimAxis: { value: new THREE.Vector4(0, 0, 1, 0) }, uAimR: { value: 0 } });

/** Both grain shaders: how far a grain at p is moved (c: the cloud's middle; h: its own random). */
export const AIM_GLSL = /* glsl */ `
uniform vec4 uAimA;      // the turn, for the middle and the outside
uniform vec4 uAimB;
uniform vec4 uAimAxis;   // where it faces; w: how open (cloud radii)
uniform float uAimR;     // the cloud's radius (0: nothing to do)
float aimLight = 1.0;    // (what light comes to the grain last moved: less down the opening)
vec3 aimTurn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 aimMove(vec3 p, vec3 c, float h) {
  float R = uAimR;
  if (R <= 0.0) return vec3(0.0);
  vec3 d = p - c;
  vec3 r = aimTurn(normalize(mix(uAimA, uAimB, smoothstep(0.15, 1.0, length(d) / R))), d);
  if (uAimAxis.w > 0.0) {
    float al = dot(r, uAimAxis.xyz) / R;
    vec3 side = r - uAimAxis.xyz * al * R;
    float l = max(length(side), 1e-4);
    float hole = uAimAxis.w * R * mix(THROAT, 1.0, smoothstep(0.0, 0.7, al)) * smoothstep(-0.4, -0.05, al) * (0.84 + 0.34 * h * h);
    float l2 = sqrt(l * l + hole * hole), wide = uAimAxis.w * R;
    r += side * (l2 / l - 1.0);
    aimLight = 1.0 - DARK * smoothstep(0.02, 0.24, uAimAxis.w) * (1.0 - smoothstep(wide * 0.75, wide * 1.25, l2)) * (1.0 - smoothstep(0.3, 0.95, al));
  }
  return r - d;
}
`.replace("THROAT", AIM.throat.toFixed(3)).replace("DARK", AIM.dark.toFixed(3));
