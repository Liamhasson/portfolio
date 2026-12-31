/**
 * The hero's composition (Liam, 2026-12-29: no shadows behind the words, "reduce the sand only in the edges"): the loose
 * cloud stands in the exact middle of the frame, its circle and lines round the same point, and thins to nothing toward
 * the edges, evenly round that point, grain by grain, so the labels and lines are on
 * clear ground. It gives way as the sand compacts (each grain on its own way), so the ball forms where it always has.
 * What the vortex does for a skill is aim.ts.
 */
export const FRAME = {
  full: 0.5,         // the share of the way to the edge where every grain is still there
  speed: 2.7,        // how much faster it turns, open
} as const;

/** Both grain shaders. uFrame: the clearing's middle and reach (NDC); uFrameK: how much of it, the shift (x, y). */
export const FRAME_GLSL = /* glsl */ `
uniform vec4 uFrame;
uniform vec4 uFrameK;
float frameKeep(vec2 ndc, float h) {
  vec2 q = (ndc - uFrame.xy) / uFrame.zw;
  float a = atan(q.y, q.x);
  float d = length(q) * (1.0 + 0.05 * sin(a * 3.0 + 0.7) + 0.035 * sin(a * 7.0 + 2.1));   // (never a drawn edge)
  float left = 1.0 - smoothstep(FULL, 1.0, d);
  return smoothstep(h * 0.85, h * 0.85 + 0.15, left);
}
`.replace("FULL", FRAME.full.toFixed(3));
