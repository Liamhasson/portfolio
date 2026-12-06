"use client";
import { useEffect, type RefObject } from "react";

/** The Challenges' diagrams draw as the page scrolls (Liam's motion taste: motion tied to scroll). */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** How far a diagram is drawn, 0 to 1: it starts when its top reaches 72% down the viewport and is whole once the
 *  reading line has passed 85% of its height. `top` and `height` in viewport px. */
export function drawProgress(top: number, height: number, vh: number): number {
  return height > 0 ? clamp01((vh * 0.72 - top) / (height * 0.85)) : 1;
}

/** Keeps `--p` on `ref` at the diagram's progress. Under reduced motion it stays whole (1) and nothing listens. */
export function useDrawProgress(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1");
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--p", drawProgress(r.top, r.height, window.innerHeight).toFixed(4));
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref]);
}
