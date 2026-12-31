import * as THREE from "three";
import type { Inside } from "@/lib/hero-drawing";

/**
 * What comes out of the vortex while it is still among the grains (hero-actors.ts), drawn over the finished picture in
 * its own colours, but behind every grain that is nearer the lens than it is: the sand's own depth says which. Once it
 * is out, the page draws it.
 */
const VERTEX = /* glsl */ `
uniform vec2 uView;
uniform vec4 uBox;    // its middle and its size (px)
uniform vec2 uTurn;   // cos, sin
uniform vec4 uCell;   // the picture's cell: column, row, columns, rows
uniform float uFlip;
out vec2 vUv;
void main() {
  vec2 q = position.xy * uBox.zw * 0.5;   // (y down)
  vec2 at = uBox.xy + vec2(q.x * uTurn.x - q.y * uTurn.y, q.x * uTurn.y + q.y * uTurn.x);
  gl_Position = vec4(at.x / uView.x * 2.0 - 1.0, 1.0 - at.y / uView.y * 2.0, 0.0, 1.0);
  vec2 s = vec2(position.x * uFlip, position.y) * 0.5 + 0.5;
  vUv = vec2((uCell.x + s.x) / uCell.z, 1.0 - (uCell.y + s.y) / uCell.w);
}
`;
const FRAGMENT = /* glsl */ `
precision highp float;
precision highp sampler2D;
out highp vec4 pc_fragColor;
in vec2 vUv;
uniform sampler2D uTex;
uniform sampler2D uDepth;
uniform vec4 uAt;      // its distance, the lens's near and far, how much the sand still covers it
uniform vec2 uLook;    // its light, its alpha
float nearer(ivec2 p) {
  float d = texelFetch(uDepth, clamp(p, ivec2(0), textureSize(uDepth, 0) - 1), 0).r;
  return step(uAt.y * uAt.z / (uAt.z - d * (uAt.z - uAt.y)), uAt.x);
}
void main() {
  vec4 c = texture(uTex, vUv);
  if (c.a < 0.004) discard;
  ivec2 p = ivec2(gl_FragCoord.xy);
  float over = 0.36 * nearer(p) + 0.16 * (nearer(p + ivec2(1, 0)) + nearer(p - ivec2(1, 0)) + nearer(p + ivec2(0, 1)) + nearer(p - ivec2(0, 1)));
  c *= (1.0 - over * uAt.w) * uLook.y;
  pc_fragColor = vec4(c.rgb * uLook.x, c.a);
}
`;

type Source = Inside["source"];
const ready = (s: Source) => s instanceof HTMLImageElement ? s.complete && s.naturalWidth > 0 : s instanceof HTMLVideoElement ? s.readyState >= 2 : s.width > 0;

export class EmergePass {
  items: readonly Inside[] = [];
  view: [number, number] = [1, 1];
  /** The cloud's middle, and its radius, along the view (world): an item's depth is measured in it. */
  middle = 1; radius = 1;
  /** Which of them the last frame drew (a bit each). */
  drew = 0;
  private readonly textures = new Map<Source, THREE.Texture>();
  private readonly sizes = new Map<Source, number>();
  private readonly scene = new THREE.Scene();
  private readonly material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: {
      uView: { value: new THREE.Vector2() }, uBox: { value: new THREE.Vector4() }, uTurn: { value: new THREE.Vector2(1, 0) }, uCell: { value: new THREE.Vector4(0, 0, 1, 1) },
      uFlip: { value: 1 }, uTex: { value: null }, uDepth: { value: null }, uAt: { value: new THREE.Vector4() }, uLook: { value: new THREE.Vector2(1, 1) },
    },
  });
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);

  constructor() { this.quad.frustumCulled = false; this.scene.add(this.quad); }

  private texture(i: Inside): THREE.Texture {
    let t = this.textures.get(i.source);
    // (a canvas made anew at another size needs a texture of that size)
    const size = i.source.width * 65536 + i.source.height;
    if (t && this.sizes.get(i.source) !== size) { t.dispose(); t = undefined; }
    this.sizes.set(i.source, size);
    if (!t) {
      t = i.source instanceof HTMLVideoElement ? new THREE.VideoTexture(i.source) : new THREE.Texture(i.source as HTMLImageElement);
      t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace;   // (its own colours, as the page shows them)
      const plain = i.live || i.pixel;
      t.generateMipmaps = !plain; t.magFilter = i.pixel ? THREE.NearestFilter : THREE.LinearFilter;
      t.minFilter = i.pixel ? THREE.NearestFilter : plain ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
      t.needsUpdate = true;
      this.textures.set(i.source, t);
    } else if (i.live) t.needsUpdate = true;
    return t;
  }

  /** Once the frame is finished: `depth` is the sand's. */
  render(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, ortho: THREE.Camera, depth: THREE.Texture | null): void {
    this.drew = 0;
    for (const i of this.items) {
      if (!depth || !ready(i.source)) continue;
      const u = this.material.uniforms;
      u.uView.value.set(...this.view); u.uBox.value.set(i.x, i.y, i.w, i.h); u.uTurn.value.set(Math.cos(i.turn), Math.sin(i.turn));
      u.uCell.value.set(...i.cell); u.uFlip.value = i.flip ? -1 : 1; u.uTex.value = this.texture(i); u.uDepth.value = depth;
      u.uAt.value.set(this.middle + i.depth * this.radius, camera.near, camera.far, i.covered); u.uLook.value.set(i.light, i.alpha);
      this.material.uniformsNeedUpdate = true;
      renderer.render(this.scene, ortho);
      this.drew |= 1 << i.id;
    }
  }

  dispose(): void { this.textures.forEach((t) => t.dispose()); this.quad.geometry.dispose(); this.material.dispose(); }
}
