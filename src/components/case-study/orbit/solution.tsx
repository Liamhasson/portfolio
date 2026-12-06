"use client";
import { useEffect, useId, useRef, useState } from "react";
import { AV1_LEVEL, ORBIT_REEL, ORBIT_SOLUTION_STILL, av1Type } from "@/content/case-studies/orbit-media";
import { createGlassFill } from "./glass-fill";
import { PhoneStage, type PhoneStageHandle } from "./phone-stage";
import { chapterAt, drift, pinProgress, scrollPose, springStep, stackPose, type Step } from "./solution-pin";

/* Board 04 · Solution, round 3 (spec 2026-12-06 §4). One phone, one reel: the class's strongest moments on the phone's
   glass, on their own clock, never tied to the steps. From 1100 px the four steps scroll on the left and the phone stays
   on the right; as the page goes through the steps it comes a little closer and swings round toward us (scrollPose),
   chasing that pose with a soft spring (springStep), and it floats on top (drift), so it is never fully still. The step
   under the reading line brightens its caption (text only). Below 1100 px the phone sits above the steps and floats.
   Reduced motion or no WebGL2: the same phone, still, on the reel's poster (PhoneStage's still). Captions, chips and the
   small print are the board's wording (ruling R6); each chip's source links to the paper. */

export const SOLUTION_OPEN = "Built for one date in their calendar.";
export const SOLUTION_SMALL_PRINT = "Research on learning, not a test of Orbit.";

export const SOLUTION_STEPS: readonly { id: Step; n: string; caption: string }[] = [
  { id: "guess", n: "01", caption: "A guess before the class." },
  { id: "ask", n: "02", caption: "A question one step later." },
  { id: "explain", n: "03", caption: "Grades the question, not them." },
  { id: "teach", n: "04", caption: "Teach Orbit. They put him right." },
];

type Research = { line: string; source: string; href: string };
/** The research chips (spec §3.2, the board's wording): learning research, not a test of Orbit. `href`: the paper (DOI). */
export const ORBIT_RESEARCH: Record<Step, Research> = {
  guess: {
    line: "Guessing first helps them remember: about 3× more than only reading the question.",
    source: "St. Hilaire, Chan & Ahn 2024 · meta-analysis, 97 effects",
    href: "https://doi.org/10.3758/s13423-023-02353-8",
  },
  ask: {
    line: "Quizzing with feedback beats re-reading.",
    source: "Rowland 2014 · meta-analysis",
    href: "https://doi.org/10.1037/a0037559",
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
  const fillRef = useRef<HTMLCanvasElement>(null), videoRef = useRef<HTMLVideoElement>(null);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const root = rootRef.current!, pin = pinRef.current!, video = videoRef.current as FrameVideo | null;
    const steps = [...root.querySelectorAll<HTMLElement>(".sol-step")];
    const reduceQ = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const fill = fillRef.current ? createGlassFill(fillRef.current) : null;
    let near = false, inView = false, raf = 0, last = -1, on = -1, vfc = 0;
    let s: { yaw: Axis; pitch: Axis; scale: Axis } | null = null;
    const reduced = () => reduceQ?.matches ?? false;

    // the glass around the app follows the reel's frames
    const paint = () => { if (fill && video) fill.paint(video); };
    const watchFill = (go: boolean) => {
      if (vfc && video) video.cancelVideoFrameCallback?.(vfc);
      vfc = 0;
      if (!go || !fill || !video?.requestVideoFrameCallback) return;
      const each = () => { paint(); vfc = video.requestVideoFrameCallback!(each); };
      vfc = video.requestVideoFrameCallback(each);
    };
    video?.addEventListener("loadeddata", paint);

    /** The reel plays while the phone is on screen and motion is allowed; it is never sought or restarted. */
    const play = () => {
      if (!video) return;
      if (inView && !reduced()) { video.preload = "auto"; void video.play()?.catch(() => {}); watchFill(true); }
      else { video.pause(); watchFill(false); }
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
      if (c !== on) { on = c; setChapter(c); }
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
      video?.removeEventListener("loadeddata", paint);
      video?.pause();
    };
  }, []);

  return (
    <section aria-labelledby={id} data-block={kind} className="f solution">
      <div ref={rootRef} className="sol">
        <div className="sol-steps">
          <div className="sol-open">
            <h2 id={id} className="title">{title}</h2>
            <p className="display">{SOLUTION_OPEN}</p>
            <p className="src">{SOLUTION_SMALL_PRINT}</p>
          </div>
          {SOLUTION_STEPS.map((s, i) => (
            <article key={s.id} className="sol-step" data-step={s.id} data-on={chapter === i + 1 ? "yes" : undefined}>
              <p className="sol-n">{s.n}</p>
              <h3 className="cap6">{s.caption}</h3>
              <Chip r={ORBIT_RESEARCH[s.id]} />
            </article>
          ))}
        </div>
        <div ref={pinRef} className="sol-pin">
          <PhoneStage ref={stageRef} className="sol-stage" pose={scrollPose(0, { width: 600, height: 760 })} still={ORBIT_SOLUTION_STILL}
            fill={<canvas ref={fillRef} className="sol-fill" aria-hidden="true" />}
            screen={
              <video ref={videoRef} className="sol-reel" muted playsInline loop preload="none" poster={ORBIT_REEL.poster} aria-label={ORBIT_REEL.alt}>
                <source src={ORBIT_REEL.src.replace(/\.mp4$/, ".webm")} type={av1Type(AV1_LEVEL.loops)} />
                <source src={ORBIT_REEL.src} type="video/mp4" />
              </video>
            } />
        </div>
      </div>
    </section>
  );
}
