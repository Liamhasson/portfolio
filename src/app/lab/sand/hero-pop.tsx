import Link from "next/link";
import { useEffect, useRef } from "react";
import type { HeroThing } from "@/lib/hero-drawing";
import { bubble } from "@/lib/hero-bubble";
import "./hero-pop.css";

/**
 * What came of a project, as a notification that points at the thing the sand is (Liam, 2026-12-30, picked out of four: "it needs
 * to be one shape, the whole bubble, not a square and then a small triangle", no "now", and "progressive disclosure": the
 * project, then what came of it, then what it is). hero-ways.tsx says where it stands (CSS variables) and when it is on (is-in);
 * the steps are hero-pop.css's.
 */
/** The room over the thing it needs on a small window (px), where it stands over it: a tall one, a short one, one on its side. */
export const ROOM = { tall: 142, short: 104, side: 100 } as const;
/** How near its middle a thing's own body ends (of half its box): where the pop-up points. In HERO_THINGS' order. */
export const NEAR = [0.8, 0.84, 0.52, 0.86] as const;

export function HeroPop({ thing, hold, leave }: { thing: HeroThing; hold: () => void; leave: () => void }) {
  const card = useRef<HTMLAnchorElement>(null), line = useRef<SVGPathElement>(null);
  useEffect(() => {
    const el = card.current!, texts = [...el.querySelectorAll<HTMLElement>("[data-fit]")];
    // each text no wider than its longest line: the bubble fits what it says at every step
    const fit = () => {
      const scale = el.getBoundingClientRect().width / el.offsetWidth || 1;   // (it is measured while still small)
      texts.forEach((t) => { t.style.width = ""; });
      const wide = texts.map((t) => { const r = document.createRange(); r.selectNodeContents(t); return Math.max(0, ...[...(r.getClientRects?.() ?? [])].map((b) => b.width)); });
      texts.forEach((t, i) => { if (wide[i] > 0) t.style.width = `${Math.ceil(wide[i] / scale) + 1}px`; });
    };
    const draw = () => line.current?.setAttribute("d", bubble(el.offsetWidth, el.offsetHeight, el.closest<HTMLElement>(".hw-say")?.dataset.over === "wide" ? "left" : "below"));
    // (its outline is drawn again as it opens)
    const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(draw);
    sized?.observe(el); draw();
    // (how wide a line may be depends on where it stands: measured as it comes on, and when it moves to another side)
    const say = el.closest<HTMLElement>(".hw-say"), moved = new MutationObserver(() => { fit(); draw(); });
    if (say) moved.observe(say, { attributes: true, attributeFilter: ["class", "data-over", "data-short"] });
    window.addEventListener("resize", fit); void document.fonts?.ready.then(fit);
    return () => { sized?.disconnect(); moved.disconnect(); window.removeEventListener("resize", fit); };
  }, []);
  return (
    <Link ref={card} href={thing.href} tabIndex={-1} className="hp-card" onPointerEnter={hold} onPointerLeave={leave}>
      <svg className="hp-shape" aria-hidden><path ref={line} /></svg>
      {/* eslint-disable-next-line @next/next/no-img-element -- (2 KB each, already at its size) */}
      <img className="hp-icon" src={`/hero/icons/${thing.icon}.webp`} alt="" width={44} height={44} draggable={false} />
      <span className="hp-body">
        <b>{thing.project}</b>
        <span className="hp-step hp-big"><span><strong data-fit="">{thing.big}</strong></span></span>
        <span className="hp-step hp-small"><span><span data-fit="">{thing.small}</span></span></span>
      </span>
    </Link>
  );
}
