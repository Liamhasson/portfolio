"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ORBIT_COMIC_MEDIA, ORBIT_POSES } from "@/content/case-studies/orbit-media";
import { orbitHand } from "./fonts";

/* Board 05 · Character (docs/prototypes/orbit-mockups.html): who Orbit is, in three parts. The comic, his origin in three
   panels of his engine's real poses, lettered in Caveat (ruling R8, Liam's words). The 12 moods, one tile each on the ink
   ground O5 picked (R1), in the app's order with their names. And Orbit himself, live: the app's own character page
   (public/case-studies/orbit/app, a snapshot that is never edited) in a frame, mounted only once the section comes near.
   It has an embedded mode of its own: a vertical swipe scrolls this page (with releaseScroll's help), taps and sideways
   flicks are his, and under reduced motion it shows his still mode. From 1100 px it renders at 760 × 700 and is scaled
   down to fit the frame, so Orbit and every button row show (R9); below that it renders at the frame's own phone width,
   unscaled (scaled down to a phone the pills would be 6 px). */

export const CHARACTER_LINE = "An older sibling, not a mascot.";
export const COMIC_LETTERING = [
  "A remake of a whiteboard.",
  "Then he got a mind of his own.",
  "So I gave him a class to teach.",
] as const;

export const LIVE_SRC = "/case-studies/orbit/app/character.html";
/** The size the live page is laid out at on desktop, before it is scaled to the frame (R9). */
export const LIVE_FRAME = { width: 760, height: 700 } as const;
/** The live page's scale in a frame this wide (1 until the frame is laid out). */
export const liveScale = (frameWidth: number) => (frameWidth > 0 ? frameWidth / LIVE_FRAME.width : 1);

/** Lets a vertical swipe over the live page scroll this one, as its embedded mode means to (its canvas is pan-y), in two
 *  places where the snapshot (never edited) still holds the page: its root's `overscroll-behavior: none`, which stops the
 *  scroll passing out of the frame, and its stage's touchstart, which cancels every touch on him (against the iOS
 *  magnifier and pinch, which pan-y and his stage's CSS already prevent). His taps and flicks are pointer events, so
 *  they are still his. `win`: the frame's window (same origin). */
export function releaseScroll(win: Window) {
  const doc = win.document;
  for (const el of [doc.documentElement, doc.body]) el?.style.setProperty("overscroll-behavior", "auto");
  win.addEventListener("touchstart", (e) => { if ((e.target as Element | null)?.id === "c") e.stopPropagation(); }, { capture: true, passive: true });
}

export function OrbitCharacter({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const frame = frameRef.current!;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setNear(true);
      io.disconnect();   // mounted once: scrolling back past it never reloads him
    }, { rootMargin: "100% 0px" });
    io.observe(frame);
    const fit = () => frame.style.setProperty("--live-k", String(liveScale(frame.clientWidth)));
    const ro = new ResizeObserver(fit);
    ro.observe(frame);
    fit();
    return () => { io.disconnect(); ro.disconnect(); };
  }, []);

  return (
    <section aria-labelledby={id} data-block={kind} className={`f character ${orbitHand.variable}`}>
      <div className="g12 chr-head">
        <h2 id={id} className="title">{title}</h2>
        <p className="display">{CHARACTER_LINE}</p>
      </div>

      <ol className="comic" aria-label="How Orbit began, in three panels">
        {ORBIT_COMIC_MEDIA.map((m, i) => (
          <li key={m.src} className="panel">
            {/* eslint-disable-next-line @next/next/no-img-element -- transparent art over the panel, sized by the panel */}
            <img src={m.src} alt={m.alt} width={m.width} height={m.height} loading="lazy" decoding="async" />
            <p className="say">{COMIC_LETTERING[i]}</p>
          </li>
        ))}
      </ol>

      <ul className="moods" aria-label="Orbit's 12 moods">
        {Object.entries(ORBIT_POSES).map(([mood, m]) => (
          <li key={mood} className="mood" data-mood={mood}>
            {/* eslint-disable-next-line @next/next/no-img-element -- his transparent render on the tile's ground */}
            <img src={m.src} alt={m.alt} width={m.width} height={m.height} loading="lazy" decoding="async" />
            <span className="mood-name">{m.label}</span>
          </li>
        ))}
      </ul>

      <div className="live">
        <div className="g12">
          <p className="label">Live on the page</p>
          <p className="cap6">Tap a mood. Watch him blend.</p>
        </div>
        <div ref={frameRef} className="live-frame">
          {near && (
            <iframe src={LIVE_SRC} title="Orbit, live: tap a mood and watch him change" loading="lazy"
              onLoad={(e) => { const w = e.currentTarget.contentWindow; if (w) { try { releaseScroll(w); } catch { /* not ours to reach */ } } }} />
          )}
        </div>
      </div>
    </section>
  );
}
