"use client";
import { useEffect, useId, useRef, useState } from "react";
import { AV1_LEVEL, ORBIT_LOOPS, ORBIT_SOLUTION_STILL, av1Type } from "@/content/case-studies/orbit-media";
import { AppScreen } from "./app-screen";
import { createGlassFill } from "./glass-fill";
import { PhoneStage, type PhoneStageHandle } from "./phone-stage";
import { chapterAt, drift, pinProgress, scrollPose, springStep, stackPose, type Step } from "./solution-pin";

/* Board 04 · Solution, round 4 (Liam: "each solution should have its own mockup showing exactly what it refers to"; one
   phone, he chose). From 1100 px the four steps scroll on the left and the phone stays on the right; each step plays its
   own loop on the phone's glass (ORBIT_LOOPS guess, ask, explain, teach), switching as its step reaches the reading line,
   from its start, a soft cross-fade between them. As the page goes through the steps the phone comes a little closer and
   swings round toward us (scrollPose), chasing that pose with a soft spring (springStep), and it floats (drift), so it is
   never fully still. The step under the reading line brightens its caption. Below 1100 px there is no pinned phone: each
   step shows its own loop in the page's flat phone mockup under its caption. Reduced motion or no WebGL2: the same phone,
   still (PhoneStage's still). Chips and the small print are the board's wording (ruling R6); each chip's source links to
   the paper. */

/** 11 Dec 2026 (Liam: the Solution must match the reframed Problem): the answer to "a bank only covers part of what the
 *  test can ask" (was "Built for one date in their calendar.", the answer to the old streak problem). */
export const SOLUTION_OPEN = "Orbit teaches, so new questions make sense.";
/** Round 5 (Liam, 6 Dec 2026: the solutions must read as answers to the problem we found, short, not vague): the goal is
 *  the problem statement's own measure, with the Problem's two numbers (PROBLEM_STATS). Round 6 (Liam: "have a problem,
 *  the problem itself, then below it in bigger letters the solution", no crossed-out line): the opener and each step say
 *  "Problem:" and the problem plainly, in the Problem's own words, and the solution follows. */
export const SOLUTION_GOAL = { line: "Pass on the first try.", today: "Life in the UK: 1 in 4 fail. SAT: 6 in 10 miss." } as const;
/** 11 Dec 2026: the competitor reframe, the store reviews' complaint in the Problem's own words (was "Study apps are built
 *  for streaks."). */
export const SOLUTION_PROBLEM_OPEN = "Study apps drill a question bank.";
export const SOLUTION_SMALL_PRINT = "Research on learning, not a test of Orbit.";

/** Step 03, 11 Dec 2026: the competitors do explain the right answer (the official app's study cards show an
 *  "Explanation"; Knowunity's quizzes have "Why?"), so the problem is that they show it and move on (was "Apps say wrong
 *  and move on."). */
export const SOLUTION_STEPS: readonly { id: Step; n: string; problem: string; caption: string }[] = [
  { id: "guess", n: "01", problem: "They learn answers by heart.", caption: "A guess before the class." },
  { id: "ask", n: "02", problem: "Test day brings new questions.", caption: "A question one step later." },
  { id: "explain", n: "03", problem: "Apps show answers and move on.", caption: "Wrong? Orbit explains why." },
  { id: "teach", n: "04", problem: "No app asks them to explain.", caption: "Teach Orbit. They put him right." },
];

/** The problem a part answers: "Problem:", then the problem in plain words. */
function Problem({ text }: { text: string }) {
  return <p className="sol-prob"><span className="k">Problem:</span> {text}</p>;
}

type Research = { line: string; source: string; href: string };
/** The research chips (spec §3.2, the board's wording): learning research, not a test of Orbit. `href`: the paper (DOI). */
export const ORBIT_RESEARCH: Record<Step, Research> = {
  guess: {
    line: "Guessing first helps them remember: about 3× more than only reading the question.",
    source: "St. Hilaire, Chan & Ahn 2024 · meta-analysis, 97 effects",
    href: "https://doi.org/10.3758/s13423-023-02353-8",
  },
  ask: {
    // 11 Dec 2026: the paper on the step's own problem, new questions on test day (was Rowland 2014, "Quizzing with
    // feedback beats re-reading"). Pan & Rickard: testing transfers to new questions (d = 0.40). Kept short for the
    // section's 95-word cap.
    line: "Practice helps on new questions too.",
    source: "Pan & Rickard 2018 · meta-analysis, 192 effects",
    href: "https://doi.org/10.1037/bul0000151",
  },
  explain: {
    line: "Explained feedback works; right or wrong alone barely does.",
    source: "Van der Kleij, Feskens & Eggen 2015 · meta-analysis",
    href: "https://doi.org/10.3102/0034654314564881",
  },
  teach: {
    line: "Inspired by explain-back research.",
    source: "Bisra et al. 2018 · meta-analysis",
    href: "https://doi.org/10.1007/s10648-018-9434-x",
  },
};

/** A research chip: the line, and its source as a link to the paper. */
function Chip({ r }: { r: Research }) {
  return (
    <div className="chipr">
      <p className="label"><svg className="ic" aria-hidden="true" focusable="false"><use href="#i-book" /></svg>Research</p>
      <p className="chip-line">{r.line}</p>
      <p className="src">
        <a href={r.href} target="_blank" rel="noopener noreferrer">{r.source}<span className="vh">: the paper, opens in a new tab</span></a>
      </p>
    </div>
  );
}

const shown = (el: HTMLElement) => el.offsetParent !== null || getComputedStyle(el).position === "fixed";
type FrameVideo = HTMLVideoElement & { requestVideoFrameCallback?(cb: () => void): number; cancelVideoFrameCallback?(h: number): void };
type Axis = { x: number; v: number };

export function OrbitSolution({ kind, title }: { kind: "signature"; title: string }) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null), pinRef = useRef<HTMLDivElement>(null), stageRef = useRef<PhoneStageHandle>(null);
  const fillRef = useRef<HTMLCanvasElement>(null);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const root = rootRef.current!, pin = pinRef.current!;
    // the steps' loops on the glass, in step order; `cur` plays (chapter 0, before the first step, shows the first)
    const vids = [...pin.querySelectorAll<FrameVideo>("video.sol-loop")];
    let cur = 0;
    const show = () => vids.forEach((v, k) => { v.dataset.on = k === cur ? "yes" : "no"; });
    show();
    const steps = [...root.querySelectorAll<HTMLElement>(".sol-step")];
    const reduceQ = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const fill = fillRef.current ? createGlassFill(fillRef.current) : null;
    let near = false, inView = false, raf = 0, last = -1, on = -1, vfc = 0, vfcOf: FrameVideo | null = null;
    let s: { yaw: Axis; pitch: Axis; scale: Axis } | null = null;
    const reduced = () => reduceQ?.matches ?? false;

    // the glass around the app follows the playing loop's frames
    const paint = () => { const v = vids[cur]; if (fill && v) fill.paint(v); };
    const watchFill = (go: boolean) => {
      if (vfc && vfcOf) vfcOf.cancelVideoFrameCallback?.(vfc);
      vfc = 0; vfcOf = null;
      const video = vids[cur];
      if (!go || !fill || !video?.requestVideoFrameCallback) return;
      const each = () => { paint(); vfc = video.requestVideoFrameCallback!(each); };
      vfcOf = video; vfc = video.requestVideoFrameCallback(each);
    };
    const onLoaded = (e: Event) => { if (e.target === vids[cur]) paint(); };
    vids.forEach((v) => v.addEventListener("loadeddata", onLoaded));

    /** The step's loop plays while the phone is on screen and motion is allowed. */
    const play = () => {
      const video = vids[cur];
      if (!video) return;
      if (inView && !reduced()) { video.preload = "auto"; void video.play()?.catch(() => {}); watchFill(true); }
      else { video.pause(); watchFill(false); }
    };
    /** A new step at the reading line: its loop, from its start, cross-fades in; the last one stops. */
    const switchTo = (i: number) => {
      if (i === cur || !vids[i]) return;
      vids[cur]?.pause();
      cur = i;
      try { vids[cur].currentTime = 0; } catch { /* not loaded yet: it starts at 0 anyway */ }
      show(); paint(); play();
    };

    /** The pose the page asks for now: from the scroll beside the steps, the phone layout's lean above them. */
    const target = () => {
      const box = pin.getBoundingClientRect();
      const size = { width: box.width, height: box.height };
      // beside the steps the phone is sticky (the 1100 px container query in orbit.css); above them it isn't
      if (getComputedStyle(pin).position !== "sticky") return { pose: stackPose(size), c: 0 };
      const line = innerHeight * 0.55;
      const tops = steps.map((el) => el.getBoundingClientRect().top);
      const p = pinProgress(tops[0], tops[tops.length - 1] - tops[0], line);
      return { pose: scrollPose(p, size), c: chapterAt(tops, line) };
    };

    const frame = (now: number) => {
      raf = 0;
      if (!near || !shown(pin)) { last = -1; return; }
      const { pose, c } = target();
      if (c !== on) { on = c; setChapter(c); switchTo(Math.max(c, 1) - 1); }
      if (reduced()) { s = null; last = -1; stageRef.current?.setPose(pose); return; }   // still: the pose, no spring, no float
      const dt = last < 0 ? 0 : (now - last) / 1000;
      last = now;
      if (!s) s = { yaw: { x: pose.yaw, v: 0 }, pitch: { x: pose.pitch, v: 0 }, scale: { x: pose.scale, v: 0 } };
      for (const k of ["yaw", "pitch", "scale"] as const) [s[k].x, s[k].v] = springStep(s[k].x, s[k].v, pose[k], dt);
      const d = drift(now / 1000);
      stageRef.current?.setPose({ yaw: s.yaw.x + d.yaw, pitch: s.pitch.x, roll: d.roll, x: 0, y: d.y, scale: s.scale.x });
      raf = requestAnimationFrame(frame);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const nearIO = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (near) { addEventListener("scroll", schedule, { passive: true }); schedule(); }
      else { removeEventListener("scroll", schedule); cancelAnimationFrame(raf); raf = 0; last = -1; }
    }, { rootMargin: "100% 0px" });
    const seenIO = new IntersectionObserver(([e]) => { inView = e.isIntersecting && shown(pin); play(); });
    nearIO.observe(root); seenIO.observe(pin);
    addEventListener("resize", schedule);
    // reduced motion switched on (or off) while here: the float and the reel stop (or start) at once
    const onMotion = () => { play(); schedule(); };
    reduceQ?.addEventListener?.("change", onMotion);
    schedule();

    return () => {
      cancelAnimationFrame(raf);
      nearIO.disconnect(); seenIO.disconnect();
      removeEventListener("scroll", schedule); removeEventListener("resize", schedule);
      reduceQ?.removeEventListener?.("change", onMotion);
      watchFill(false);
      vids.forEach((v) => { v.removeEventListener("loadeddata", onLoaded); v.pause(); });
    };
  }, []);

  return (
    <section aria-labelledby={id} data-block={kind} className="f solution">
      <div ref={rootRef} className="sol">
        <div className="sol-steps">
          <div className="sol-open">
            <h2 id={id} className="title">{title}</h2>
            <Problem text={SOLUTION_PROBLEM_OPEN} />
            <p className="display">{SOLUTION_OPEN}</p>
            <p className="sol-goal"><span className="k">Goal:</span> {SOLUTION_GOAL.line}</p>
            <p className="sol-today">{SOLUTION_GOAL.today}</p>
            <p className="src">{SOLUTION_SMALL_PRINT}</p>
          </div>
          {SOLUTION_STEPS.map((s, i) => (
            <article key={s.id} className="sol-step" data-step={s.id} data-on={chapter === i + 1 ? "yes" : undefined}>
              <p className="sol-n">{s.n}</p>
              <Problem text={s.problem} />
              <h3 className="cap6">{s.caption}</h3>
              <div className="sol-mob"><AppScreen m={ORBIT_LOOPS[s.id]} /></div>
              <Chip r={ORBIT_RESEARCH[s.id]} />
            </article>
          ))}
        </div>
        <div ref={pinRef} className="sol-pin">
          <PhoneStage ref={stageRef} className="sol-stage" pose={scrollPose(0, { width: 600, height: 760 })} still={ORBIT_SOLUTION_STILL}
            fill={<canvas ref={fillRef} className="sol-fill" aria-hidden="true" />}
            screen={
              <div className="sol-loops">
                {SOLUTION_STEPS.map((s) => {
                  const m = ORBIT_LOOPS[s.id];
                  return (
                    <video key={s.id} className="sol-loop" data-step={s.id} muted playsInline loop preload="none" poster={m.poster} aria-label={m.alt}>
                      <source src={m.src.replace(/\.mp4$/, ".webm")} type={av1Type(AV1_LEVEL.loops)} />
                      <source src={m.src} type="video/mp4" />
                    </video>
                  );
                })}
              </div>
            } />
        </div>
      </div>
    </section>
  );
}
