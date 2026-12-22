"use client";
import { useEffect, useRef, type CSSProperties } from "react";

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

/** One quiet moment between the problem and the solution. */
export const QUIET: readonly Piece[] = [
  { id: "ship-far", size: [489, 408], x: 17, y: 30, w: 150, d: 30, r: -3 },
  { id: "eagle-far", size: [282, 535], x: 72, y: 22, w: 74, d: 24, r: 4 },
  { id: "crown-hot", size: [385, 295], x: 50, y: 50, w: 250, d: 90, r: -5 },
  { id: "dragon-near", size: [505, 564], x: 95, y: 74, w: 430, d: 240, r: 6 },
  { id: "seal-near", size: [391, 382], x: 4, y: 92, w: 260, d: 200, r: -8 },
];

/** The app's home screen among its drawings, beside the outcome. */
export const HOME: readonly Piece[] = [
  { id: "ballot-far", size: [402, 492], x: 22, y: 12, w: 84, d: 24, r: -6 },
  { id: "crown-far", size: [415, 325], x: 84, y: 9, w: 110, d: 30, r: 7 },
  { id: "chip", size: [708, 188], x: 60, y: 26, w: 208, d: 60 },
  { id: "disc", size: [430, 427], x: 44, y: 53, w: 176, d: 110 },
  { id: "say", size: [500, 221], x: 82, y: 43, w: 170, d: 84 },
  { id: "seal-hot", size: [337, 328], x: 84, y: 69, w: 150, d: 90, r: 9 },
  { id: "days", size: [480, 188], x: 27, y: 78, w: 160, d: 70 },
  { id: "dragon-near", size: [505, 564], x: 92, y: 103, w: 330, d: 210, r: 8 },
];

export const OrbitQuiet = () => <Drift pieces={QUIET} className="f drift-quiet" />;
