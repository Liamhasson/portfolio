"use client";
import { useId, type CSSProperties } from "react";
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
   28 Nov: he must stand inside them, 8d76c69 and bca63f6); and today's Orbit (28 Nov on).
   Round 6 (Liam, 6 Dec 2026): the circle round today's look read as part of his spheres, so it's gone. His look is now a
   rough sketchbook of the real looks he had and lost (SKETCHES), today's Orbit big and moving beside it (FINAL). */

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

/** How he got his look (round 6, Liam, 6 Dec 2026: "a rough sketchbook to the left, the chosen look big on the right"):
 *  every sketch is a look the real Orbit had, rendered from the app's own code at its date and only then drawn over as
 *  a pencil trace, half inked, or left in colour (public/case-studies/orbit/character/sk-*.webp). The 12 Nov looks come
 *  from the first Orbit (its repo at 0bad651^): the lab's Mouth switch (left off ever since), spiral eyes when shaken
 *  (d1caef8: wide eyes instead), > < eyes when squeezed (0bad651: a calmer squint), and the proud burst and stadium wave
 *  (the halo is still his default). Lids and a shine, and the spheres behind him, are 27 Nov (0650bd1, be54e60). `at`:
 *  its place on the sketchbook in board units, and its tilt; `mark`: a chalk loop round the flaw, or a cross through
 *  it (x, y, w, h in % of the picture). */
type Sketch = {
  id: string; date: string; alt: string; size: readonly [number, number];
  at: { x: number; y: number; w: number; r: number };
  mark?: { kind: "loop" | "cross"; box: readonly [number, number, number, number] };
} & ({ say: string } | { note: string });
export const SKETCHES: readonly Sketch[] = [
  { id: "start", date: "12 Nov", say: "It cannot be just a plain ball with eyes.", size: [668, 364], at: { x: 0, y: 0, w: 330, r: -2.5 },
    alt: "A pencil trace of the fourth pass: a plain ball with two dot eyes and a few spheres." },
  { id: "mouth", date: "12 Nov", note: "No mouth.", size: [577, 299], at: { x: 372, y: 6, w: 250, r: 3 }, mark: { kind: "loop", box: [38, 38, 24, 22] },
    alt: "Orbit in colour with a small smiling mouth, from the first lab's Mouth switch." },
  { id: "chevron", date: "12 Nov", note: "> < → a squint", size: [580, 296], at: { x: 505, y: 214, w: 215, r: -3.5 }, mark: { kind: "loop", box: [35, 22, 32, 26] },
    alt: "A pencil trace of Orbit squeezed, his eyes drawn as two chevrons." },
  { id: "spiral", date: "12 Nov", note: "Spirals → wide eyes", size: [580, 291], at: { x: 6, y: 254, w: 262, r: 2 }, mark: { kind: "loop", box: [36, 25, 28, 28] },
    alt: "Orbit half traced, half in colour, with spiral eyes from being shaken." },
  { id: "burst", date: "12 Nov", note: "Burst? Wave? Halo won.", size: [580, 291], at: { x: 292, y: 236, w: 236, r: -5 }, mark: { kind: "cross", box: [25, 10, 50, 80] },
    alt: "A pencil trace of Orbit proud, his spheres bursting out to both sides." },
  { id: "wave", date: "12 Nov", size: [580, 318], at: { x: 292, y: 418, w: 215, r: 4 }, mark: { kind: "cross", box: [25, 10, 50, 80] }, note: "",
    alt: "A pencil trace of Orbit proud, his spheres in a stadium wave around him." },
  { id: "lids", date: "27 Nov", note: "Too anime.", size: [622, 364], at: { x: 24, y: 462, w: 240, r: -2 }, mark: { kind: "loop", box: [30, 20, 32, 28] },
    alt: "Orbit in colour with half-closed lids and a white shine in each eye, looking cross." },
  { id: "behind", date: "27 Nov", note: "Behind → inside.", size: [606, 572], at: { x: 505, y: 398, w: 215, r: 2.5 },
    alt: "Orbit half traced, half in colour, inside a ring of faint see-through spheres, all behind him." },
];
/** The tag on everything crossed out (counted as a label, as "My pick" is). */
export const DROPPED = "Dropped";
export const sketchSrc = (id: string) => `/case-studies/orbit/character/sk-${id}.webp`;
/** Today's Orbit, big: his Searching loop (every sphere around him), the 28 Nov look. */
export const FINAL = { date: "28 Nov", name: "Full eyes, solid spheres", why: "One action per mood.", mood: "search" } as const satisfies { mood: Mood; [k: string]: string };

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

/** A chalk mark on a sketch: a loose loop round what was wrong, or a cross through it (box: x, y, w, h in %). */
function Mark({ kind, box }: { kind: "loop" | "cross"; box: readonly [number, number, number, number] }) {
  const [x, y, w, h] = box;
  return (
    <svg className={`lk-mark ${kind}`} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
      viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {kind === "loop"
        ? <path d="M52 4 C 82 3, 98 24, 97 50 C 96 78, 76 97, 48 96 C 20 95, 3 76, 4 49 C 5 22, 26 5, 56 7 C 70 8, 80 13, 86 19" />
        : <><path d="M8 10 C 35 38, 62 64, 93 92" /><path d="M90 8 C 64 36, 38 64, 10 94" /></>}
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
          <ol className="lk-book" aria-label="Looks he had and lost, 12 to 27 Nov">
            {SKETCHES.map((k) => (
              <li key={k.id} className="lk-sk" data-id={k.id}
                style={{ "--x": k.at.x, "--y": k.at.y, "--w": k.at.w, "--r": `${k.at.r}deg` } as CSSProperties}>
                <figure>
                  <div className="lk-img">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a look the real Orbit had, drawn over, transparent */}
                    <img src={sketchSrc(k.id)} alt={k.alt} width={k.size[0]} height={k.size[1]} loading="lazy" decoding="async" />
                    {k.mark && <Mark kind={k.mark.kind} box={k.mark.box} />}
                  </div>
                  {("say" in k || k.note) && (
                    <figcaption className="lk-note">
                      <span className="k">{k.date}</span>
                      {"say" in k ? <q>{k.say}</q> : <span>{k.note}</span>}
                    </figcaption>
                  )}
                </figure>
              </li>
            ))}
          </ol>
          <figure className="lk-final">
            <div className="lk-stage">
              <LazyVideo deferPoster src={ORBIT_POSES[FINAL.mood].video} poster={ORBIT_POSES[FINAL.mood].poster} label={ORBIT_POSES[FINAL.mood].alt}
                webm={ORBIT_POSES[FINAL.mood].video.replace(/\.mp4$/, ".webm")} webmType={av1Type(ORBIT_POSES[FINAL.mood].av1Level)} />
            </div>
            <figcaption>
              <span className="k">{FINAL.date} · Final</span>
              <span className="pb-t">{FINAL.name}</span>
              <span className="pb-why">{FINAL.why}</span>
            </figcaption>
          </figure>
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
