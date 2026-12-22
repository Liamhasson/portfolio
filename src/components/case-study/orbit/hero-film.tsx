"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ORBIT_HERO_FILM, type HeroFilmShape } from "@/content/case-studies/orbit-media";
import "./orbit.css";

/** Below this the upright film (its question above Orbit, the answers under him); from it, the wide one. As orbit.css. */
const UPRIGHT = "(max-width: 699px)";
const REDUCED = "(prefers-reduced-motion: reduce)";

type Phase = "poster" | "film" | "rest";

/** The AV1 file where the browser says it plays it, else the mp4. */
const sourceOf = (v: HTMLVideoElement, m: { webm: string; mp4: string; type: string }) => (v.canPlayType(m.type) === "probably" ? m.webm : m.mp4);

/**
 * The hero (Liam, 22 Dec 2026): the film plays once, then its last picture stays alive: a quiet clip that starts on the
 * film's last frame and comes round to it, so nothing restarts in front of a reader. The name is the page's own text,
 * never in the film. The two clips are stacked, the resting one underneath: the film gives way only once the other has
 * a picture up. Two small buttons, pause and start over, and both clips stop while the hero is off the screen.
 * Reduced motion, or a browser that refuses to play by itself: the last picture, and play is one press away.
 */
export function OrbitHeroFilm() {
  const box = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null), rest = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<Phase>("poster");
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);       // the poster shows the end of the film, not its start
  const now = useRef({ phase, paused });
  useEffect(() => { now.current.phase = phase; now.current.paused = paused; }, [phase, paused]);

  /** The one that should be moving. */
  const current = useCallback(() => (now.current.phase === "rest" ? rest.current : film.current), []);
  const load = useCallback((v: HTMLVideoElement | null, part: "film" | "rest") => {
    if (!v || v.getAttribute("src")) return;
    const shape: HeroFilmShape = window.matchMedia?.(UPRIGHT).matches ? "upright" : "wide";
    v.preload = "auto";
    v.src = sourceOf(v, ORBIT_HERO_FILM[shape][part]);
  }, []);
  const play = useCallback((v: HTMLVideoElement | null, refused?: () => void) => {
    void v?.play()?.catch((e: unknown) => { if ((e as Error)?.name === "NotAllowedError") refused?.(); });
  }, []);

  useEffect(() => {
    const f = film.current!, r = rest.current!, el = box.current!;
    const refuse = () => { setStill(true); setPaused(true); };
    // the wide film and the upright one are two files: a turned tablet or a dragged window starts over with its own
    const upright = window.matchMedia?.(UPRIGHT);
    const reshape = () => { for (const v of [f, r]) { v.pause(); v.removeAttribute("src"); v.load(); } setPhase("poster"); if (!now.current.paused) { load(f, "film"); play(f, refuse); } };
    upright?.addEventListener?.("change", reshape);
    let seen: IntersectionObserver | undefined;
    if (window.matchMedia?.(REDUCED).matches) queueMicrotask(refuse);
    else { load(f, "film"); play(f, refuse); }
    if (typeof IntersectionObserver !== "undefined") {
      seen = new IntersectionObserver(([e]) => {
        const on = e.intersectionRatio >= 0.15;
        // the menu needs no backing over the film; it comes back before the page's words reach it (orbit.css)
        document.documentElement.toggleAttribute("data-over-film", e.intersectionRatio >= 0.75);
        const v = current();
        if (!on) v?.pause();
        else if (!now.current.paused && v?.paused && !v.ended && v.getAttribute("src")) play(v, refuse);
      }, { threshold: [0, 0.15, 0.75] });
      seen.observe(el);
    }
    return () => { upright?.removeEventListener?.("change", reshape); seen?.disconnect(); document.documentElement.removeAttribute("data-over-film"); f.pause(); r.pause(); };
  }, [current, load, play]);

  const toggle = () => {
    const v = current();
    if (paused) { load(v, phase === "rest" ? "rest" : "film"); setPaused(false); play(v); } else { setPaused(true); v?.pause(); }
  };
  const replay = () => {
    const f = film.current; if (!f) return;
    load(f, "film"); setPaused(false); now.current.paused = false; now.current.phase = "film"; rest.current?.pause();
    f.currentTime = 0; play(f);
  };

  const { wide, upright } = ORBIT_HERO_FILM;
  return (
    <div className="hf" data-phase={phase} data-still={still || undefined}>
      <div ref={box} className="hf-box">
        <video ref={rest} className="hf-v hf-rest" muted playsInline loop preload="none" aria-hidden="true" tabIndex={-1}
          onPlaying={() => { if (now.current.phase !== "film" || film.current?.ended) setPhase("rest") }} />
        <video ref={film} className="hf-v hf-film" muted playsInline preload="none" aria-hidden="true" tabIndex={-1}
          onPlaying={() => setPhase("film")}
          onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration - v.currentTime < 6) load(rest.current, "rest"); }}
          onEnded={() => { load(rest.current, "rest"); if (rest.current) rest.current.currentTime = 0; play(rest.current); }} />
        <picture>
          <source media={`${REDUCED} and ${UPRIGHT}`} srcSet={upright.end} />
          <source media={REDUCED} srcSet={wide.end} />
          <source media={UPRIGHT} srcSet={still ? upright.end : upright.start} />
          <img className="hf-poster" src={still ? wide.end : wide.start} alt={ORBIT_HERO_FILM.alt} width={wide.width} height={wide.height} fetchPriority="high" decoding="async" />
        </picture>
      </div>
      <div className="hf-ctl">
        <button type="button" className="hf-btn" onClick={replay} aria-label="Start the film again">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>
        </button>
        <button type="button" className="hf-btn" onClick={toggle} aria-label={paused ? "Play the film" : "Pause the film"}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{paused ? <path d="M7 4.5v15l12-7.5z" /> : <path d="M9 5v14M15 5v14" />}</svg>
        </button>
      </div>
    </div>
  );
}
