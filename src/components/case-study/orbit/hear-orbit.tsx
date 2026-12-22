"use client";
import { useEffect, useRef, useState } from "react";
import type { Voice } from "@/content/case-studies/orbit-journey";

/** "Hear Orbit" (Liam, 22 Dec 2026): the class's own voice, over the step's film. Silent until it's pressed. Pressing it
 *  takes the film back to just before he speaks and starts both together, as the recording is cut to the film. It stops
 *  when the step is no longer the one on screen, when the tab is hidden, or on a second press. */
const FROM = 2.4;   // seconds into the film: he starts at 3.07

export function HearOrbit({ voice, on, onStart, film }: { voice: Voice; on: boolean; onStart: () => void; film: () => HTMLVideoElement | null }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const stop = () => { ref.current?.pause(); setPlaying(false); };

  useEffect(() => { if (!on) ref.current?.pause(); }, [on]);
  useEffect(() => {
    const a = ref.current!, hide = () => { if (document.hidden) a.pause(); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); a.pause(); };
  }, []);

  /** The film at `t` seconds, playing; nothing under reduced motion. */
  const together = (t: number) => {
    const v = film();
    if (!v || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    try { v.currentTime = t; } catch { /* not loaded: it starts at its beginning */ }
    void v.play()?.catch(() => {});
  };

  const press = () => {
    const a = ref.current!;
    if (playing) { stop(); return; }
    onStart();
    together(FROM);
    a.currentTime = FROM;
    setPlaying(true);
    void a.play()?.catch(() => setPlaying(false));
  };

  return (
    <div className="hear">
      <button type="button" className="hear-b" data-on={playing ? "yes" : undefined} onClick={press}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          {playing ? <rect x="7" y="7" width="10" height="10" rx="2" /> : <path d="M8.5 5.6v12.8a.8.8 0 0 0 1.22.68l10.2-6.4a.8.8 0 0 0 0-1.36l-10.2-6.4a.8.8 0 0 0-1.22.68z" />}
        </svg>
        {playing ? "Stop" : "Hear Orbit"}
      </button>
      <p>{voice.line}</p>
      <audio ref={ref} src={voice.src} preload="none"
        // the recording takes a moment to load and the film doesn't wait for it, so the film goes to where he really is
        onPlaying={() => together(ref.current!.currentTime)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
    </div>
  );
}
