import { expect, test } from "vitest";
import { siteHeaders } from "./headers";

const forPath = (path: string, env = "production") => {
  const out: Record<string, string> = {};
  for (const rule of siteHeaders(env)) {
    const re = new RegExp("^" + rule.source.replace(/\/:path\*/g, "(/.*)?") + "$");
    if (re.test(path)) for (const h of rule.headers) out[h.key] = h.value;
  }
  return out;
};

test("every page carries the browser's basic protections (Liam, 2026-10-13: security headers)", () => {
  const h = forPath("/eventread");
  expect(h["X-Content-Type-Options"]).toBe("nosniff");
  expect(h["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["Content-Security-Policy"]).toBe("frame-ancestors 'self'");   // (no other site can frame it)
  expect(h["X-Frame-Options"]).toBe("SAMEORIGIN");
  expect(h["Permissions-Policy"]).toMatch(/camera=\(\).*microphone=\(\).*geolocation=\(\)/);
});

test("the story's and the case studies' media is kept a day by browsers, then refreshed in the background: return visits load from cache, an update still arrives (names carry no hash, so never 'immutable')", () => {
  for (const p of ["/lab/desk3d/desk.glb", "/lab/sand/meta.json", "/work/cyvore.mp4", "/case-studies/pulse/peek.jpg", "/lab/basis/basis_transcoder.wasm"]) {
    const c = forPath(p)["Cache-Control"];
    expect(c, p).toBe("public, max-age=86400, stale-while-revalidate=604800");
  }
  expect(forPath("/about")["Cache-Control"]).toBeUndefined();   // (pages keep Next's own)
  expect(forPath("/Liam-Hasson-Resume.pdf")["Cache-Control"]).toBeUndefined();   // (the resume: always the latest)
});

test("the Cyvore new website snapshot is kept out of search, framed only by this site, and cached like the other media (spec 2026-11-25 §2)", () => {
  for (const p of ["/cyvore-new/site/index.html", "/cyvore-new/site/hero-v2-2k.mp4"]) {
    const h = forPath(p);
    expect(h["X-Robots-Tag"], p).toBe("noindex, nofollow");
    expect(h["Cache-Control"], p).toBe("public, max-age=86400, stale-while-revalidate=604800");
    expect(h["Content-Security-Policy"], p).toBe("frame-ancestors 'self'");
  }
  expect(forPath("/cyvore-new")["X-Robots-Tag"]).toBeUndefined();   // (the teaser page itself is indexed)
});

test("Orbit's app snapshot is kept out of search, framed only by this site, and cached like the other media (spec 2026-12-05 §7)", () => {
  for (const p of ["/case-studies/orbit/app/character.html", "/case-studies/orbit/app/js/orbit.js"]) {
    const h = forPath(p);
    expect(h["X-Robots-Tag"], p).toBe("noindex, nofollow");
    expect(h["Cache-Control"], p).toBe("public, max-age=86400, stale-while-revalidate=604800");
    expect(h["Content-Security-Policy"], p).toBe("frame-ancestors 'self'");
  }
  expect(forPath("/case-studies/orbit/peek.jpg")["X-Robots-Tag"]).toBeUndefined();
  expect(forPath("/orbit")["X-Robots-Tag"]).toBeUndefined();   // (the study itself is indexed)
});

test("on the dev server media is asked for again every time, so a re-recorded video shows at once; the live site keeps its day", () => {
  for (const p of ["/case-studies/orbit/problem/duolingo.webm", "/lab/desk3d/desk.glb", "/case-studies/orbit/app/character.html"]) {
    expect(forPath(p, "development")["Cache-Control"], p).toBe("no-cache");
    expect(forPath(p, "production")["Cache-Control"], p).toBe("public, max-age=86400, stale-while-revalidate=604800");
  }
});
