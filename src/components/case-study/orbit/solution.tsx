"use client";
import { useEffect, useId, useRef, useState } from "react";
import { AV1_LEVEL, ORBIT_LOOPS, ORBIT_SOLUTION_STILLS, av1Type, type LoopId } from "@/content/case-studies/orbit-media";
import { createGlassFill } from "./glass-fill";
import { PhoneStage, type PhoneStageHandle } from "./phone-stage";
import type { PhonePose } from "./phone3d";
import {
  SOLUTION_CHAPTERS, chapterAt, pinPose, pinProgress, stackPose, swapNudge, SWAP_SETTLE_S, type Step,
} from "./solution-pin";

/* Board 04 · Solution (docs/prototypes/orbit-mockups.html): one phone pinned while the class plays in order. The swell
   first (Today opening the class, beside the opening line), then the five steps, each a recorded loop of the real app on
   the phone's glass, with its caption and, where learning research backs the step, one research chip. Captions,
   chips and the small print are the board's wording (ruling R6). Each chip's source links to the paper.
   From 1100 px the steps scroll on the left and the phone stays pinned on the right, swapping its loop (a 300 ms
   cross-fade) as each step reaches the reading line; it is the hero's phone, taken over in the hero's rest pose and
   turning a little toward us as the class goes on (solution-pin.ts). Below 1100 px, and under reduced motion, there is
   no pin: each step has its own phone, which plays its loop while it is on screen (a still of it under reduced motion).
   Where the pinned phone can't be drawn (no WebGL2), the steps stack the same way, each phone on its still. */

export const SOLUTION_OPEN = "Built for one date in their calendar.";
export const SOLUTION_SMALL_PRINT = "Research on learning, not a test of Orbit.";

export const SOLUTION_STEPS: readonly { id: Step; n: string; caption: string }[] = [
  { id: "guess", n: "01", caption: "A guess before the class." },
  { id: "board", n: "02", caption: "The board draws itself." },
  { id: "ask", n: "03", caption: "A question one step later." },
  { id: "explain", n: "04", caption: "Grades the question, not them." },
  { id: "teach", n: "05", caption: "Teach Orbit. They put him right." },
];

type Research = { line: string; source: string; href: string };
/** The research chips (spec §3.2, the board's wording): learning research, not a test of Orbit. `href`: the paper (DOI). */
export const ORBIT_RESEARCH: Record<"guess" | "ask" | "explain" | "teach", Research> = {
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
const researchOf = (id: Step): Research | null => (id in ORBIT_RESEARCH ? ORBIT_RESEARCH[id as keyof typeof ORBIT_RESEARCH] : null);

/** A loop on the glass: muted, looping, inline, its poster until it can play; loaded only when it is asked to play. */
function Loop({ id, on, ref }: { id: LoopId; on?: boolean; ref?: (v: HTMLVideoElement | null) => void }) {
  const m = ORBIT_LOOPS[id];
  return (
    <video ref={ref} className="sol-loop" data-loop={id} data-on={on ? "yes" : undefined}
      muted playsInline loop preload="none" poster={m.poster} aria-label={m.alt}>
      <source src={m.src.replace(/\.mp4$/, ".webm")} type={av1Type(AV1_LEVEL.loops)} />
      <source src={m.src} type="video/mp4" />
    </video>
  );
}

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

/** A step's own phone (no pin: below 1100 px, and under reduced motion): plays its loop while half of it is on screen. */
function StackPhone({ id }: { id: Step }) {
  const boxRef = useRef<HTMLDivElement>(null), videoRef = useRef<HTMLVideoElement | null>(null);
  const [pose, setPose] = useState<PhonePose>(() => stackPose({ width: 390, height: 560 }));
  useEffect(() => {
    const box = boxRef.current!, video = videoRef.current;
    const ro = new ResizeObserver(() => { if (box.clientWidth) setPose(stackPose({ width: box.clientWidth, height: box.clientHeight })); });
    ro.observe(box);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const io = new IntersectionObserver(([e]) => {
      if (!video) return;
      if (!reduce && e.intersectionRatio >= 0.5 && shown(box)) void video.play()?.catch(() => {});
      else video.pause();
    }, { threshold: [0, 0.5] });
    io.observe(box);
    return () => { ro.disconnect(); io.disconnect(); video?.pause(); };
  }, []);
  return (
    <div ref={boxRef} className="sol-phone">
      <PhoneStage className="sol-stage" pose={pose} still={ORBIT_SOLUTION_STILLS[id]}
        screen={<Loop id={id} ref={(v) => { videoRef.current = v; }} />} />
    </div>
  );
}

type FrameVideo = HTMLVideoElement & { requestVideoFrameCallback?(cb: () => void): number; cancelVideoFrameCallback?(h: number): void };

export function OrbitSolution({ kind, title }: { kind: "signature"; title: string }) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null), pinRef = useRef<HTMLDivElement>(null), stageRef = useRef<PhoneStageHandle>(null);
  const fillRef = useRef<HTMLCanvasElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const [chapter, setChapter] = useState(0);
  // the pinned phone can't draw (no WebGL2, or the GPU let it go): the steps stack, each phone on its still
  const [stacked, setStacked] = useState(false);

  useEffect(() => {
    const root = rootRef.current!, pin = pinRef.current!;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;   // no pin: the stacked stills
    const steps = [...root.querySelectorAll<HTMLElement>(".sol-step")];
    const fill = fillRef.current ? createGlassFill(fillRef.current) : null;
    const vids = [...videos.current];   // as mounted: React clears the refs before this effect's cleanup runs
    let on = -1, near = false, inView = false, raf = 0, swapAt = -Infinity, offTimer = 0;
    let vfc = 0, vfcVideo: FrameVideo | null = null;

    const watchFill = (v: FrameVideo | null) => {
      if (vfcVideo && vfc) vfcVideo.cancelVideoFrameCallback?.(vfc);
      vfc = 0; vfcVideo = v;
      if (!fill || !v) return;
      fill.paint(v);
      if (v.requestVideoFrameCallback) {
        const each = () => { fill.paint(v); if (vfcVideo === v) vfc = v.requestVideoFrameCallback!(each); };
        vfc = v.requestVideoFrameCallback(each);
      }
    };
    const onFrameEvent = (e: Event) => { if (fill && e.target === vfcVideo) fill.paint(e.target as HTMLVideoElement); };
    vids.forEach((v) => { v?.addEventListener("loadeddata", onFrameEvent); v?.addEventListener("seeked", onFrameEvent); });

    /** The loop on show plays from its start while the pin is on screen; the one it replaces stops once faded out. */
    const play = () => {
      const v = vids[on];
      if (!v) return;
      if (inView) { v.preload = "auto"; void v.play()?.catch(() => {}); } else v.pause();
      const next = vids[on + 1];
      if (next && inView) next.preload = "auto";   // the next step's loop is ready when its turn comes
    };
    const show = (c: number) => {
      if (c === on) return;
      const was = on;
      on = c;
      setChapter(c);
      if (was >= 0) swapAt = performance.now();
      const v = vids[c];
      if (v) { try { v.currentTime = 0; } catch { /* not loaded yet */ } }
      window.clearTimeout(offTimer);
      offTimer = window.setTimeout(() => vids.forEach((x, i) => { if (i !== on) x?.pause(); }), 320);
      watchFill(v as FrameVideo | null);
      play();
    };

    const frame = () => {
      raf = 0;
      if (!near || !shown(pin)) return;
      const line = innerHeight * 0.55;
      const tops = steps.map((s) => s.getBoundingClientRect().top);
      show(chapterAt(tops, line));
      const span = tops[tops.length - 1] - tops[0];
      const p = pinProgress(tops[0], span, line);
      const t = (performance.now() - swapAt) / 1000;
      const box = pin.getBoundingClientRect();
      stageRef.current?.setPose(pinPose(p, { width: box.width, height: box.height }, swapNudge(t)));
      if (t < SWAP_SETTLE_S) schedule();   // the nudge runs on its own clock until it settles
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const nearIO = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (near) { addEventListener("scroll", schedule, { passive: true }); schedule(); }
      else removeEventListener("scroll", schedule);
    }, { rootMargin: "100% 0px" });
    const seenIO = new IntersectionObserver(([e]) => { inView = e.isIntersecting && shown(pin); play(); });
    nearIO.observe(root); seenIO.observe(pin);
    addEventListener("resize", schedule);
    show(0);
    schedule();

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(offTimer);
      nearIO.disconnect(); seenIO.disconnect();
      removeEventListener("scroll", schedule); removeEventListener("resize", schedule);
      watchFill(null);
      vids.forEach((v) => { v?.removeEventListener("loadeddata", onFrameEvent); v?.removeEventListener("seeked", onFrameEvent); v?.pause(); });
    };
  }, []);

  return (
    <section aria-labelledby={id} data-block={kind} className="f solution">
      <div ref={rootRef} className={stacked ? "sol is-stacked" : "sol"}>
        <div className="sol-steps">
          <div className="sol-open">
            <h2 id={id} className="title">{title}</h2>
            <p className="display">{SOLUTION_OPEN}</p>
            <p className="src">{SOLUTION_SMALL_PRINT}</p>
          </div>
          {SOLUTION_STEPS.map((s, i) => {
            const r = researchOf(s.id);
            return (
              <article key={s.id} className="sol-step" data-step={s.id} data-on={chapter === i + 1 ? "yes" : undefined}>
                <p className="sol-n">{s.n}</p>
                <h3 className="cap6">{s.caption}</h3>
                <StackPhone id={s.id} />
                {r && <Chip r={r} />}
              </article>
            );
          })}
        </div>
        <div ref={pinRef} className="sol-pin">
          <PhoneStage ref={stageRef} className="sol-stage" pose={pinPose(0, { width: 600, height: 760 })} onStill={() => setStacked(true)}
            fill={<canvas ref={fillRef} className="sol-fill" aria-hidden="true" />}
            screen={
              <div className="sol-loops">
                {SOLUTION_CHAPTERS.map((c, i) => (
                  <Loop key={c} id={c} on={chapter === i} ref={(v) => { videos.current[i] = v; }} />
                ))}
              </div>
            } />
        </div>
      </div>
    </section>
  );
}
