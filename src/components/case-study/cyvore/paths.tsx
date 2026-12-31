"use client";
import { useEffect, useRef } from "react";

/** Two paths become one, drawn once as they arrive, ending on who the site was made for (31 Dec 2026: the end had no name). */
export function Paths() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.drawn = "no";   // (without scripts, or with reduced motion, it is simply there)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.drawn = "yes"; io.disconnect(); } }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="v paths">
      <svg viewBox="0 0 640 400" role="img" aria-label="Two paths, one for investors and one for security leads, become one: the technical people investors rely on">
        <path pathLength={1} d="M60 112H200V152H260V192H330" />
        <path pathLength={1} d="M60 288H200V248H260V208H330" />
        <path pathLength={1} className="one" d="M330 200H560" />
        <g className="end"><circle cx="572" cy="200" r="12" /><text x="584" y="136" textAnchor="end">The technical people</text><text x="584" y="168" textAnchor="end">investors rely on</text></g>
        <text x="60" y="92">Investors</text>
        <text x="60" y="326">Security leads</text>
      </svg>
    </div>
  );
}
