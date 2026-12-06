"use client";
import { useId } from "react";
import { LazyVideo } from "@/components/case-study/lazy-video";
import { ORBIT_POSES, av1Type, type Mood } from "@/content/case-studies/orbit-media";
import { orbitHand } from "./fonts";

/* Board 05 · Character, round 4: who Orbit is, as the persona sheet Liam wrote before building him (Knowie-Persona-
   Proposal.pdf, his own; Liam, 6 Dec 2026: no mention of where it was first written, and only its most relevant parts),
   laid out as a brainstorm board that reads left to right: which sibling he is, his traits, how he talks at four moments
   (each with the mood that plays it), and what he never does. Hand-drawn arrows lead from one to the next, and one of the
   app's own pencil sketches sits on the board. The learner is "they" (the sheet said "her"), and the sheet's "exam" is
   Orbit's "test". Then his 12 moods, one tile each, each a seamless loop of that mood (scripts/capture/
   orbit-mood-loops.mjs), playing only while on screen; under them, one link to his character page. Reduced motion:
   every tile on its poster. */

export const CHARACTER_LINE = "Orbit is their older sibling.";

/** The persona sheet's parts, in its own words (cut down; "her" is "them", "exam" is "test"). */
export const PERSONA = {
  question: "Which sibling is he?",
  pick: "The older one who's still fun",
  other: "The younger, goofy one",
  traits: ["Confident", "Warm and honest", "Cheeky", "Patient", "On their side"],
  moments: [
    { moment: "Wrong answer", mood: "wrong", line: "I'd have picked that one too. It's a trap." },
    { moment: "Stuck", mood: "stuck", line: "This one's tricky. Let's try it another way." },
    { moment: "Low score", mood: "calm", line: "Okay, those questions fought back. Round two?" },
    { moment: "High score", mood: "proud", line: "Fine, you don't need me anymore. I'll still come to the test." },
  ],
  never: ["Interrupts a question", "Cheers a wrong answer", "Guilts them about a streak", "Jokes about them"],
} as const satisfies {
  moments: readonly { moment: string; mood: Mood; line: string }[];
  [k: string]: unknown;
};
/** One of the app's own pencil sketches (the AD 43 board: ships, the shore, Rome's eagle), cut from the board loop's
 *  last frame; drawn with `lighten` so its dark ground melts into the page's. */
export const PERSONA_SKETCH = { src: "/case-studies/orbit/character/sketch-ad43.webp", width: 650, height: 370 } as const;

/** A pencil arrow from one station to the next (the app's hand: a slightly bowed line, an open head). */
function Arrow() {
  return (
    <svg className="pb-arrow" viewBox="0 0 64 40" aria-hidden="true" focusable="false">
      <path d="M3 24 C 18 15, 36 13, 57 19" />
      <path d="M48 11 L 58 19.5 L 47 26.5" />
    </svg>
  );
}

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

      <div className="pboard" role="group" aria-label="Orbit's persona: who he is, how he talks, what he never does">
        <div className="pb-st pb-who">
          <p className="label">{PERSONA.question}</p>
          <div className="pb-card pick">
            <p className="pb-tag">My pick</p>
            <p className="pb-t">{PERSONA.pick}</p>
            <svg className="pb-loop" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path d="M150 8 C 236 6, 292 40, 291 100 C 290 160, 230 193, 146 192 C 60 191, 9 158, 10 98 C 11 40, 70 9, 158 12 C 196 13, 222 19, 240 28" />
            </svg>
          </div>
          <div className="pb-card other">
            <p className="pb-t">{PERSONA.other}</p>
          </div>
        </div>
        <Arrow />
        <div className="pb-st pb-traits">
          <p className="label">Traits</p>
          <ul>{PERSONA.traits.map((t) => <li key={t}>{t}</li>)}</ul>
          {/* eslint-disable-next-line @next/next/no-img-element -- a sketch from the app, decoration only */}
          <img className="pb-sketch" src={PERSONA_SKETCH.src} alt="" width={PERSONA_SKETCH.width} height={PERSONA_SKETCH.height} loading="lazy" decoding="async" />
        </div>
        <Arrow />
        <div className="pb-st pb-moments">
          <p className="label">What he says</p>
          <ul>
            {PERSONA.moments.map((m) => {
              const p = ORBIT_POSES[m.mood];
              return (
                <li key={m.moment}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- his pose for that moment, transparent, small */}
                  <img src={p.src} alt="" width={p.width} height={p.height} loading="lazy" decoding="async" />
                  <span className="k">{m.moment}</span>
                  <q className="pb-say">{m.line}</q>
                </li>
              );
            })}
          </ul>
        </div>
        <Arrow />
        <div className="pb-st pb-never">
          <p className="label">He never</p>
          <ul>{PERSONA.never.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      </div>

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
