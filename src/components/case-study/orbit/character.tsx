"use client";
import { useId } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { ORBIT_COMIC_MEDIA, ORBIT_POSES, av1Type } from "@/content/case-studies/orbit-media";
import { orbitHand } from "./fonts";

/* Board 05 · Character, round 3 (spec 2026-12-06 §5): who Orbit is, in two parts, both moving. The comic, his origin in
   three panels lettered in Caveat (ruling R8, Liam's words): the board on a phone (it floats), then Orbit thinking, then
   Orbit explaining beside the board, each Orbit a seamless loop of his own engine. Then his 12 moods, one tile each on
   the ink ground (O5, R1), in the app's order, every one a seamless loop of that mood (scripts/capture/
   orbit-mood-loops.mjs), each playing only while its tile is on screen. Under them, one small link opens his character
   page, where a visitor can play with him (the live frame left the page, Open D: the moving moods show his range with
   no tap needed). Reduced motion: every panel and tile on its poster. */

export const CHARACTER_LINE = "Orbit is their older sibling.";
export const COMIC_LETTERING = [
  "A remake of a whiteboard.",
  "Then he got a mind of his own.",
  "So I gave him a class to teach.",
] as const;

/** His character page: the app's own (public/case-studies/orbit/app, a snapshot that is never edited). */
export const LIVE_SRC = "/case-studies/orbit/app/character.html";
export const PLAY_LABEL = "Play with Orbit";

export function OrbitCharacter({ kind, title }: { kind: "supporting"; title: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-block={kind} className={`f character ${orbitHand.variable}`}>
      <div className="g12 chr-head">
        <h2 id={id} className="title">{title}</h2>
        <p className="display">{CHARACTER_LINE}</p>
      </div>

      <ol className="comic" aria-label="How Orbit began, in three panels">
        {ORBIT_COMIC_MEDIA.map((m, i) => (
          <li key={m.src} className="panel" data-moving={m.poster ? "loop" : "float"}>
            {m.poster ? (
              <LazyVideo deferPoster src={m.src} poster={m.poster} label={m.alt} webm={m.src.replace(/\.mp4$/, ".webm")} webmType={av1Type(m.av1Level!)} />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element -- transparent art over the panel, sized by the panel */
              <img src={m.src} alt={m.alt} width={m.width} height={m.height} loading="lazy" decoding="async" />
            )}
            <p className="say">{COMIC_LETTERING[i]}</p>
          </li>
        ))}
      </ol>

      <ul className="moods" aria-label="Orbit's 12 moods">
        {Object.entries(ORBIT_POSES).map(([mood, m]) => (
          <li key={mood} className="mood" data-mood={mood}>
            <LazyVideo deferPoster src={m.video} poster={m.poster} label={m.alt} webm={m.video.replace(/\.mp4$/, ".webm")} webmType={av1Type(m.av1Level)} />
            <span className="mood-name">{m.label}</span>
          </li>
        ))}
      </ul>

      <p className="play">
        <a href={LIVE_SRC} target="_blank" rel="noopener noreferrer">
          {PLAY_LABEL} <span aria-hidden="true">↗</span><span className="vh">: his character page, opens in a new tab</span>
        </a>
      </p>
    </section>
  );
}
