"use client";
import { useEffect, useId, useRef, useState } from "react";
import { AV1_LEVEL, av1Type } from "@/content/case-studies/orbit-media";
import { JOURNEY_SCREEN, ORBIT_JOURNEY } from "@/content/case-studies/orbit-journey";
import { AppScreen } from "./app-screen";
import { PhoneMock } from "./phone-mock";

/** Solution, told as one learner's way through the app (Liam, 22 Dec 2026). From 1100 px one large phone stays in the
 *  middle of the screen while the steps go by: the decision and the problem on its left, why on its right. The step at the
 *  middle of the screen plays on the phone, from its start. Below 1100 px every step has its own phone, under its decision.
 *  Reduced motion: each step's own picture, and nothing plays. */
export const JOURNEY_LINE = "One learner's way through the app, and why each step works the way it does.";

/** Reduced motion's picture over the film (CSS shows it only then, so it never loads otherwise). */
// eslint-disable-next-line @next/next/no-img-element -- a static webp at its own size, lazy
const Still = ({ src }: { src: string }) => <img className="jr-still" src={src} alt="" width={JOURNEY_SCREEN.width} height={JOURNEY_SCREEN.height} loading="lazy" decoding="async" />;

const webm = (src: string) => src.replace(/\.mp4$/, ".webm");

export function OrbitJourney({ kind, title }: { kind: "signature"; title: string }) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null), pinRef = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(0);
  const [near, setNear] = useState(false);

  // which step is at the middle of the screen
  useEffect(() => {
    const root = rootRef.current!;
    if (typeof IntersectionObserver === "undefined") return;
    const steps = [...root.querySelectorAll<HTMLElement>(".jr-step")];
    const middle = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setOn(steps.indexOf(e.target as HTMLElement)); }, { rootMargin: "-50% 0px -50% 0px" });
    steps.forEach((s) => middle.observe(s));
    const close = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); close.disconnect(); } }, { rootMargin: "120% 0px" });
    close.observe(root);
    return () => { middle.disconnect(); close.disconnect(); };
  }, []);

  // the pinned phone: the step's film plays while the phone is on screen; the others stop, back at their start
  useEffect(() => {
    const pin = pinRef.current!;
    if (!near || typeof IntersectionObserver === "undefined") return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const vids = [...pin.querySelectorAll("video")];
    let seen = false;
    const sync = () => vids.forEach((v, i) => {
      if (i === on && seen && !still?.matches) { v.preload = "auto"; void v.play()?.catch(() => {}); return; }
      v.pause();
      if (i !== on) { try { v.currentTime = 0; } catch { /* not loaded: it starts at 0 anyway */ } }
      if (i === on + 1 && seen && !still?.matches) v.preload = "auto";   // the next step is ready before it's needed
    });
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting && pin.offsetParent !== null; sync(); }, { threshold: 0.1 });
    io.observe(pin);
    still?.addEventListener?.("change", sync);
    return () => { io.disconnect(); still?.removeEventListener?.("change", sync); };
  }, [on, near]);

  return (
    <section aria-labelledby={id} data-block={kind} className="f journey">
      <div className="g12 jr-head">
        <h2 id={id} className="title">{title}</h2>
        <p className="display">{JOURNEY_LINE}</p>
      </div>
      <div ref={rootRef} className="jr">
        <div ref={pinRef} className="jr-pin" aria-hidden="true">
          <PhoneMock fit="full" screen={JOURNEY_SCREEN} className="jr-phone">
            {ORBIT_JOURNEY.map((s, i) => (
              <video key={s.id} data-on={i === on ? "yes" : "no"} muted playsInline loop tabIndex={-1} preload="none" poster={near ? s.media.poster : undefined}>
                {near && <source src={webm(s.media.src)} type={av1Type(AV1_LEVEL.journey)} />}
                {near && <source src={s.media.src} type="video/mp4" />}
              </video>
            ))}
            <Still src={ORBIT_JOURNEY[on].still} />
          </PhoneMock>
        </div>
        {ORBIT_JOURNEY.map((s, i) => (
          <article key={s.id} className="jr-step" data-step={s.id} data-on={i === on ? "yes" : undefined}>
            <div className="jr-what">
              <p className="jr-k label">{s.k}</p>
              <h3 className="jr-t">{s.decision}</h3>
              <p className="jr-p"><span className="k">The problem</span>{s.problem}</p>
            </div>
            <div className="jr-own"><AppScreen m={s.media} fit="full" level={AV1_LEVEL.journey} still={<Still src={s.still} />} /></div>
            <p className="jr-why"><span className="k">Why this way</span>{s.why}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
