/** One step of a critically damped spring from `x` (moving at `v`) toward `target`, `dt` seconds on. Exact for the step:
 *  from rest it never passes the target. `w`: its stiffness; it is within 2% after about 5.8 / w seconds. */
export function springStep(x: number, v: number, target: number, dt: number, w: number): [x: number, v: number] {
  const d = x - target, e = Math.exp(-w * dt), c = v + w * d;
  return [target + (d + c * dt) * e, (v - w * c * dt) * e];
}
