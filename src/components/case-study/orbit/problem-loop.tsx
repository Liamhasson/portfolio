"use client";
import { useEffect, useRef } from "react";
import type { Media } from "@/lib/case-studies/types";

/**
 * Problem's Orbit column: the hero's phone on Today, a baked loop (scripts/capture/orbit-problem-phone.mjs) in a frame
 * that moves closer as the block scrolls by. Liam (5 Dec): the mock-up on Today, animated, playing with its proximity in
 * the frame. Wide (most of the phone, cropped by the frame) as the block comes in; close on Orbit, "Your first class is
 * ready." and the top of the class card as it leaves. Transform only, one write per animation frame, and only while the
 * frame is near the view. The loop plays only while in view. Reduced motion: its poster at the middle framing, still.
 */

/** The framing: scale 1 (wide) to `to` (close) over this stretch of the frame's way through the view. Where it closes
 *  in (`origin`, in the frame) is set in orbit.css: tuned so the close-up keeps all of Orbit's spheres and the card's title. */
export const PROBLEM_ZOOM = { from: 1, to: 1.55, start: 0.3, end: 0.7 } as const;   // the stretch where the frame is (about) whole in the view

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** How far the frame is through the view: 0 as its top enters at the bottom, 1 as its bottom leaves at the top. */
export function frameProgress(top: number, height: number, vh: number): number {
  return clamp01((vh - top) / (vh + height));
}

/** The frame's scale at that progress: eased in and out (smoothstep), clamped, never going back. */
export function zoomAt(p: number): number {
  const Z = PROBLEM_ZOOM;
  const k = clamp01((p - Z.start) / (Z.end - Z.start));
  return Z.from + (Z.to - Z.from) * k * k * (3 - 2 * k);
}

export function ProblemLoop({ media }: { media: Media }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const frame = frameRef.current!, v = videoRef.current!;
    v.muted = true;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      frame.style.setProperty("--z", String(zoomAt(0.5)));
      return;
    }
    if (typeof IntersectionObserver === "undefined") return;
    let raf = 0, near = false;
    const paint = () => {
      raf = 0;
      const r = frame.getBoundingClientRect();
      frame.style.setProperty("--z", zoomAt(frameProgress(r.top, r.height, window.innerHeight)).toFixed(4));
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const listen = (on: boolean) => {
      if (on === near) return;
      near = on;
      if (on) { window.addEventListener("scroll", schedule, { passive: true }); window.addEventListener("resize", schedule, { passive: true }); schedule(); }
      else { window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); }
    };
    // the framing follows the scroll only while the frame is near the view; the loop plays only while it is in view
    const nearby = new IntersectionObserver(([e]) => listen(e.isIntersecting), { rootMargin: "25% 0px" });
    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) void v.play()?.catch(() => {});
      else v.pause();
    }, { threshold: 0.2 });
    nearby.observe(frame);
    seen.observe(frame);
    return () => {
      nearby.disconnect(); seen.disconnect();
      listen(false);
      cancelAnimationFrame(raf);
      v.pause();
    };
  }, []);

  const webm = media.src.replace(/\.mp4$/, ".webm");
  return (
    <div ref={frameRef} className="vis">
      <video ref={videoRef} muted loop playsInline preload="none" poster={media.poster} aria-label={media.alt}
        width={media.width} height={media.height}>
        <source src={webm} type="video/webm" />
        <source src={media.src} type="video/mp4" />
      </video>
    </div>
  );
}
