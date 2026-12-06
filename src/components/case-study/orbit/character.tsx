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
   every tile on its poster.
   Round 5 (Liam, 6 Dec 2026: "show more crossed options, more direction we dropped, both visually and conceptually"):
   the board opens with the personalities that were on the table, his pick circled and the rest crossed out, and ends with
   how he got his look, in stills of the real Orbit at each step (rendered from the app's own history, never redrawn).
   Every dropped option is on record: the younger sibling in his persona sheet; the cheerleader in the app's brief ("never
   says Amazing!!"); the tooltip and the grader in the voice that drifted in (19 Nov 2026, "Tap one of the choices above",
   "3 mistakes to practise"), which he pulled back; the fourth pass (12 Nov, the build's starting point; Liam on 27 Nov: "It
   cannot be just a plain ball with eyes"); lids and a shine (27 Nov, commit 0650bd1; the shine "read as anime", 89ae702,
   and clipped lids made him "look angry or judging", 8765c8c); spheres that sat behind him, see-through (27 Nov, be54e60;
   28 Nov: he must stand inside them, 8d76c69 and bca63f6); and today's Orbit (28 Nov on). */

export const CHARACTER_LINE = "Orbit is their older sibling.";

/** The personalities on the table: his pick, then the ones crossed out, each with the line he'd have said or why it went. */
export const DEBATE = {
  question: "Who is he?",
  pick: "The older one who's still fun",
  dropped: [
    { name: "The younger, goofy one", why: "Hard to trust before a test." },
    { name: "A cheerleader", say: "Amazing!!" },
    { name: "A tooltip", say: "Tap one of the choices above." },
    { name: "A grader", say: "3 mistakes to practise." },
  ],
} as const satisfies { dropped: readonly ({ name: string; why: string } | { name: string; say: string })[]; [k: string]: unknown };

/** How he got his look: stills of the real Orbit at each step (public/case-studies/orbit/character/look-*.webp, 336 x 276,
 *  his body the same size in each), the first the starting point, the middle two crossed out, the last circled. */
export const LOOK = [
  { id: "start", date: "12 Nov", name: "The fourth pass", say: "It cannot be just a plain ball with eyes.", state: "start",
    alt: "The fourth pass: a plain orange ball with two dot eyes, a few spheres drifting round him." },
  { id: "lids", date: "27 Nov", name: "Lids and a shine", why: "The shine read as anime. Angry lids.", state: "dropped",
    alt: "Orbit with half-closed lids and a white shine in each eye, looking cross." },
  { id: "behind", date: "27 Nov", name: "Spheres behind him", why: "He belongs inside them.", state: "dropped",
    alt: "Orbit in a ring of faint, see-through spheres, all of them behind him." },
  { id: "now", date: "28 Nov", name: "Full eyes, solid spheres", why: "One action per mood.", state: "kept",
    alt: "Orbit today: full round eyes, solid orange spheres passing in front of him and behind." },
] as const;
/** The tag on everything crossed out (counted as a label, as "My pick" is). */
export const DROPPED = "Dropped";
export const LOOK_SIZE = { width: 336, height: 276 } as const;
export const lookSrc = (id: string) => `/case-studies/orbit/character/look-${id}.webp`;

/** The persona sheet's parts, in its own words (cut down; "her" is "them", "exam" is "test"). */
export const PERSONA = {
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

/** His pick's orange pencil loop. */
function Loop() {
  return (
    <svg className="pb-loop" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M150 8 C 236 6, 292 40, 291 100 C 290 160, 230 193, 146 192 C 60 191, 9 158, 10 98 C 11 40, 70 9, 158 12 C 196 13, 222 19, 240 28" />
    </svg>
  );
}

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

      <div className="pboard" role="group" aria-label="How Orbit's character was decided: who he is, how he talks, what he never does, and how he got his look">
        <div className="pb-row pb-debate">
          <p className="label">{DEBATE.question}</p>
          <ul className="pb-options">
            <li className="pb-card pick">
              <p className="pb-tag">My pick</p>
              <p className="pb-t">{DEBATE.pick}</p>
              <Loop />
            </li>
            {DEBATE.dropped.map((d) => (
              <li key={d.name} className="pb-card other">
                <p className="pb-tag">{DROPPED}</p>
                <p className="pb-t"><s>{d.name}</s></p>
                {"say" in d ? <q className="pb-say">{d.say}</q> : <p className="pb-why">{d.why}</p>}
              </li>
            ))}
          </ul>
        </div>
        <div className="pb-row pb-persona">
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
        <div className="pb-row pb-look">
          <p className="label">His look</p>
          <ol className="pb-looks">
            {LOOK.map((l) => (
              <li key={l.id} className="pb-lk" data-state={l.state}>
                <figure>
                  <div className="pb-lk-img">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a still of the real Orbit at that step, transparent */}
                    <img src={lookSrc(l.id)} alt={l.alt} width={LOOK_SIZE.width} height={LOOK_SIZE.height} loading="lazy" decoding="async" />
                    {l.state === "kept" && <Loop />}
                  </div>
                  <figcaption>
                    <span className="k">{l.date}{l.state === "dropped" && <> · <span className="pb-dropped">{DROPPED}</span></>}</span>
                    <span className="pb-t">{l.state === "dropped" ? <s>{l.name}</s> : l.name}</span>
                    {"say" in l ? <q className="pb-why">{l.say}</q> : <span className="pb-why">{l.why}</span>}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ol>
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
