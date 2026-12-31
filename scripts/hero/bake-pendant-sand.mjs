/** The pendant's surface as points for the hero's sand (src/lib/hero-things.ts): node scripts/hero/bake-pendant-sand.mjs
 *  65,536 points, 8 bytes each: x, z (int8, of 0.25 of its height), y (int16, of half its height), normal x, y, z (int8), its colour's light (uint8). */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
const root = path.join(import.meta.dirname, "../.."), three = path.join(root, "node_modules/three");
(async () => {
  const b = await chromium.launch({ headless: true, args: ["--use-angle=metal", "--enable-gpu"] }), p = await b.newPage();
  p.on("console", (m) => console.log(m.text())); p.on("pageerror", (e) => console.log("error", e.message));
  await p.route("http://bake.test/**", (r) => {
    const u = new URL(r.request().url()).pathname;
    if (u === "/") return r.fulfill({ contentType: "text/html", body: `<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>` });
    const f = u.startsWith("/three/") ? path.join(three, u.slice(7)) : path.join(root, "public", u);
    return r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith(".js") ? "text/javascript" : f.endsWith(".wasm") ? "application/wasm" : "application/octet-stream" });
  });
  await p.goto("http://bake.test/");
  const out = await p.evaluate(async () => {
    const T = await import("three"), { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js"), { KTX2Loader } = await import("three/addons/loaders/KTX2Loader.js");
    const { MeshoptDecoder } = await import("three/addons/libs/meshopt_decoder.module.js"), { MeshSurfaceSampler } = await import("three/addons/math/MeshSurfaceSampler.js");
    const gl = new T.WebGLRenderer(), ktx = new KTX2Loader().setTranscoderPath("/three/examples/jsm/libs/basis/").detectSupport(gl);
    const [g, map] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/about/pendant/pendant.glb"), ktx.loadAsync("/about/pendant/color.ktx2")]);
    // its colours, read back
    const S = 1024, rt = new T.WebGLRenderTarget(S, S), quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { m: { value: map } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "uniform sampler2D m; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(m, v).rgb, 1.); }" }));
    map.colorSpace = T.NoColorSpace; gl.setRenderTarget(rt); gl.render(quad, new T.Camera()); const px = new Uint8Array(S * S * 4); gl.readRenderTargetPixels(rt, 0, 0, S, S, px);
    let mesh; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) mesh ??= o; });
    // (its quantized numbers, plain)
    const geo = new T.BufferGeometry(), src = mesh.geometry; for (const k of ["position", "normal", "uv"]) { const a = src.getAttribute(k), f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); geo.setAttribute(k, new T.BufferAttribute(f, a.itemSize)); }
    geo.setIndex(src.index); geo.applyMatrix4(mesh.matrixWorld); geo.computeBoundingBox(); const box = geo.boundingBox, mid = box.getCenter(new T.Vector3()), H = (box.max.y - box.min.y) / 2;
    console.log("half", JSON.stringify([(box.max.x - box.min.x) / 2 / H, 1, (box.max.z - box.min.z) / 2 / H]));
    const s = new MeshSurfaceSampler(new T.Mesh(geo)).build(), N = 65536, buf = new DataView(new ArrayBuffer(N * 8)), P = new T.Vector3(), n = new T.Vector3(), uv = new T.Vector2(), sum = [0, 0, 0]; let light = 0;
    // (evenly: of a few tries, the one farthest from those already near it)
    const cell = 0.02, near = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
    const gap = (p) => { let g = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const q of near.get(key(p.x + a * cell, p.y + b * cell, p.z + c * cell)) ?? []) g = Math.min(g, (q[0] - p.x) ** 2 + (q[1] - p.y) ** 2 + (q[2] - p.z) ** 2); return g; };
    for (let i = 0; i < N; i++) {
      let best = -1; const bp = new T.Vector3(), bn = new T.Vector3(), bu = new T.Vector2();
      for (let t = 0; t < 8; t++) { s.sample(P, n, undefined, uv); P.sub(mid).divideScalar(H); const g = gap(P); if (g > best) { best = g; bp.copy(P); bn.copy(n); bu.copy(uv); } }
      P.copy(bp); n.copy(bn).normalize(); uv.copy(bu); const kk = key(P.x, P.y, P.z); near.set(kk, [...(near.get(kk) ?? []), [P.x, P.y, P.z]]);
      const q = (Math.min(Math.floor((uv.y - Math.floor(uv.y)) * S), S - 1) * S + Math.min(Math.floor((uv.x - Math.floor(uv.x)) * S), S - 1)) * 4, l = 0.2126 * px[q] + 0.7152 * px[q + 1] + 0.0722 * px[q + 2];
      for (const c of [0, 1, 2]) sum[c] += px[q + c]; light += l;
      const i8 = (v) => Math.round(Math.min(Math.max(v, -1), 1) * 127);
      buf.setInt8(i * 8, i8(P.x / 0.5)); buf.setInt8(i * 8 + 1, i8(P.z / 0.5)); buf.setInt16(i * 8 + 2, Math.round(Math.min(Math.max(P.y, -1), 1) * 32767), true);
      buf.setInt8(i * 8 + 4, i8(n.x)); buf.setInt8(i * 8 + 5, i8(n.y)); buf.setInt8(i * 8 + 6, i8(n.z)); buf.setUint8(i * 8 + 7, Math.round(l));
    }
    console.log("mean colour", sum.map((v) => Math.round(v / N)).join(), "light", light / N);
    return [...new Uint8Array(buf.buffer)];
  });
  fs.writeFileSync(path.join(root, "public/hero/teaser/pendant-sand.bin"), Buffer.from(out)); console.log("bytes", out.length); await b.close();
})();
