"use client";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import "./flow-demo.css";

export interface FlowStep {
  label: string;
  line: string;
  /** How long the step stays, in seconds: a film's own length, or time to read a still. */
  hold: number;
  visual: ReactNode;
}

/** The product, step by step, on one large screen (31 Dec 2026): the step on screen is the one lit in the strip, and its bar
 *  fills while it plays. It moves on by itself only while it is being looked at; a click, or the arrow keys, picks a step and
 *  it stays there. Under reduced motion nothing moves by itself. */
export function FlowDemo({ label, steps, className }: { label: string; steps: readonly FlowStep[]; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [was, setWas] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState(false);
  const auto = playing && !picked;

  const go = (i: number) => { if (i !== at) { setWas(at); setAt(i); } };

  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(([e]) => setPlaying(e.isIntersecting), { threshold: 0.35 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!auto) return;
    const t = window.setTimeout(() => { setWas(at); setAt((at + 1) % steps.length); }, steps[at].hold * 1000);
    return () => window.clearTimeout(t);
  }, [auto, at, steps]);

  // each step's film starts from its beginning
  useEffect(() => {
    const v = root.current?.querySelector<HTMLVideoElement>('[data-state="on"] video');
    if (v && v.readyState > 0) v.currentTime = 0;
  }, [at]);

  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (at + step + steps.length) % steps.length;
    setPicked(true);
    go(next);
    root.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div ref={root} className={className ? `flow ${className}` : "flow"} data-auto={auto || undefined}>
      <div role="tablist" aria-label={label} className="flow-steps" onKeyDown={keys}>
        {steps.map((s, i) => (
          <button
            key={s.label} type="button" role="tab" id={`flow-${i}`} aria-selected={i === at} aria-controls={`flow-p-${i}`} tabIndex={i === at ? 0 : -1}
            onClick={() => { setPicked(true); go(i); }} style={{ "--hold": `${s.hold}s` } as CSSProperties}
          >
            <span className="flow-bar" aria-hidden="true"><i /></span>
            <b>{s.label}</b>
            <span className="flow-line">{s.line}</span>
          </button>
        ))}
      </div>
      <div className="flow-stage" data-product>
        {steps.map((s, i) => (
          <div key={s.label} role="tabpanel" id={`flow-p-${i}`} aria-labelledby={`flow-${i}`} className="flow-panel" data-state={i === at ? "on" : i === was ? "was" : "off"} inert={i !== at}>
            {s.visual}
          </div>
        ))}
      </div>
    </div>
  );
}
