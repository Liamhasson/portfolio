"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { AV1_LEVEL } from "@/content/case-studies/orbit-media";
import { JOURNEY_SCREEN } from "@/content/case-studies/orbit-journey";
import type { Media } from "@/lib/case-studies/types";
import { AppScreen } from "./app-screen";

/** Pieces of the app and of its drawings, floating at different depths (Liam, 22 Dec 2026: "floating UI elements ... among
 *  these sketches, giving some depth of field"). The near ones are big and soft, the far ones small and soft, the ones
 *  between are sharp. They pass at their own speeds as the page scrolls, eased, and rest when it does. Pictures only, so
 *  they're hidden from screen readers; reduced motion: they stay where they are. */
const DIR = "/case-studies/orbit/float";
/** `x`, `y`: the piece's middle, in % of the box; `w`: its width in page units; `d`: how far it moves, in page units, as
 *  the box crosses the screen (near things move more); `r`: its tilt in degrees. */
export type Piece = { id: string; size: readonly [number, number]; x: number; y: number; w: number; d: number; r?: number };

export function Drift({ pieces, className }: { pieces: readonly Piece[]; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, seen = false, now = 0, first = true;
    const step = () => {
      const r = el.getBoundingClientRect(), h = window.innerHeight;
      const to = Math.max(-1, Math.min(1, (r.top + r.height / 2 - h / 2) / ((h + r.height) / 2)));   // 1 below the screen, 0 in its middle, -1 above
      now = first ? to : now + (to - now) * 0.12; first = false;
      if (Math.abs(to - now) < 0.0005) now = to;
      el.style.setProperty("--p", now.toFixed(4));
      raf = seen && now !== to ? requestAnimationFrame(step) : 0;
    };
    const go = () => { if (seen && !raf) raf = requestAnimationFrame(step); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); else first = true; }, { rootMargin: "20% 0px" });
    io.observe(el);
    window.addEventListener("scroll", go, { passive: true });
    window.addEventListener("resize", go);
    return () => { io.disconnect(); cancelAnimationFrame(raf); window.removeEventListener("scroll", go); window.removeEventListener("resize", go); };
  }, []);
  return (
    <div ref={ref} className={`drift ${className}`} aria-hidden="true">
      {pieces.map((p) => (
        // eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy
        <img key={p.id} src={`${DIR}/${p.id}.webp`} alt="" width={p.size[0]} height={p.size[1]} loading="lazy" decoding="async"
          style={{ "--x": `${p.x}%`, "--y": `${p.y}%`, "--w": p.w, "--d": p.d, "--r": `${p.r ?? 0}deg` } as CSSProperties} />
      ))}
    </div>
  );
}

/** Around the app's first screen, between the problem and the solution, reaching into both. Nothing passes over the phone. */
export const QUIET: readonly Piece[] = [
  { id: "ship-far", size: [489, 408], x: 13, y: 10, w: 150, d: 30, r: -3 },
  { id: "eagle-far", size: [282, 535], x: 76, y: 8, w: 74, d: 24, r: 4 },
  { id: "crown-hot", size: [385, 295], x: 23, y: 46, w: 230, d: 90, r: -5 },
  { id: "dragon-near", size: [505, 564], x: 87, y: 58, w: 400, d: 220, r: 6 },
  { id: "seal-near", size: [391, 382], x: 8, y: 90, w: 260, d: 180, r: -8 },
];

/** The app's home screen among its drawings, beside the outcome; each piece whole, never cut by the next project. */
export const HOME: readonly Piece[] = [
  { id: "ballot-far", size: [402, 492], x: 22, y: 12, w: 84, d: 24, r: -6 },
  { id: "crown-far", size: [415, 325], x: 84, y: 9, w: 110, d: 30, r: 7 },
  { id: "chip", size: [708, 188], x: 60, y: 26, w: 208, d: 60 },
  { id: "disc", size: [430, 427], x: 44, y: 53, w: 176, d: 110 },
  { id: "say", size: [500, 221], x: 82, y: 43, w: 170, d: 84 },
  { id: "days", size: [480, 188], x: 27, y: 78, w: 160, d: 70 },
  { id: "dragon-near", size: [505, 564], x: 82, y: 78, w: 280, d: 130, r: 8 },
];

/** The first screen a learner sees (Liam, 23 Dec 2026: "really cool, and we don't show it at all"), as the answer to the
 *  problem: "Understand it. Remember it." The drawings pour out of Orbit on the phone, and float past around it. Filmed from
 *  the live app (bee070b) on a first visit. */
export const WELCOME_FILM: Media = {
  src: "/case-studies/orbit/shown/welcome.mp4", poster: "/case-studies/orbit/shown/welcome-first.webp", ...JOURNEY_SCREEN,
  alt: "The app's first screen. Drawings of everything there is to learn pour out of Orbit, go back into him, and his spheres come out joined up. Under him: Understand it. Remember it.",
};
export const OrbitQuiet = () => (
  <section className="f quiet-first" aria-label="The app's first screen">
    <Drift pieces={QUIET} className="drift-quiet" />
    {/* eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy; shown only with reduced motion */}
    <AppScreen m={WELCOME_FILM} fit="full" level={AV1_LEVEL.journey} still={<img className="jr-still" src="/case-studies/orbit/shown/welcome.webp" alt="" width={JOURNEY_SCREEN.width} height={JOURNEY_SCREEN.height} loading="lazy" decoding="async" />} />
  </section>
);
