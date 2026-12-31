import * as THREE from "three";
import { BRIEF } from "@/app/lab/sand/brief-geometry";
import type { Stroke, Wall } from "./construction";
import { SAND_ENCODE } from "./sand-composite";

/**
 * Hairlines in the hero's sand (Liam, 2026-12-29; construction.ts says which): placed on the screen (px), each end at its
 * own depth, in the sand's own layer, so the grains nearer than a line pass in front of it. The loader's colour. Light,
 * not paint: they add a little of it to what's behind (the layer holds linear light at 1/SAND_ENCODE, and its alpha is the
 * square of the coverage: sand-composite.ts). Soft-edged over a pixel, so a tilted one is as clean as a straight one.
 */
const MAX = 900;   // lines at once
const WALLS = 24;
const VERTEX = /* glsl */ `
in vec3 aA;         // px, px, px behind the cloud's middle
in vec3 aB;
in vec3 aInfo;      // strength, dash (px), strength at its first end
uniform vec2 uView;
uniform float uDist;
uniform float uLens;   // px
uniform float uHalf;   // half the line's width (px)
out vec3 vAcross;      // px from the middle; px along; dash
out vec2 vAt;
out vec2 vStrength;
out float vAlong;
void main() {
  vec3 e = mix(aA, aB, position.x + 0.5);
  vec2 way = aB.xy - aA.xy;
  float len = max(length(way), 1e-4), side = position.y * 2.0 * (uHalf + 1.0);
  vec2 p = e.xy + vec2(-way.y, way.x) / len * side;
  float dist = max(uDist * (1.0 + e.z / uLens), 0.1);
  vAcross = vec3(side, (position.x + 0.5) * len, aInfo.y);
  vAt = p;
  vStrength = aInfo.xz;
  vAlong = position.x + 0.5;
  gl_Position = vec4((p.x / uView.x * 2.0 - 1.0) * dist, (1.0 - p.y / uView.y * 2.0) * dist, projectionMatrix[2][2] * -dist + projectionMatrix[3][2], dist);
}
`;
const FRAGMENT = /* glsl */ `
precision highp float;
out highp vec4 pc_fragColor;
in vec3 vAcross;
in vec2 vAt;
in vec2 vStrength;
in float vAlong;
uniform float uHalf;
uniform vec3 uColor;
uniform float uAmount;
uniform vec4 uKeep[10];   // the words they pass behind (px: left, top, right, bottom)
void main() {
  float o = mix(vStrength.y, vStrength.x, smoothstep(0.05, 0.6, vAlong)) * uAmount * clamp(uHalf + 0.5 - abs(vAcross.x), 0.0, 1.0);
  if (vAcross.z > 0.0 && mod(vAcross.y, vAcross.z) > vAcross.z * 0.34) o = 0.0;
  for (int i = 0; i < 10; i++) {
    vec2 d = max(max(uKeep[i].xy - vAt, vAt - uKeep[i].zw), 0.0);
    o *= smoothstep(2.0, 14.0, length(d));
  }
  if (o < 0.004) discard;
  pc_fragColor = vec4(uColor * o / ${SAND_ENCODE.toFixed(1)}, o * o);
}
`;

const WALL_VERTEX = /* glsl */ `
in vec4 aWall;      // px, px, px behind the cloud's middle; how light
in float aNear;     // 0 at the far end, 1 at the near one
uniform vec2 uView;
uniform float uDist;
uniform float uLens;
out vec2 vAt;
out vec2 vLight;
void main() {
  float dist = max(uDist * (1.0 + aWall.z / uLens), 0.1);
  vAt = aWall.xy;
  vLight = vec2(aWall.w, aNear);
  gl_Position = vec4((aWall.x / uView.x * 2.0 - 1.0) * dist, (1.0 - aWall.y / uView.y * 2.0) * dist, projectionMatrix[2][2] * -dist + projectionMatrix[3][2], dist);
}
`;
const WALL_FRAGMENT = /* glsl */ `
precision highp float;
out highp vec4 pc_fragColor;
in vec2 vAt;
in vec2 vLight;
uniform vec3 uColor;
uniform float uAmount;
uniform vec2 uGoal[4];   // the skill's frame: its walls are seen beside it, never through it
void main() {
  float o = vLight.x * uAmount * smoothstep(0.1, 0.75, vLight.y);
  float in4 = 1.0;
  for (int i = 0; i < 4; i++) { vec2 e = uGoal[(i + 1) % 4] - uGoal[i], d = vAt - uGoal[i]; in4 *= step(0.0, e.x * d.y - e.y * d.x); }
  if (in4 > 0.5) discard;
  if (o < 0.002) discard;
  pc_fragColor = vec4(uColor * o / ${SAND_ENCODE.toFixed(1)}, o * o);
}
`;

export interface LinesView {
  walls: readonly Wall[]; goal: readonly (readonly [number, number, ...number[]])[] | null;
  strokes: readonly Stroke[]; keep: readonly (readonly [number, number, number, number])[];
  w: number; h: number; lens: number; dist: number; amount: number;
}

export class DrawingLines {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly b = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly info = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);

  private readonly wallAt = new THREE.BufferAttribute(new Float32Array(WALLS * 16), 4);
  /** The tunnels' walls. */
  private readonly walls: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor() {
    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide,
      transparent: true, depthTest: true, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      uniforms: {
        uView: { value: new THREE.Vector2(1, 1) }, uDist: { value: 1 }, uLens: { value: 1 }, uHalf: { value: 0.5 }, uAmount: { value: 0 },
        uColor: { value: new THREE.Color(`rgb(${BRIEF.rgb})`) }, uKeep: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) },
      },
    });
    const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
    g.index = quad.index; g.setAttribute("position", quad.getAttribute("position"));
    for (const [n, x] of [["aA", this.a], ["aB", this.b], ["aInfo", this.info]] as const) { x.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, x); }
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false; this.mesh.visible = false;
    const w = new THREE.BufferGeometry(), near = new Float32Array(WALLS * 4), index: number[] = [];
    for (let i = 0; i < WALLS; i++) { near.set([0, 0, 1, 1], i * 4); const k = i * 4; index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    this.wallAt.setUsage(THREE.DynamicDrawUsage);
    w.setAttribute("position", new THREE.BufferAttribute(new Float32Array(WALLS * 12), 3)); w.setAttribute("aWall", this.wallAt); w.setAttribute("aNear", new THREE.BufferAttribute(near, 1)); w.setIndex(index);
    const wall = material.clone(); wall.vertexShader = WALL_VERTEX; wall.fragmentShader = WALL_FRAGMENT;
    wall.uniforms = { uView: material.uniforms.uView, uDist: material.uniforms.uDist, uLens: material.uniforms.uLens, uAmount: material.uniforms.uAmount, uColor: material.uniforms.uColor, uGoal: { value: Array.from({ length: 4 }, () => new THREE.Vector2()) } };
    this.walls = new THREE.Mesh(w, wall); this.walls.frustumCulled = false;
    this.mesh.add(this.walls);
  }

  /** Each frame. */
  update(o: LinesView): void {
    const n = Math.min(o.strokes.length, MAX);
    this.mesh.visible = o.amount > 0.004 && n > 0;
    if (!this.mesh.visible) return;
    for (let i = 0; i < n; i++) { const s = o.strokes[i]; this.a.setXYZ(i, ...s.a); this.b.setXYZ(i, ...s.b); this.info.setXYZ(i, s.strength, s.dash, s.from ?? s.strength); }
    this.a.needsUpdate = this.b.needsUpdate = this.info.needsUpdate = true;
    this.mesh.geometry.instanceCount = n;
    this.wall(o);
    const u = this.mesh.material.uniforms;
    u.uView.value.set(o.w, o.h); u.uLens.value = o.lens; u.uDist.value = o.dist; u.uAmount.value = o.amount;
    (u.uKeep.value as THREE.Vector4[]).forEach((v, i) => { const k = o.keep[i]; if (k) v.set(k[0], k[1], k[2], k[3]); else v.setScalar(-1e4); });
  }

  private wall(o: LinesView): void {
    const n = Math.min(o.walls.length, WALLS);
    this.walls.visible = n > 0; this.walls.layers.mask = this.mesh.layers.mask;
    for (let i = 0; i < n; i++) o.walls[i].at.forEach((p, k) => this.wallAt.setXYZW(i * 4 + k, p[0], p[1], p[2], o.walls[i].strength));
    this.wallAt.needsUpdate = true; this.walls.geometry.setDrawRange(0, n * 6);
    (this.walls.material.uniforms.uGoal.value as THREE.Vector2[]).forEach((v, i) => v.set(o.goal?.[i][0] ?? 0, o.goal?.[i][1] ?? 0));
  }

  dispose(): void { this.walls.geometry.dispose(); this.walls.material.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
