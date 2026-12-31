"use client";

/**
 * The hero's front layer, on Lusion's about-page system (measured 2026-10-09: Aeonik 400 everywhere, display ~4vw at
 * line-height 1.15, the scroll cue ~1.75vw bottom right on desktop and centred ~4vw on phones, 4.9% side margins).
 * Ours in Geist. Lines rise in from a mask, staggered (approved). Copy from the production plan §5.1.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { nameRoll } from "@/lib/name-roll";
import { HeroCopy } from "./hero-copy";
import { HeroDrawing } from "./hero-drawing";
import { HeroWays } from "./hero-ways";

const RISE = "hero-rise";
const noWatch = () => () => {};
/** (?hero=tunnel: the version before, to compare; it goes once this one is approved) */
let before: boolean | undefined;
const askedBefore = () => (before ??= new URLSearchParams(window.location.search).get("hero") === "tunnel");

/**
 * The copy is on screen from the first frame and drifts up and out, line by line, as the cloud becomes the ball. No text
 * over the desk (Liam, 2026-10-11: the headline there is gone).
 */
const STAGGER = 0.15;

function Line({ children, delay, className = "" }: { children: React.ReactNode; delay: number; className?: string }) {
  return (
    <span className="block overflow-hidden pb-[0.12em]">
      <span className={`${RISE} block ${className}`} style={{ animationDelay: `${delay}ms` }}>
        {children}
      </span>
    </span>
  );
}

/** The hero copy leaving as the cloud becomes the ball (Liam, 2026-10-11): line by line, a slow upward drift and fade. */
export function driftOut(e: number, i: number): { y: number; opacity: number } {
  const t0 = Math.min(Math.max((e - i * STAGGER) / (1 - 2 * STAGGER), 0), 1);
  const t = t0 * t0 * (3 - 2 * t0);
  return { y: t === 0 ? 0 : -t * 9, opacity: 1 - t };
}

/** The scroll cue's place and type: in the middle on every screen (the hero's, and the desk's "Keep scrolling"; Liam, 2026-12-30: "everything is in the center").
 *  Small (Liam's hero review, 2026-12-29): it was the size of the line above it, and brighter. */
const CUE = "absolute bottom-[clamp(20px,3vw,44px)] left-0 right-0 text-center text-[13px] uppercase tracking-[0.04em] md:text-[14px]";

/**
 * `exit`: 0 holding .. 1 gone (staggered per line). `scrolled`: 0 at the top .. (the scroll cue fades once it moves).
 * `keep`: the desk's "Keep scrolling" is on (desk-invite.ts; Liam, 2026-10-18): it rises in like the hero's cue, in its
 * place, and fades out as soon as the visitor scrolls.
 */
export function HeroOverlay({ exit, scrolled, keep }: { exit: () => number; scrolled: () => number; keep?: () => boolean }) {
  const root = useRef<HTMLDivElement>(null);
  // how many times "Keep scrolling" has come in (each time its line rises again)
  const [keepShown, setKeepShown] = useState(0);
  const tunnel = useSyncExternalStore(noWatch, askedBefore, () => false);
  useEffect(() => {
    let raf = 0, keepOn = false;
    const tick = () => {
      const e = exit();
      // the name in the nav rolls over into LIAM HASSON as "Hi, I'm Liam." leaves (nav-name.tsx; Liam, 2026-10-12)
      nameRoll.set(1 - driftOut(e, 0).opacity);
      const el = root.current;
      if (el) {
        el.querySelectorAll<HTMLElement>("[data-exit]").forEach((line) => {
          const { y, opacity } = driftOut(e, Number(line.dataset.exit));
          line.style.transform = y !== 0 ? `translate3d(0,${y}vh,0)` : "";
          line.style.opacity = String(opacity);
          if (line.dataset.exit === "2") line.style.visibility = opacity > 0 ? "" : "hidden";   // (its links: gone, not only unseen)
        });
        const cue = el.querySelector<HTMLElement>("[data-cue]");
        if (cue) cue.style.opacity = String(1 - Math.min(scrolled() / 0.03, 1));   // its job is done once scrolling starts
        const k = keep?.() ?? false;
        if (k !== keepOn) {
          keepOn = k;
          const el2 = el.querySelector<HTMLElement>("[data-keep-cue]");
          if (el2) { el2.style.opacity = k ? "1" : "0"; el2.setAttribute("aria-hidden", String(!k)); }
          if (k) setKeepShown((n) => n + 1);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [exit, scrolled, keep]);

  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-10 text-[#f4efe9]" data-testid="hero-overlay">
      <style>{`
        @keyframes ${RISE} { from { transform: translateY(105%); opacity: 0; } to { transform: none; opacity: 1; } }
        .${RISE} { animation: ${RISE} 1.1s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @media (prefers-reduced-motion: reduce) { .${RISE} { animation: none; } }
      `}</style>
      <HeroCopy>{tunnel ? <HeroDrawing exit={exit} /> : <HeroWays scrolled={scrolled} />}</HeroCopy>
      <div data-cue className={CUE}>
        <Line delay={800}>Scroll to explore</Line>
      </div>
      {/* over the desk, after a pause: the same cue, saying there's more (a UI cue, not a headline; Liam, 2026-10-18) */}
      {keep && (
        <div data-keep-cue aria-hidden className={`${CUE} opacity-0 transition-opacity duration-500 ease-out`}>
          {keepShown > 0 && <Line key={keepShown} delay={0}>Keep scrolling</Line>}
        </div>
      )}
    </div>
  );
}
