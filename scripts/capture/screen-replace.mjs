// Puts a film on the blank grey laptop screen of another film, following the screen as the camera moves.
//   node screen-replace.mjs track <plate frames folder> corners.json [x,y inside the screen in the first frame]
//   node screen-replace.mjs put <plate frames folder> corners.json <screen frames folder> <out folder>
import { createServer } from "node:http";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const [step, plates, json, ...rest] = process.argv.slice(2);
const list = (dir) => readdirSync(dir).filter((f) => /\.(png|jpg)$/.test(f)).sort();
const dirs = { plate: plates, screen: step === "put" ? rest[0] : plates };
const server = createServer((q, r) => { const [, k, f] = q.url.split("/"); r.setHeader("Access-Control-Allow-Origin", "*"); try { r.end(f ? readFileSync(`${dirs[k]}/${f}`) : "<body></body>"); } catch { r.statusCode = 404; r.end(); } });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
const page = await browser.newPage();
page.on("console", (m) => console.log(m.text()));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const files = list(plates);

if (step === "track") {
  const seed = (rest[0] ?? "1180,520").split(",").map(Number);
  const raw = await page.evaluate(async ([names, seed]) => {
    const out = []; let centre = seed, size = 1;
    for (const name of names) {
      const im = await createImageBitmap(await (await fetch(`/plate/${name}`)).blob()), W = im.width, H = im.height;
      const g = new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, W, H).data, lum = (x, y) => { x = Math.max(0, Math.min(W - 1, x)); y = Math.max(0, Math.min(H - 1, y)); const i = (y * W + x) * 4; return (d[i] + d[i + 1] + d[i + 2]) / 3; };
      const [sx, sy] = centre.map(Math.round), grey = lum(sx, sy), ON = grey * 0.56;
      const run = (x, y, dx, dy) => { let n = 0; while (n++ < 1600 && lum(x + dx, y + dy) >= ON) { x += dx; y += dy; } const a = lum(x, y), b = lum(x + dx, y + dy), u = a === b ? 0 : (a - ON) / (a - b); return [x + dx * u, y + dy * u]; };
      // the straight line most points agree on, so a shoulder or a hand over part of an edge is outvoted
      const fit = (P, flat) => {
        const u = P.map((q) => (flat ? q[0] : q[1])), v = P.map((q) => (flat ? q[1] : q[0])); let best = [];
        for (let i = 0; i < P.length; i++) for (let j = i + 4; j < P.length; j++) { const m = (v[j] - v[i]) / (u[j] - u[i]); if (!(Math.abs(m) < 0.35)) continue; const n = []; for (let q = 0; q < P.length; q++) if (Math.abs(v[q] - v[i] - m * (u[q] - u[i])) < 1.2) n.push(q); if (n.length > best.length) best = n; }
        const n = best.length, mu = best.reduce((s, i) => s + u[i], 0) / n, mv = best.reduce((s, i) => s + v[i], 0) / n; let a = 0, b = 0;
        for (const i of best) { a += (u[i] - mu) * (v[i] - mv); b += (u[i] - mu) ** 2; } const m = a / b; return [m, mv - m * mu, n];
      };
      const T = [], B = [], L = [], R = [];
      for (let i = -26; i <= 26; i++) { const x = Math.round(sx + i * 9.5 * size), y = Math.round(sy + i * 6 * size); T.push(run(x, sy, 0, -1)); B.push(run(x, sy, 0, 1)); L.push(run(sx, y, -1, 0)); R.push(run(sx, y, 1, 0)); }
      const t = fit(T, 1), b = fit(B, 1), l = fit(L, 0), r = fit(R, 0), cross = (h, v) => { const y = (h[0] * v[1] + h[1]) / (1 - h[0] * v[0]); return [v[0] * y + v[1], y]; };
      const q = [cross(t, l), cross(t, r), cross(b, r), cross(b, l)];
      if (q.flat().every(Number.isFinite)) { centre = [0, 1].map((k) => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4); size = (q[1][0] - q[0][0]) / 565; }
      out.push({ q, votes: [t[2], r[2], b[2], l[2]], grey: [0, 1, 2].map((c) => d[(sy * W + sx) * 4 + c]) });
    }
    return out;
  }, [files, seed]);
  // the camera is slow: a short straight line through the neighbours takes out the shiver, up to the very first and last frame
  const corners = raw.map((_, f) => raw[f].q.map((_, i) => [0, 1].map((k) => {
    let n = 0, t = 0, v = 0, tt = 0, tv = 0;
    for (let j = -4; j <= 4; j++) { const r = raw[f + j]; if (!r) continue; const a = (1 - (Math.abs(j) / 5) ** 2) ** 2; n += a; t += a * j; v += a * r.q[i][k]; tt += a * j * j; tv += a * j * r.q[i][k]; }
    return (v * tt - t * tv) / (n * tt - t * t);
  })));
  writeFileSync(json, JSON.stringify({ corners, raw }));
  const width = (q) => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), height = (q) => Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
  for (let f = 0; f < raw.length; f += 16) console.log(String(f).padStart(3), JSON.stringify(corners[f].map((c) => c.map(Math.round))), "w/h", (width(corners[f]) / height(corners[f])).toFixed(3), "votes", raw[f].votes.join(" "), "grey", raw[f].grey.join(","));
  const off = raw.map((r, f) => Math.max(...r.q.map((c, i) => Math.hypot(c[0] - corners[f][i][0], c[1] - corners[f][i][1]))));
  console.log("furthest from the smooth path:", Math.max(...off).toFixed(2), "px at frame", off.indexOf(Math.max(...off)), "| grows", (width(corners.at(-1)) / width(corners[0])).toFixed(3));
} else {
  const out = rest[1]; mkdirSync(out, { recursive: true });
  const { corners, raw } = JSON.parse(readFileSync(json, "utf8")), shots = list(rest[0]);
  await page.exposeFunction("save", (i, b64) => writeFileSync(`${out}/f_${String(i).padStart(4, "0")}.jpg`, Buffer.from(b64, "base64")));
  await page.evaluate(async ([names, shots, corners, greys]) => {
    const load = async (k, f) => createImageBitmap(await (await fetch(`/${k}/${f}`)).blob()), first = await load("plate", names[0]);
    const c = document.createElement("canvas"); c.width = first.width; c.height = first.height; const gl = c.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}"));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; uniform sampler2D plate,site; uniform mat3 inv; uniform vec2 size; uniform vec3 grey; out vec4 o;
      void main(){ vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y); vec3 P=texture(plate,px/size).rgb; vec3 h=inv*vec3(px,1.); vec2 uv=h.xy/h.z;
        vec2 e=fwidth(uv)*1.6; float in_=step(-e.x,uv.x)*step(uv.x,1.+e.x)*step(-e.y,uv.y)*step(uv.y,1.+e.y);
        float g=dot(grey,vec3(1./3.)), l=dot(P,vec3(1./3.)), a=smoothstep(.12,.94,l/g);                 // how much of this pixel is lit screen: soft at the edge, none under a finger
        a*=1.-smoothstep(.07,.16,abs((P.r-P.b)-(grey.r-grey.b)))*in_; a*=in_;
        vec3 S=texture(site,clamp(uv,0.,1.)).rgb; S=S*S*.12+S*.86+.012;                                  // a screen in a lit room: whites under the window's, blacks a little lifted
        vec3 shade=clamp(P/grey,.8,1.12); vec3 lit=S*mix(vec3(1.),shade,smoothstep(.9,1.,a));
        vec3 dark=min(P,vec3(.09,.1,.11)); o=vec4(mix(mix(P,dark,in_*smoothstep(0.,.25,a)*step(a,.999)),lit,a),1.); }`));
    gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "a"); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    [0, 1].forEach((i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); });
    const U = (n) => gl.getUniformLocation(p, n); gl.uniform1i(U("plate"), 0); gl.uniform1i(U("site"), 1); gl.uniform2f(U("size"), c.width, c.height); gl.viewport(0, 0, c.width, c.height);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic"); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    for (let f = 0; f < names.length; f++) {
      const [A, B, C, D] = corners[f], dx1 = B[0] - C[0], dx2 = D[0] - C[0], sx = A[0] - B[0] + C[0] - D[0], dy1 = B[1] - C[1], dy2 = D[1] - C[1], sy = A[1] - B[1] + C[1] - D[1], det = dx1 * dy2 - dx2 * dy1, G = (sx * dy2 - dx2 * sy) / det, Hh = (dx1 * sy - sx * dy1) / det;
      const m = [B[0] - A[0] + G * B[0], D[0] - A[0] + Hh * D[0], A[0], B[1] - A[1] + G * B[1], D[1] - A[1] + Hh * D[1], A[1], G, Hh, 1], [a, b, cc, d, e, ff, g, h, i] = m;
      const inv = [e * i - ff * h, cc * h - b * i, b * ff - cc * e, ff * g - d * i, a * i - cc * g, cc * d - a * ff, d * h - e * g, b * g - a * h, a * e - b * d];
      gl.uniformMatrix3fv(U("inv"), true, inv); gl.uniform3fv(U("grey"), greys[f].map((v) => v / 255));
      const im = [await load("plate", names[f]), await load("screen", shots[Math.min(shots.length - 1, f)])];
      im.forEach((b, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); if (k) gl.generateMipmap(gl.TEXTURE_2D); b.close(); });
      gl.drawArrays(gl.TRIANGLES, 0, 3); await window.save(f, c.toDataURL("image/jpeg", 0.97).split(",")[1]);
    }
  }, [files, shots, corners, raw.map((r) => r.grey)]);
}
await browser.close(); server.close();
