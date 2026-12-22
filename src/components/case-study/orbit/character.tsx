"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type SyntheticEvent } from "react";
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
   rough sketchbook of the real looks he had and lost (SKETCHES), today's Orbit big and moving beside it (FINAL).
   Round 7 (Liam, 6 Dec 2026: "make the sketches look more like sketches... handmade"): every shape is redrawn as two or
   three loose overlapping strokes with tapered ends over faint construction lines (a guide circle, the axis, the eye
   line), shaded by hand hatching; the colour looks keep their colour with thin sketch strokes round each shape; the
   chalk loops go round two or three times and each cross stroke is gone over twice.
  Round 8 (Liam, 6 Dec 2026): today's Orbit was too big for his frame and sat high; he's now cut again in a square box
  centred on his body with every sphere inside (FINAL_CLIP), and "Final" is in his orange so it reads as the end state.
  Round 9 (Liam, 6 Dec 2026): What he says is only his words; his poses left it, since how he looks comes next.
  Round 10 (Liam, 8 Dec 2026: "move the lab from the how it was built section and replace the 12 states ... so visitors
  can play with it. On default it alternates between states"): the 12 looping tiles are gone, so no loop has a seam. In
  their place is Orbit himself, live: the app's own character page (the lab's recording was of it) in a frame, mounted
  once the section comes near, at the frame's own size on any screen. Left alone, he goes through his moods in the
  app's order (cycleMoods); a tap or a key in the frame hands him to the visitor, and after a quiet while he carries
  on by himself. Under reduced motion he never changes by himself. */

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
 *  its place on the sketchbook in board units, and its tilt; `mark`: the chalk mark drawn into the picture by hand, a
 *  loop that goes round the flaw about twice, or a cross gone over twice (named in the alt text too). */
type Sketch = {
  id: string; date: string; alt: string; size: readonly [number, number];
  at: { x: number; y: number; w: number; r: number };
  mark?: "loop" | "cross";
} & ({ say: string } | { note: string });
export const SKETCHES: readonly Sketch[] = [
  { id: "start", date: "12 Nov", say: "It cannot be just a plain ball with eyes.", size: [708, 404], at: { x: 0, y: 0, w: 330, r: -2.5 },
    alt: "A pencil trace of the fourth pass: a plain ball with two dot eyes and a few spheres." },
  { id: "mouth", date: "12 Nov", note: "No mouth.", size: [617, 339], at: { x: 372, y: 6, w: 250, r: 3 }, mark: "loop",
    alt: "Orbit in colour with a small smiling mouth, from the first lab's Mouth switch, the mouth circled in chalk." },
  { id: "chevron", date: "12 Nov", note: "> < → a squint", size: [620, 336], at: { x: 505, y: 214, w: 215, r: -3.5 }, mark: "loop",
    alt: "A pencil trace of Orbit squeezed, his eyes drawn as two chevrons, one circled in chalk." },
  { id: "spiral", date: "12 Nov", note: "Spirals → wide eyes", size: [620, 331], at: { x: 6, y: 254, w: 262, r: 2 }, mark: "loop",
    alt: "Orbit half traced, half in colour, with spiral eyes from being shaken, one circled in chalk." },
  { id: "burst", date: "12 Nov", note: "Burst? Wave? Halo won.", size: [620, 331], at: { x: 292, y: 236, w: 236, r: -5 }, mark: "cross",
    alt: "A pencil trace of Orbit proud, his spheres bursting out to both sides, crossed out." },
  { id: "wave", date: "12 Nov", size: [620, 358], at: { x: 292, y: 418, w: 215, r: 4 }, mark: "cross", note: "",
    alt: "A pencil trace of Orbit proud, his spheres in a stadium wave around him, crossed out." },
  { id: "lids", date: "27 Nov", note: "Too anime.", size: [662, 404], at: { x: 24, y: 462, w: 240, r: -2 }, mark: "loop",
    alt: "Orbit in colour with half-closed lids and a white shine in each eye, looking cross, one eye circled in chalk." },
  { id: "behind", date: "27 Nov", note: "Behind → inside.", size: [646, 612], at: { x: 505, y: 398, w: 215, r: 2.5 },
    alt: "Orbit half traced, half in colour, inside a ring of faint see-through spheres, all behind him." },
];
/** The tag on everything crossed out (counted as a label, as "My pick" is). */
export const DROPPED = "Dropped";
export const sketchSrc = (id: string) => `/case-studies/orbit/character/sk-${id}.webp`;
/** Today's Orbit, big: his Searching loop (every sphere around him), the 28 Nov look. */
export const FINAL = { date: "28 Nov", name: "Full eyes, solid spheres", why: "One action per mood.", mood: "search" } as const satisfies { mood: Mood; [k: string]: string };
/** Today's Orbit for the Final: his Searching take cut again in a square box centred on his body, every sphere inside it,
    one way with a hard cut (scripts/capture/orbit-final-look.mjs). Its WebM is AV1 level 3.0 (seq_level_idx 4). */
export const FINAL_CLIP = { video: "/case-studies/orbit/character/final.mp4", webm: "/case-studies/orbit/character/final.webm",
  poster: "/case-studies/orbit/character/final.jpg", av1Level: 4 } as const;

/** The persona sheet's parts, in its own words (cut down; "her" is "them", "exam" is "test"). */
export const PERSONA = {
  traits: ["Confident", "Warm and honest", "Cheeky", "Patient", "On their side"],
  moments: [
    { moment: "Wrong answer", line: "I'd have picked that one too. It's a trap." },
    { moment: "Stuck", line: "This one's tricky. Let's try it another way." },
    { moment: "Low score", line: "Okay, those questions fought back. Round two?" },
    { moment: "High score", line: "Fine, you don't need me anymore. I'll still come to the test." },
  ],
  never: ["Interrupts a question", "Cheers a wrong answer", "Guilts them about a streak", "Jokes about them"],
} as const satisfies {
  moments: readonly { moment: string; line: string }[];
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
export const LIVE_LABEL = "Orbit, live";
export const LIVE_LINE = "Tap any mood.";
/** How long each mood shows when he plays them by himself, and how long he waits after the visitor's last touch. */
export const CYCLE_MS = 4000;
export const RESUME_MS = 15000;

/** Lets a vertical swipe over the live page scroll this one, as its embedded mode means to (its canvas is pan-y), in two
 *  places where the snapshot still holds the page: its root's `overscroll-behavior: none`, which stops the scroll passing
 *  out of the frame, and its stage's touchstart, which cancels every touch on him. His taps and flicks are pointer
 *  events, so they are still his. `win`: the frame's window (same origin). (From the first live frame, ec9d918.) */
export function releaseScroll(win: Window) {
  const doc = win.document;
  for (const el of [doc.documentElement, doc.body]) el?.style.setProperty("overscroll-behavior", "auto");
  win.addEventListener("touchstart", (e) => { if ((e.target as Element | null)?.id === "c") e.stopPropagation(); }, { capture: true, passive: true });
}

/** Plays his moods in turn, by pressing the page's own mood pills in their order (Everyday, then Struggle), one every
 *  `every` ms, from the one that's on. A real pointer or key in the frame (a pill's own click is neither) hands him to
 *  the visitor until `resume` ms after their last touch. A tap can land before the frame has loaded and this starts, so
 *  a mood already on other than the first (Calm) counts as the visitor's pick too. `setOn(false)` holds him while the
 *  frame is off screen. */
export function cycleMoods(win: Window, every = CYCLE_MS, resume = RESUME_MS) {
  let on = true, held = false, tick = 0, hold = 0;
  const step = () => {
    const pills = [...win.document.querySelectorAll<HTMLButtonElement>(".pill[data-mood]")];
    if (!pills.length) return;
    const now = pills.findIndex((b) => b.getAttribute("aria-pressed") === "true");
    pills[(now + 1) % pills.length].click();
  };
  const loop = () => { if (on && !held) step(); tick = window.setTimeout(loop, every); };
  const touched = () => { held = true; window.clearTimeout(hold); hold = window.setTimeout(() => { held = false; }, resume); };
  win.addEventListener("pointerdown", touched, { capture: true, passive: true });
  win.addEventListener("keydown", touched, { capture: true });
  const first = win.document.querySelector<HTMLButtonElement>(".pill[data-mood]");
  const pressed = win.document.querySelector<HTMLButtonElement>('.pill[data-mood][aria-pressed="true"]');
  if (pressed && pressed !== first) touched();
  tick = window.setTimeout(loop, every);
  return {
    setOn: (v: boolean) => { on = v; },
    stop: () => {
      window.clearTimeout(tick); window.clearTimeout(hold);
      try { win.removeEventListener("pointerdown", touched, { capture: true }); win.removeEventListener("keydown", touched, { capture: true }); } catch { /* the frame is gone */ }
    },
  };
}

/** His page was made in the app's first colours. Here it takes the ones the app has now (theme.css's class ground, 22 Dec
 *  2026), and its pills lose their outlines, as in the app; the snapshot's own file stays as it was. */
export const EMBER_CSS = ":root{--bg:#1e0d06;--panel:#33190b;--line:transparent;--fg:#fff2e6;--muted:#c39f84;--being:#ff8a4c;--being-ink:#1f0e05}.pill,.corner{border-color:transparent!important}.pill[aria-pressed=true]{background:var(--being);color:var(--being-ink)}.corner{background:#33190b}";
export function paintEmber(doc: Document) {
  const el = doc.createElement("style");
  el.textContent = EMBER_CSS;
  doc.head.append(el);
}

/** Orbit, live: the frame mounts his page once the section comes near and keeps it; he plays by himself while on screen. */
export function LiveOrbit() {
  const frameRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const cycle = useRef<ReturnType<typeof cycleMoods> | null>(null);
  const seen = useRef(false);
  useEffect(() => {
    const frame = frameRef.current!;
    const io = new IntersectionObserver(([e]) => {
      seen.current = e.isIntersecting;
      cycle.current?.setOn(e.isIntersecting);
      if (e.isIntersecting || e.intersectionRatio > 0) setNear(true);
    }, { rootMargin: "100% 0px" });
    io.observe(frame);
    return () => { io.disconnect(); cycle.current?.stop(); cycle.current = null; };
  }, []);
  const onLoad = (e: SyntheticEvent<HTMLIFrameElement>) => {
    const w = e.currentTarget.contentWindow;
    e.currentTarget.dataset.ready = "yes";   // shown once he's in his colours (his page opens in its first, navy look)
    if (!w) return;
    try {
      releaseScroll(w);
      if (w.document?.head) paintEmber(w.document);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      cycle.current?.stop();
      cycle.current = cycleMoods(w);
      cycle.current.setOn(seen.current);
    } catch { /* not ours to reach */ }
  };
  return (
    <figure className="live">
      <div ref={frameRef} className="live-frame">
        {near && <iframe src={LIVE_SRC} title="Orbit, live: tap a mood and watch him change" onLoad={onLoad} />}
      </div>
      <figcaption>
        <span className="label">{LIVE_LABEL}</span>
        <span className="live-line">{LIVE_LINE}</span>
      </figcaption>
    </figure>
  );
}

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
            {PERSONA.moments.map((m) => (
              <li key={m.moment}>
                <span className="k">{m.moment}</span>
                <q className="pb-say">{m.line}</q>
              </li>
            ))}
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
              <LazyVideo deferPoster src={FINAL_CLIP.video} poster={FINAL_CLIP.poster} label={ORBIT_POSES[FINAL.mood].alt}
                webm={FINAL_CLIP.webm} webmType={av1Type(FINAL_CLIP.av1Level)} />
            </div>
            <figcaption>
              <span className="k">{FINAL.date} · <b className="lk-final-tag">Final</b></span>
              <span className="pb-t">{FINAL.name}</span>
              <span className="pb-why">{FINAL.why}</span>
            </figcaption>
          </figure>
        </div>
      </div>

      <LiveOrbit />
    </section>
  );
}
