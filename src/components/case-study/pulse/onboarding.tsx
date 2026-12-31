"use client";
import { useEffect, useId, useRef } from "react";
import { Icon } from "../icons";
import "./app.css";
import { pulseAppFontVariables } from "./fonts";
import { screensHTML } from "./onboarding-app";
import { mountPulseProto } from "./onboarding-proto";
import { mountPulseStatic, mountPulseStory } from "./onboarding-story";

/** The story's six of the app's twelve screens (onboarding-story.ts PLAYED), with their names and captions. */
const STORY = [
  [2, "What brings you here?", "Pick the goals that matter to you."],
  [3, "What do you love?", "Choose the activities; the plan follows."],
  [5, "Choose a workout", "The best matches for your activities."],
  [7, "Pick a time", "A slot that fits, with what’s still free."],
  [8, "Confirm booking", "Everything in one place before you book."],
  [9, "You’re booked!", "Booked, and one tap to your calendar."],
] as const;

/** The first screen in the server HTML, so the phone isn't empty before (or without) JavaScript; the story engine replaces it. */
const FIRST_SCREEN = { __html: `<div class="pa is-story" inert aria-hidden="true">${screensHTML("ssr")[STORY[0][0] - 1]}</div>` };

/** Board frame 04 · Solution: the onboarding story (six screens; scroll picks one, a scripted user taps through it) and
    "Tap through it yourself", the coded prototype in its overlay (pulse-mockups.html:401-443, 564-579). */
export function PulseOnboarding({ kind, title }: { kind: "signature"; title: string }) {
  const id = useId();
  const storyRef = useRef<HTMLDivElement>(null);
  const protoRef = useRef<HTMLDivElement>(null);
  // The screens are drawn in the frame's 393 units: fit them to the phone at once, before fonts and the engine arrive,
  // so the first screen never shows at the wrong scale while the page loads.
  useEffect(() => {
    const phone = storyRef.current?.querySelector<HTMLElement>(".phone-screen");
    if (!phone) return;
    const fit = () => { const w = phone.clientWidth; if (w) phone.style.setProperty("--pa-s", String(w / 393)); };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(phone);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    let stop: (() => void) | null = null;
    let alive = true;
    void document.fonts.ready.then(() => {
      const story = storyRef.current, dialog = protoRef.current;
      if (!alive || !story || !dialog) return;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const stopStory = (reduce ? mountPulseStatic : mountPulseStory)(story, "desktop");
      const stopProto = mountPulseProto(dialog, story.closest("article") ?? document);
      stop = () => { stopProto(); stopStory(); };
    });
    return () => { alive = false; stop?.(); };
  }, []);
  return (
    <section aria-labelledby={id} data-block={kind} className={`f solution ${pulseAppFontVariables}`}>
        <div className="g12 open">
          <h2 id={id} className="title">{title}</h2>
          <h3 className="big"><b>Set a goal,</b> and leave with your first workout booked.</h3>
          <p className="q">Onboarding asks what you want and what you enjoy, then takes you straight to a class that fits.</p>
        </div>
        <div className="ob" data-story="desktop" ref={storyRef}>
          <div className="ob-track">
            <div className="ob-pin">
              <div className="ob-side">
                <div className="ob-count" data-count="">1 / {STORY.length}</div>
                <ol className="ob-caps">{STORY.map(([n, , cap], i) => <li key={n} className={i ? "ob-cap" : "ob-cap is-on"}>{cap}</li>)}</ol>
                <div className="ob-stages" aria-hidden="true">
                  <div className="ob-stage is-on"><i></i><span>Your goal</span></div>
                  <div className="ob-stage"><i></i><span>First booking</span></div>
                </div>
                <button type="button" className="ob-try" data-proto-open="">Tap through it yourself<Icon name="arrow-right" /></button>
              </div>
              <div className="phone ob-phone"><div className="phone-screen">
                {STORY.map(([n, name, cap], i) => (
                  <figure key={n} className="ob-screen" data-screen={n}>
                    {i === 0
                      ? <div className="ob-app" role="img" aria-label={`Onboarding: ${name}`} dangerouslySetInnerHTML={FIRST_SCREEN} />
                      : <div className="ob-app" role="img" aria-label={`Onboarding: ${name}`} />}
                    <figcaption>{cap}</figcaption>
                  </figure>
                ))}
              </div></div>
            </div>
          </div>
        </div>
      <div className="proto" data-proto="" role="dialog" aria-modal="true" aria-label="Pulse onboarding prototype" hidden data-lenis-prevent="" ref={protoRef}>
      <div className="proto-backdrop"></div>
      <div className="proto-body">
        <div className="proto-side">
          <p className="proto-eyebrow">Pulse · onboarding prototype</p>
          <p className="proto-count" data-proto-count="">01 / 12</p>
          <ol className="proto-caps"><li className="proto-cap is-on">What Pulse is for, in three lines.</li><li className="proto-cap">Pick the goals that matter to you.</li><li className="proto-cap">Choose the activities; the plan follows.</li><li className="proto-cap">Your first booking, free to cancel.</li><li className="proto-cap">The best matches for your activities.</li><li className="proto-cap">Studios near you, with ratings.</li><li className="proto-cap">A slot that fits, with what&rsquo;s still free.</li><li className="proto-cap">Everything in one place before you book.</li><li className="proto-cap">Booked, and one tap to your calendar.</li><li className="proto-cap">What else Pulse does, in four lines.</li><li className="proto-cap">Notifications, asked for with a reason.</li><li className="proto-cap">In.</li></ol>
          <p className="proto-note">Tap the screen as you would in the app. Screens from the Figma file; only its real controls respond.</p>
          <div className="proto-actions"><button type="button" className="proto-btn" data-proto-restart="">Restart</button><button type="button" className="proto-btn" data-proto-close="">Close</button></div>
        </div>
        <div className="proto-phone"><div className="proto-screen">
          <div className="pa" data-pa=""></div>
        </div></div>
      </div>
    </div>
    </section>
  );
}
