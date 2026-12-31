import * as THREE from "three";
import type { Tunnel } from "@/lib/hero-drawing";
import { looseGrainUniforms, looseGrainVertex } from "./loose-grain";
import { SAND_FRAGMENT } from "./shaders";
import { tunnelEnds } from "./construction";

const DECL = `
in vec4 aSeed;          // four randoms
uniform vec3 uFar[4];   // the tunnel's corners, in the vortex and at the skill's frame (world)
uniform vec3 uNear[4];
uniform float uFlow;    // s
uniform float uOpen;    // 0..1: how far its near end has come
uniform float uOn;
uniform float uGrainR;
uniform vec2 uPage;
uniform vec4 uWords[10];   // (px: none of them passes over a word)
vec3 across(vec3 c[4], vec2 q) { return mix(mix(c[0], c[1], q.x), mix(c[3], c[2], q.x), q.y); }
vec3 tunnelAt(float t, vec4 s) {
  // round the walls as it goes out, as the vortex turns
  float p = fract(s.x + t * 0.3) * 4.0, f = fract(p);
  vec2 q = p < 1.0 ? vec2(f, 0.0) : p < 2.0 ? vec2(1.0, f) : p < 3.0 ? vec2(1.0 - f, 1.0) : vec2(0.0, 1.0 - f);
  q = mix(q, vec2(0.5), 0.3 * s.z * s.z * s.z);
  return mix(across(uFar, q), across(uNear, q), t);
}`;
const LOCALS = `
  float pace = mix(0.2, 0.42, aSeed.w), go = fract(aSeed.y + uFlow * pace);
  vec3 iPos = tunnelAt(go, aSeed), iVel = (tunnelAt(go + 0.01, aSeed) - iPos) * 100.0 * pace;
  float show = smoothstep(0.0, 0.22, go) * (1.0 - smoothstep(0.7, 0.97, go)) * (1.0 - smoothstep(uOpen - 0.12, uOpen, go));
  vec4 clip = projectionMatrix * viewMatrix * vec4(iPos, 1.0);
  vec2 onPage = (clip.xy / clip.w * vec2(0.5, -0.5) + 0.5) * uPage;
  for (int i = 0; i < 10; i++) show *= smoothstep(4.0, 16.0, length(max(max(uWords[i].xy - onPage, onPage - uWords[i].zw), 0.0)));
  float iSeed = fract(aSeed.x * 31.7);
  vec2 iSizeHue = vec2(uGrainR * mix(0.45, 1.05, fract(aSeed.w * 17.3)) * show * uOn, fract(aSeed.z * 23.1));`;

/** The vortex's sand running out through the tunnel, along its walls, thinning to nothing before the frame. */
export class TunnelSand {
  readonly mesh: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private on = 0; private flow = 0;
  constructor(sand: THREE.ShaderMaterial, count: number) {
    const geo = new THREE.BufferGeometry(), seed = new Float32Array(count * 4).map(() => Math.random()), v = () => Array.from({ length: 4 }, () => new THREE.Vector3());
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)); geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    this.mesh = new THREE.Points(geo, new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: looseGrainVertex(DECL, LOCALS), fragmentShader: SAND_FRAGMENT, transparent: false, depthWrite: true, depthTest: true, alphaToCoverage: true,
      // (they are where the tunnel is on the screen already: none of the cloud's own moves)
      uniforms: { ...looseGrainUniforms(sand), uAimR: { value: 0 }, uParallax: { value: new THREE.Vector3() }, uFrameK: { value: new THREE.Vector3() }, uPaintScale: { value: 0 },
        uFar: { value: v() }, uNear: { value: v() }, uFlow: { value: 0 }, uOpen: { value: 0 }, uOn: { value: 0 }, uGrainR: { value: 0.004 }, uPage: { value: new THREE.Vector2(1, 1) }, uWords: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) } },
    }));
    this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  update(o: { tunnel: Tunnel | undefined; radius: number; w: number; h: number; lens: number; dist: number; camera: THREE.PerspectiveCamera; grainR: number; amount: number; dt: number; words: readonly (readonly [number, number, number, number])[] }): void {
    const u = this.mesh.material.uniforms, t = o.tunnel;
    this.flow += o.dt; this.on = t ? 1 : 0;
    this.mesh.visible = this.on > 0 && o.amount > 0.01;
    if (!t || !this.mesh.visible) return;
    const p = o.camera.projectionMatrix.elements, ends = tunnelEnds(t, o.radius);
    (["uFar", "uNear"] as const).forEach((n, e) => ends[e].forEach(([x, y, z], i) => {
      const d = o.dist * (1 + z / o.lens);
      (u[n].value as THREE.Vector3[])[i].set((((x / o.w) * 2 - 1 + p[8]) * d) / p[0], ((1 - (y / o.h) * 2 + p[9]) * d) / p[5], -d).applyMatrix4(o.camera.matrixWorld);
    }));
    u.uPage.value.set(o.w, o.h); (u.uWords.value as THREE.Vector4[]).forEach((v, i) => { const k = o.words[i]; if (k) v.set(k[0], k[1], k[2], k[3]); else v.setScalar(-1e4); });
    u.uFlow.value = this.flow; u.uOpen.value = t.to * 1.12; u.uOn.value = o.amount * t.strength; u.uGrainR.value = o.grainR;
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
