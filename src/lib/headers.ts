/** The site's response headers (next.config.ts; Liam, 2026-10-13). */
type Rule = { source: string; headers: { key: string; value: string }[] };

/** The browser's basic protections, on every response: no type sniffing, a sane referrer, framed only by this site, no
 *  camera, microphone or location. (A full content policy would need nonces for the loader's inline boot script.) */
const SECURITY = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

/** The story's and the case studies' media: a day fresh, then refreshed in the background for a week. Their names carry
 *  no hash, so never "immutable": an update must still arrive. */
const LIVE_MEDIA = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
/** On the dev server the browser asks again every time (a 304 when nothing changed), so a re-recorded video shows at
 *  once instead of the copy it kept for a day (Liam, 6 Dec 2026: an old Duolingo cut kept playing on localhost). */
const DEV_MEDIA = [{ key: "Cache-Control", value: "no-cache" }];

export function siteHeaders(env: string | undefined = process.env.NODE_ENV): Rule[] {
  const MEDIA = env === "development" ? DEV_MEDIA : LIVE_MEDIA;
  return [
    { source: "/:path*", headers: SECURITY },
    ...["/lab/:path*", "/work/:path*", "/case-studies/:path*"].map((source) => ({ source, headers: MEDIA })),
    // Orbit's app snapshot (character page and engine), framed on /orbit (spec 2026-12-05 §7): out of search
    { source: "/case-studies/orbit/app/:path*", headers: [...MEDIA, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    // the Cyvore new website's hero, framed on /cyvore-new (spec 2026-11-25 §2): a copy of an unlaunched site, out of search
    { source: "/cyvore-new/site/:path*", headers: [...MEDIA, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
  ];
}
