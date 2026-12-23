"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ORBIT_HERO_FILM } from "@/content/case-studies/orbit-media";
import "./orbit.css";

const REDUCED = "(prefers-reduced-motion: reduce)";

/** The AV1 file where the browser says it plays it, else the mp4. */
const sourceOf = (v: HTMLVideoElement) => (v.canPlayType(ORBIT_HERO_FILM.type) === "probably" ? ORBIT_HERO_FILM.webm : ORBIT_HERO_FILM.mp4);

/**
 * The hero (Liam, 23 Dec 2026): his 27-second ad, in a frame of its own. It has cream scenes as well as black ones, so
 * nothing of the page lies over it but its own buttons. It starts by itself without sound, the only way browsers allow,
 * and "Play with sound" starts it over from its first beat. It plays once and rests on its last picture, Orbit and his
 * name. It stops while the hero is off the screen. Reduced motion, or a browser that refuses to play by itself: the last
 * picture, and play is one press away.
 */
export function OrbitHeroFilm() {
  const box = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);  // the film has a picture up: the poster goes
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  const [sound, setSound] = useState(false);
  const [still, setStill] = useState(false);       // the poster shows the end of the film, not its start
  const hold = useRef(false);                      // the reader's own pause, or the film's end: scrolling back doesn't undo it

  const load = useCallback(() => {
    const v = film.current; if (!v || v.getAttribute("src")) return;
    v.preload = "auto"; v.src = sourceOf(v);
  }, []);
  const refuse = useCallback(() => { hold.current = true; setStill(true); setPaused(true); }, []);
  const play = useCallback(() => {
    load(); hold.current = false; setPaused(false); setEnded(false);
    void film.current?.play()?.catch((e: unknown) => { if ((e as Error)?.name === "NotAllowedError") refuse(); });
  }, [load, refuse]);

  useEffect(() => {
    const v = film.current!;
    if (window.matchMedia?.(REDUCED).matches) queueMicrotask(refuse);
    else queueMicrotask(play);
    let seen: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      seen = new IntersectionObserver(([e]) => {
        // the menu's backing is the page's brown: it waits until the film goes under the menu (orbit.css)
        document.documentElement.toggleAttribute("data-over-film", e.intersectionRatio >= 0.99);
        if (e.intersectionRatio < 0.15) v.pause();
        else if (!hold.current && v.paused && v.getAttribute("src")) play();
      }, { threshold: [0, 0.15, 0.99] });
      seen.observe(box.current!);
    }
    return () => { seen?.disconnect(); document.documentElement.removeAttribute("data-over-film"); v.pause(); };
  }, [play, refuse]);

  const again = () => { load(); film.current!.currentTime = 0; play(); };
  const toggle = () => {
    if (ended) again();
    else if (paused) play();
    else { hold.current = true; setPaused(true); film.current?.pause(); }
  };
  const toggleSound = () => {
    const v = film.current!, on = !sound;
    setSound(on); v.muted = !on;
    if (on) again();                                // the music is written to the picture: from its first beat
  };

  const { start, end, alt, width, height } = ORBIT_HERO_FILM;
  const resting = paused || ended;
  return (
    <div className="hf" data-started={started || undefined}>
      <div ref={box} className="hf-box">
        <video ref={film} className="hf-v" muted playsInline preload="none" aria-hidden="true" tabIndex={-1}
          onPlaying={() => setStarted(true)} onEnded={() => { hold.current = true; setEnded(true); }} />
        <picture>
          <source media={REDUCED} srcSet={end} />
          <img className="hf-poster" src={still ? end : start} alt={alt} width={width} height={height} fetchPriority="high" decoding="async" />
        </picture>
        <div className="hf-ctl">
          <button type="button" className="hf-btn" onClick={toggle} aria-label={ended ? "Play the film again" : resting ? "Play the film" : "Pause the film"}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {ended ? <><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></> : resting ? <path d="M7 4.5v15l12-7.5z" /> : <path d="M9 5v14M15 5v14" />}
            </svg>
          </button>
          <button type="button" className="hf-btn hf-sound" onClick={toggleSound}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M11 5 6 9H3v6h3l5 4z" />{sound ? <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
            </svg>
            {sound ? "Sound off" : "Play with sound"}
          </button>
        </div>
      </div>
    </div>
  );
}
