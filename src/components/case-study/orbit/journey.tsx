"use client";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { AV1_LEVEL, av1Type } from "@/content/case-studies/orbit-media";
import { JOURNEY_SCREEN, ORBIT_JOURNEY, RESEARCH_NOTE } from "@/content/case-studies/orbit-journey";
import { AppScreen } from "./app-screen";
import { HearOrbit } from "./hear-orbit";
import { PhoneMock } from "./phone-mock";
import { arriveAt, isAway, isFacing, pose, stepAt } from "./phone-turn";
import { isResting, place, push, pushAt } from "./screen-push";
import { springStep } from "./spring";
import { FADE, onRim, rim, wheelAt } from "./words-wheel";
import { SourceLink } from "./problem";

/** Solution (Liam, 22 Dec 2026): four problems other study apps have, and what Orbit does about each. From 1100 px one
 *  large phone stays in the middle of the screen: the problem and the solution on its left, why and the research it rests on
 *  on its right. It arrives with its back to us and turns round once (27 Dec 2026, phone-turn.ts). From then on the words
 *  roll with the page, on a wheel that faces us (words-wheel.ts), and the phone's screen changes as an iPhone app's does
 *  (screen-push.ts): the next one slides in from the right while the clock and the bars stay. The line at the edge fills through
 *  the four of them. Without WebGL2 the phone simply faces us.
 *  Below 1100 px each has its own phone, under its title, that turns to face us as it arrives. Reduced motion: each one's own
 *  picture, nothing plays, slides or turns. */
export const JOURNEY_LINE = "Learners do the thinking. Orbit draws and asks.";

/** Reduced motion's picture over the film (CSS shows it only then, so it never loads otherwise). */
// eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy
const Still = ({ src }: { src: string }) => <img className="jr-still" src={src} alt="" width={JOURNEY_SCREEN.width} height={JOURNEY_SCREEN.height} loading="lazy" decoding="async" />;

/** The film's own clock and bars covered, or the same ones apart (orbit-journey.ts Bars): shown only while the screen slides. */
// eslint-disable-next-line @next/next/no-img-element -- a few kB with transparency, over a film of the same size
const Bar = ({ cls, src }: { cls: string; src?: string }) => <img className={cls} src={src} alt="" width={JOURNEY_SCREEN.width} height={JOURNEY_SCREEN.height} decoding="async" />;

const webm = (src: string) => src.replace(/\.mp4$/, ".webm");

/** How much of the phone's own size the canvas has round it: room for the near edge to swing out. */
const ROOM = { width: 1.5, height: 1.16 } as const;
/** The gap between two blocks on the wheel, its radius in heights of the window, and how softly it follows the page. */
const GAP = 64, RADIUS = 0.78, ROLL_W = 13;
/** How softly the arriving phone follows the page. */
const YAW_W = 14;
const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export function OrbitJourney({ kind, title }: { kind: "signature"; title: string }) {
  const id = useId(), n = ORBIT_JOURNEY.length;
  const rootRef = useRef<HTMLDivElement>(null), midRef = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(0);              // the solution the page is at
  const [seated, setSeated] = useState(true);   // its screen is (all but) in place and the phone faces us: its film plays
  const [whole, setWhole] = useState(true);     // nothing is on its way: the other films go back to their start, unseen
  const [near, setNear] = useState(false);

  // where the page is, and the phone that follows it
  useEffect(() => {
    const root = rootRef.current!, mid = midRef.current!, face = mid.querySelector<HTMLElement>(".pm")!;
    let at = 0, shown = pushAt(0), yaw = 0, yawV = 0, arrives = false, stage: import("./turn-stage").TurnStage | null = null, ready = false, dead = false, asked = false, raf = 0, before = 0, p = 0, w = 0;
    // the words: two columns, one block of each solution in both
    const columns = [".jr-what", ".jr-side"].map((c) => [...root.querySelectorAll<HTMLElement>(c)]), steps = [...root.querySelectorAll<HTMLElement>(".jr-step")], fills = [...root.querySelectorAll<HTMLElement>(".jr-way i")];
    let rims: number[][] = [], roll = 0, rollV = 0;
    const measure = () => { const u = face.offsetHeight / 860; rims = columns.map((c) => rim(c.map((b) => b.offsetHeight), Math.max(44, GAP * u))); };
    // the phone's screen: the four films, a later one over an earlier, and on each the clock and the bars, which don't move with it
    const screens = [...mid.querySelectorAll<HTMLElement>(".jr-scr")], inks = screens.map((s) => s.querySelector<HTMLElement>(".jr-ink")!), dims = screens.map((s) => s.querySelector<HTMLElement>(".jr-dim")!);
    const screen = () => {
      const still = isResting(shown);
      mid.dataset.moving = still ? "no" : "yes";
      screens.forEach((e, i) => {
        const it = place(shown, i);
        e.style.visibility = it ? "inherit" : "hidden";
        if (!it) return;
        const x = `${(it.x * 100).toFixed(3)}%`, back = `${(-it.x * 100).toFixed(3)}%`;
        e.style.transform = `translate3d(${x},0,0)`; inks[i].style.transform = `translate3d(${back},0,0)`;
        dims[i].style.opacity = it.dim.toFixed(3);
      });
      setWhole(still);
      setSeated(Math.abs(place(shown, at)?.x ?? 1) < 0.06 && isFacing(yaw));
    };
    /** Draws the wheel and the line; true while the wheel is still on its way. */
    const words = (dt: number): boolean => {
      fills.forEach((f, i) => { f.style.transform = `scaleY(${Math.min(1, Math.max(0, p - i))})`; });
      const to = reduced() ? at : wheelAt(p, n);
      if (reduced() || !dt) { roll = to; rollV = 0; } else [roll, rollV] = springStep(roll, rollV, to, Math.min(dt, 0.05), ROLL_W);
      const moving = Math.abs(to - roll) > 0.0005 || Math.abs(rollV) > 0.002;
      if (!moving) roll = to;
      const radius = window.innerHeight * RADIUS;
      columns.forEach((c, x) => c.forEach((b, k) => {
        const { y, z, tilt, opacity, end } = onRim(k, roll, rims[x], radius);
        b.style.maskImage = end > 0.999 ? "" : `linear-gradient(to ${y > 0 ? "bottom" : "top"}, #000, rgb(0 0 0 / ${end.toFixed(3)}) ${Math.round(window.innerHeight * FADE)}px)`;
        b.style.opacity = opacity.toFixed(3);      // (never hidden: the keyboard and a screen reader reach all four)
        b.style.transform = Math.abs(y) < 0.05 ? "none" : reduced() ? `translateY(${y.toFixed(1)}px)` : `perspective(1400px) translate3d(0,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${tilt.toFixed(3)}deg)`;
      }));
      return moving;
    };
    const plain = () => { rims = []; columns.flat().forEach((b) => { b.style.opacity = ""; b.style.transform = ""; b.style.maskImage = ""; }); };
    const frame = (now: number) => {
      raf = 0;
      if (mid.offsetParent === null) {       // below 1100 px each has its own place on the page: which one is at the middle
        if (rims.length) plain();
        before = 0; at = Math.max(0, steps.findLastIndex((s) => s.getBoundingClientRect().top <= window.innerHeight / 2)); setOn(at);
        return;
      }
      const r = root.getBoundingClientRect(), tall = window.innerHeight, span = r.height - tall;
      p = span > 0 ? (-r.top / span) * n : 0;
      at = stepAt(p, at, n); setOn(at);
      if (!rims.length) measure();
      // a page that is far away has nobody watching: everything is simply where it should be
      const seen = r.top < tall * 1.5 && r.bottom > -tall * 0.5, dt = !seen ? 0 : before ? Math.min((now - before) / 1000, 0.05) : 1 / 60;
      if (ready && reduced()) { end(); mid.querySelector("canvas")?.remove(); }   // asked for less motion meanwhile
      let moving = words(dt);
      if (ready) {
        if (r.top >= tall) arrives = true;     // made ready out of sight: it can come in with its back to us. Else it faces us already
        const to = arrives ? arriveAt(r.top, tall) : 0;
        if (dt) [yaw, yawV] = springStep(yaw, yawV, to, dt, YAW_W); else { yaw = to; yawV = 0; }
        if (Math.abs(to - yaw) > 0.02 || Math.abs(yawV) > 0.05) moving = true; else yaw = to;
      }
      shown = dt && !reduced() ? push(shown, at, dt) : pushAt(at);
      if (!isResting(shown) || shown.over !== at) moving = true;
      screen();
      if (ready) { stage!.draw(pose(yaw)); face.style.visibility = isAway(yaw) ? "hidden" : ""; }
      if (seen && moving) { before = now; ask(); } else before = 0;
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const end = () => { ready = false; stage?.dispose(); stage = null; delete mid.dataset.round; face.style.visibility = ""; yaw = yawV = 0; if (!dead) ask(); };
    const size = () => {
      if (rims.length || !face.offsetWidth) { rims = []; ask(); }      // the words are measured again
      if (!face.offsetWidth) return;
      if (!stage) { void build(); return; }
      const c = mid.querySelector("canvas")!, width = face.offsetWidth, height = face.offsetHeight;
      if (width === w) return;
      w = width;
      c.style.width = `${width * ROOM.width}px`; c.style.height = `${height * ROOM.height}px`;
      stage.size(width, height, { width: width * ROOM.width, height: height * ROOM.height });
      if (ready) ask();
    };
    const build = async () => {
      if (asked || !close || reduced()) return;
      asked = true;
      try {
        const [{ hasWebGL2 }, { createTurnStage }] = await Promise.all([import("./phone3d"), import("./turn-stage")]);
        if (dead || !face.offsetWidth || !hasWebGL2()) return;
        const c = document.createElement("canvas");
        c.className = "jr-round";
        mid.prepend(c);
        stage = createTurnStage(c, face, face.offsetWidth / face.offsetHeight);
        stage.onLost(() => { end(); c.remove(); });
        size();
        await stage.prepare();
        if (dead || !stage) return;
        ready = true; mid.dataset.round = "yes";
        ask();
      } catch { end(); mid.querySelector("canvas")?.remove(); }     // the phone simply faces us
    };

    let close = false;
    const nearby = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      close = true; setNear(true); nearby!.disconnect(); size();
    }, { rootMargin: "120% 0px" });
    nearby?.observe(root);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(size);
    ro?.observe(face); columns.flat().forEach((b) => ro?.observe(b));      // (the font arriving changes their height)
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    ask();
    return () => {
      dead = true; cancelAnimationFrame(raf); nearby?.disconnect(); ro?.disconnect();
      window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask);
      end(); plain(); mid.querySelector("canvas")?.remove();
    };
  }, [n]);

  // the pinned phone: a film plays once its screen is in place. One on its way out stops where it is, and goes back to its start
  // when it can't be seen
  useEffect(() => {
    const mid = midRef.current!;
    if (!near || typeof IntersectionObserver === "undefined") return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const vids = [...mid.querySelectorAll("video")];
    let seen = false;
    const sync = () => vids.forEach((v, i) => {
      if (i === on && seen && !still?.matches) {      // (on its way in it waits, unless his voice has started it already)
        v.preload = "auto";
        if (seated) void v.play()?.catch(() => {});
        return;
      }
      v.pause();
      if (i !== on && whole) { try { v.currentTime = 0; } catch { /* not loaded: it starts at 0 anyway */ } }
      if (Math.abs(i - on) === 1 && seen && !still?.matches) v.preload = "auto";   // its neighbours are ready before they're needed
    });
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting && mid.offsetParent !== null; sync(); }, { threshold: 0.1 });
    io.observe(mid);
    still?.addEventListener?.("change", sync);
    return () => { io.disconnect(); still?.removeEventListener?.("change", sync); };
  }, [on, seated, whole, near]);

  // below 1100 px: each step's own phone turns to face us once, as it arrives
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || reduced()) return;
    const own = [...rootRef.current!.querySelectorAll<HTMLElement>(".jr-own")];
    own.forEach((o) => { o.dataset.turned = "no"; });
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { (e.target as HTMLElement).dataset.turned = "yes"; io.unobserve(e.target); } }, { threshold: 0.45 });
    own.forEach((o) => io.observe(o));
    return () => io.disconnect();
  }, []);

  /** The film of step `i` that is on the page now: the pinned phone's, or the step's own below 1100 px. */
  const film = (i: number) => {
    const mid = midRef.current;
    if (mid && mid.offsetParent !== null) return mid.querySelectorAll("video")[i] ?? null;
    return rootRef.current?.querySelectorAll(".jr-step")[i]?.querySelector("video") ?? null;
  };
  /** Brings the page to solution `i` where the solutions share one screen: its link has the keyboard's focus. */
  const goTo = useCallback((i: number, behavior: ScrollBehavior = "instant") => {
    const root = rootRef.current!, mid = midRef.current!;
    if (mid.offsetParent === null) return;
    const r = root.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + r.top + ((i + 0.5) / n) * (r.height - window.innerHeight), behavior });
  }, [n]);

  return (
    <section aria-labelledby={id} data-block={kind} className="f journey">
      <div className="g12 jr-head">
        <h2 id={id} className="title">{title}</h2>
        <p className="display">{JOURNEY_LINE}</p>
      </div>
      <div ref={rootRef} className="jr" style={{ "--n": n } as CSSProperties}>
        <div className="jr-pin">
          <div ref={midRef} className="jr-mid" aria-hidden="true">
            <PhoneMock fit="full" screen={JOURNEY_SCREEN} className="jr-phone">
              {ORBIT_JOURNEY.map((s, i) => (
                <div key={s.id} className="jr-scr">
                  <video data-on={i === on ? "yes" : "no"} muted playsInline loop tabIndex={-1} preload="none" poster={near ? s.media.poster : undefined}>
                    {near && <source src={webm(s.media.src)} type={av1Type(AV1_LEVEL.journey)} />}
                    {near && <source src={s.media.src} type="video/mp4" />}
                  </video>
                  <Bar cls="jr-patch" src={near ? s.bars.patch : undefined} />
                  <span className="jr-dim" />
                  <Bar cls="jr-ink" src={near ? s.bars.ink : undefined} />
                </div>
              ))}
              <Still src={ORBIT_JOURNEY[on].still} />
            </PhoneMock>
          </div>
          <ol className="jr-way" aria-label="The four solutions">
            {ORBIT_JOURNEY.map((s, i) => (
              <li key={s.id}><button type="button" aria-label={s.decision} aria-current={i === on ? "step" : undefined} onClick={() => goTo(i, reduced() ? "instant" : "smooth")}><i /></button></li>
            ))}
          </ol>
          {ORBIT_JOURNEY.map((s, i) => (
            <article key={s.id} className="jr-step" data-step={s.id} data-at={i === on ? "on" : i < on ? "past" : "next"} onFocus={i === on ? undefined : () => goTo(i)}>
              <div className="jr-what">
                <p className="jr-k label">{s.k}</p>
                <h3 className="jr-t">{s.decision}</h3>
                <p className="jr-p"><span className="k">The problem</span>{s.problem}</p>
              </div>
              <div className="jr-own"><AppScreen m={s.media} fit="full" level={AV1_LEVEL.journey} still={<Still src={s.still} />} /></div>
              <div className="jr-side">
                {s.voice && <HearOrbit voice={s.voice} on={i === on} onStart={() => { if (i !== on) goTo(i); }} film={() => film(i)} />}
                <p className="jr-why"><span className="k">Why this way</span>{s.why}</p>
                <p className="jr-r">{s.research.line}</p>
                <p className="src"><SourceLink href={s.research.href} note=": the paper, opens in a new tab">{s.research.source}</SourceLink></p>
              </div>
            </article>
          ))}
        </div>
      </div>
      <p className="jr-note">{RESEARCH_NOTE}</p>
    </section>
  );
}
