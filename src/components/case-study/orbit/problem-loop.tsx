"use client";
import { useEffect, useRef } from "react";
import type { Media } from "@/lib/case-studies/types";

/**
 * Problem's Orbit column: the hero's phone on Today, a baked loop (scripts/capture/orbit-problem-phone.mjs) in a frame
 * that moves closer as the block scrolls by. Liam (5 Dec): the mock-up on Today, animated, playing with its proximity in
 * the frame. The whole phone top as the block comes in; close on Orbit, "Your first class is ready." and the class card
 * as it leaves. Transform only, one write per animation frame, and only while the frame is near the view. The loop plays
 * only while a fifth of it at least is in view. Reduced motion, even switched on while here: its poster at the middle
 * framing, still.
 *
 * The picture always fills the frame's height (orbit.css), so its rows sit at the same height in every frame; only the
 * width differs. Three framings, each chosen so nothing is cut by accident: the start (the whole picture), the middle and
 * the close-up. In each the frame's bottom edge falls in a gap between the screen's rows (never through the test chip or
 * the path card) and the status bar is wholly inside; at the close-up the class card keeps a clear margin each side.
 */

/** The baked picture (problem-today.jpg, 1476 x 1668), measured in fractions of its width (x) and height (y). */
export const PICTURE = {
  aspect: 1476 / 1668,
  card: { left: 0.193, right: 0.798 },                                   // the class card's orange border
  status: { left: 0.18, right: 0.812, top: 0.13, bottom: 0.18 },        // "9:41" to the battery
  /** the screen's rows, top to bottom: no frame edge may come near them (Orbit's spheres reach about 0.27) */
  rows: [
    [0.13, 0.18], [0.27, 0.375], [0.431, 0.458],                           // the status bar, Orbit, "Your first class is ready."
    [0.5036, 0.5144], [0.5288, 0.5414], [0.5522, 0.5785], [0.5905, 0.6055], // the card's top, its label, title, line
    [0.6307, 0.7038], [0.7092, 0.7242],                                      // Start, the card's foot
    [0.741, 0.801], [0.8165, 0.9185],                                        // the test chip, the path card
  ] as ReadonlyArray<readonly [number, number]>,
  /** where the frame's bottom edge may fall: across the class card between its line and Start (the close-up keeps the
   *  card's top), under the card, between the chip and the path card, under the path card to the picture's foot */
  gaps: [[0.6055, 0.6307], [0.7242, 0.741], [0.801, 0.8165], [0.9185, 1]] as ReadonlyArray<readonly [number, number]>,
  /** the picture's top is plain ground (the panel's colour) down to the phone's edge: a framing may show up to this much
   *  of the frame's height as more of it above the picture, unseen */
  reveal: 0.1,
} as const;

/** The frame's edges keep this much of its height away from any row (8 px in a 470 px frame). */
export const ROW_CLEAR = 0.017;
/** The status bar, when in, keeps this much of the frame's height above it: clear of the rounded corners (18u). */
export const STATUS_CLEAR = 0.045;
/** Orbit keeps this much of the frame's height above him (16 px in a 470 px frame). */
const ORBIT_CLEAR = 0.034;

/** The zoom runs over this stretch of the frame's way through the view; `to` is the closest it ever gets (a frame too
 *  narrow for it gets less: closeZoom), `margin` the px the class card keeps each side at the close-up. The zoom centres
 *  on the card (`originX`, its middle, in the picture) and the picture's top. */
export const PROBLEM_ZOOM = { from: 1, to: 1.5, start: 0.3, end: 0.7, margin: 16, originX: (0.193 + 0.798) / 2 } as const;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** How far the frame is through the view: 0 as its top enters at the bottom, 1 as its bottom leaves at the top. */
export function frameProgress(top: number, height: number, vh: number): number {
  return clamp01((vh - top) / (vh + height));
}

/** A framing: the scale `z` (about the card's middle and the picture's top) and the shift `ty` (in frame heights, up is
 *  negative), applied as translateY(ty) scale(z). */
export type Framing = { z: number; ty: number };

/** Where a point of the picture (x, y in its fractions) lands in a frame w x h px at this framing (px from its top left). */
export function placeInFrame(w: number, h: number, f: Framing, x: number, y: number) {
  const pw = h * PICTURE.aspect, ox = PROBLEM_ZOOM.originX;
  return { x: w / 2 + pw * (ox - 0.5) + pw * (x - ox) * f.z, y: h * (f.ty + y * f.z) };
}

/** The closest zoom a frame w x h px allows: `to`, or less, so the class card keeps `margin` px inside each side. */
export function closeZoom(w: number, h: number): number {
  if (!(w > 0 && h > 0)) return PROBLEM_ZOOM.to;
  const pw = h * PICTURE.aspect, ox = PROBLEM_ZOOM.originX, m = PROBLEM_ZOOM.margin;
  const cx = w / 2 + pw * (ox - 0.5);                                    // the card's middle, in the frame
  const left = (cx - m) / (pw * (ox - PICTURE.card.left));
  const right = (w - m - cx) / (pw * (PICTURE.card.right - ox));
  return Math.max(PROBLEM_ZOOM.from, Math.min(PROBLEM_ZOOM.to, left, right));
}

/** The framing at zoom z (picture rows, top and bottom, at the frame's edges: top = bottom - 1 / z) that moves the picture
 *  least, with its bottom edge in a gap and clear of the rows, Orbit whole, the status bar wholly in or cleanly off, no
 *  more than `reveal` of ground above the picture, and its top inside [tMin, tMax]. Null if there is none. */
export function framingFor(z: number, tMin = -Infinity, tMax = Infinity): Framing | null {
  const v = 1 / z, c = ROW_CLEAR / z;
  let best: Framing | null = null;
  for (const [lo, hi] of PICTURE.gaps) {
    const bLo0 = Math.max(lo + c, (1 - PICTURE.reveal) / z, tMin + v);
    const bHi0 = Math.min(hi >= 1 ? 1 : hi - c, 1, PICTURE.rows[1][0] - ORBIT_CLEAR / z + v, tMax + v);
    // the status bar wholly in (its top clear of the rounded corners) or wholly out (above the frame, clear of it)
    for (const [bLo, bHi] of [[bLo0, Math.min(bHi0, PICTURE.status.top - STATUS_CLEAR / z + v)], [Math.max(bLo0, PICTURE.status.bottom + c + v), bHi0]]) {
      if (bLo > bHi + 1e-12) continue;
      const b = Math.min(bHi, Math.max(bLo, v));                          // as close as it gets to not moving (ty 0)
      const f = { z, ty: 1 - b * z };
      if (!best || Math.abs(f.ty) < Math.abs(best.ty)) best = f;
    }
  }
  return best;
}

/** The three framings for a frame w x h px: the start (the whole picture), the close-up (as close as the frame allows, or
 *  a little less if that has no clean framing) and the middle (halfway in zoom, or less, so its top lies between the
 *  other two: the picture never goes up and back down). */
export function framings(w: number, h: number): readonly [Framing, Framing, Framing] {
  const start = { z: 1, ty: 0 };
  let close: Framing | null = null;
  for (let z = closeZoom(w, h); z > 1 && !close; z -= 0.0025) close = framingFor(z);
  if (!close) return [start, start, start];
  const tEnd = (1 - close.ty) / close.z - 1 / close.z;                    // the close-up's top row
  let middle: Framing | null = null;
  for (let z = (1 + close.z) / 2; z > 1 && !middle; z -= 0.0025) middle = framingFor(z, Math.min(0, tEnd) - 1e-9, Math.max(0, tEnd) + 1e-9);
  return [start, middle ?? start, close];
}

/** The framing at progress p through the view: eased (smoothstep) over the zoom's stretch, through the middle framing at
 *  its halfway point, clamped at both ends. */
export function frameAt(p: number, keys: readonly [Framing, Framing, Framing]): Framing {
  const Z = PROBLEM_ZOOM;
  const k0 = clamp01((p - Z.start) / (Z.end - Z.start));
  const k = k0 * k0 * (3 - 2 * k0);
  if (k <= 0) return keys[0];
  if (k >= 1) return keys[2];
  const [a, b, t] = k <= 0.5 ? [keys[0], keys[1], k * 2] : [keys[1], keys[2], k * 2 - 1];
  return { z: a.z + (b.z - a.z) * t, ty: a.ty + (b.ty - a.ty) * t };
}

function apply(el: HTMLElement, f: Framing) {
  el.style.setProperty("--z", f.z.toFixed(4));
  el.style.setProperty("--ty", `${(f.ty * 100).toFixed(3)}%`);
}

export function ProblemLoop({ media, webmType }: { media: Media; webmType: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const frame = frameRef.current!, v = videoRef.current!;
    v.muted = true;
    const keys = () => { const r = frame.getBoundingClientRect(); return framings(r.width, r.height); };

    // still: the middle framing (kept on resize) and the poster (a reset brings it back; preload none, nothing downloads)
    const still = () => {
      const fit = () => apply(frame, keys()[1]);
      fit();
      v.pause();
      if (v.currentTime > 0) v.load();
      window.addEventListener("resize", fit, { passive: true });
      return () => window.removeEventListener("resize", fit);
    };

    // moving: the framing follows the scroll only while the frame is near the view; the loop plays only while in view
    const motion = () => {
      if (typeof IntersectionObserver === "undefined") return still();
      // the framings depend on the frame's size: worked out again whenever it may have changed (a resize anywhere on the
      // page, even far from here, marks them stale) and every time the frame comes near
      let raf = 0, near = false, k = keys(), stale = false;
      const paint = () => {
        raf = 0;
        if (stale) { k = keys(); stale = false; }
        const r = frame.getBoundingClientRect();
        apply(frame, frameAt(frameProgress(r.top, r.height, window.innerHeight), k));
      };
      const schedule = () => { if (!raf) raf = requestAnimationFrame(paint); };
      const resized = () => { stale = true; if (near) schedule(); };
      window.addEventListener("resize", resized, { passive: true });
      const listen = (on: boolean) => {
        if (on === near) return;
        near = on;
        if (on) { stale = true; window.addEventListener("scroll", schedule, { passive: true }); schedule(); }
        else window.removeEventListener("scroll", schedule);
      };
      const nearby = new IntersectionObserver(([e]) => listen(e.isIntersecting), { rootMargin: "25% 0px" });
      const seen = new IntersectionObserver(([e]) => {
        if (e.isIntersecting && e.intersectionRatio >= 0.2) void v.play()?.catch(() => {});
        else v.pause();
      }, { threshold: [0, 0.2] });
      nearby.observe(frame);
      seen.observe(frame);
      return () => {
        nearby.disconnect(); seen.disconnect();
        listen(false);
        window.removeEventListener("resize", resized);
        cancelAnimationFrame(raf);
        v.pause();
      };
    };

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let stop = (mq?.matches ? still : motion)();
    const onChange = (e: { matches: boolean }) => { stop(); stop = (e.matches ? still : motion)(); };
    mq?.addEventListener?.("change", onChange);
    return () => {
      mq?.removeEventListener?.("change", onChange);
      stop();
    };
  }, []);

  const webm = media.src.replace(/\.mp4$/, ".webm");
  return (
    <div ref={frameRef} className="vis">
      <video ref={videoRef} muted loop playsInline preload="none" poster={media.poster} aria-label={media.alt}
        width={media.width} height={media.height}>
        <source src={webm} type={webmType} />
        <source src={media.src} type="video/mp4" />
      </video>
    </div>
  );
}
