"use client";
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import type { Media } from "@/lib/case-studies/types";
import {
  DIST, GLASS_LAYER, createPhone, glassOpacity, hasWebGL2, screenMatrix, sheenOffset,
  type PhoneHandle, type PhonePose,
} from "./phone3d";
import { StatusBar as StatusBarSvg } from "./phone-status";
import "./phone-stage.css";

/** For per-frame motion (the hero, the pinned Solution): moves the phone without a React render. `pose()`: the pose it holds
    now, for whoever takes the phone over (the hero hands it to the Solution pin). */
export type PhoneStageHandle = { setPose(p: PhonePose): void; pose(): PhonePose };

type Mode = "pending" | "3d" | "still";

/** The phone's own status bar, at the glass layer's px (phone-status.tsx). */
function StatusBar() {
  return <StatusBarSvg band={GLASS_LAYER.statusBand / GLASS_LAYER.scale} width={GLASS_LAYER.width} height={GLASS_LAYER.statusBand} />;
}

/** A WebGL canvas's context, given back at once (WEBGL_lose_context), not when the canvas is collected. */
function loseContext(canvas: HTMLCanvasElement) {
  try {
    const gl = canvas.getContext("webgl2") as WebGL2RenderingContext | null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch { /* nothing to give back */ }
}

/** Build the phone within a viewport of the screen; let it go only past two (a margin between, so a scroll that hovers
    at the edge never builds it over and over). */
const NEAR = "100% 0px", FAR = "200% 0px";

/**
 * The 3D phone with the app on its glass. `screen` is the app (a 390 x 844 element: a loop, a poster, a still), placed in
 * the glass's safe area, whole and never clipped. `fill` (optional) lies under it, the glass's full size: what carries the
 * screen out to the glass's edge. `still` is the composed final frame: shown, and nothing built, under
 * reduced motion or without WebGL2, and if the GPU drops the context (`onStill` then tells the owner, which may show its
 * own still instead and leave `still` out). `priority`: the still is the first view's picture, so it loads at once.
 * One renderer per mounted stage, on a canvas of its own: built only when the stage is near the viewport, disposed (and
 * its context given back) when it is far, so a page of phones holds one or two contexts at a time. It draws only while in
 * view, when the pose or the size changes. `onReady`: after the first 3D frame.
 */
export function PhoneStage({ pose, screen, fill, still, priority = false, onReady, onStill, className, ref }: {
  pose: PhonePose; screen: ReactNode; fill?: ReactNode; still?: Media; priority?: boolean; onReady?: () => void; onStill?: () => void;
  className?: string; ref?: Ref<PhoneStageHandle>;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const glassRef = useRef<HTMLDivElement>(null), sheenRef = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<Mode>("pending");
  const live = useRef<{ apply: (p: PhonePose) => void } | null>(null);
  const held = useRef(pose);
  const onReadyRef = useRef(onReady), onStillRef = useRef(onStill);
  useEffect(() => { onReadyRef.current = onReady; onStillRef.current = onStill; });

  useEffect(() => {
    const root = rootRef.current!, glass = glassRef.current!, sheen = sheenRef.current!;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const toStill = () => { setMode("still"); onStillRef.current?.(); };
    if (reduce || !hasWebGL2()) { toStill(); return; }

    let phone: PhoneHandle | null = null, canvas: HTMLCanvasElement | null = null;
    // prepared: the phone's light and shaders are ready (phone.prepare()), so drawing it costs a frame, not a stall
    let width = 0, height = 0, visible = false, prepared = false, ready = false, failed = false, raf = 0, shown = -1;
    const draw = () => {
      raf = 0;
      if (!phone || !visible || !prepared) return;
      phone.render();
      if (!ready) { ready = true; setMode("3d"); onReadyRef.current?.(); }
    };
    const schedule = () => { if (!raf && visible && phone && prepared) raf = requestAnimationFrame(draw); };
    const apply = (p: PhonePose) => {
      held.current = p;
      phone?.setPose(p);
      const view = { width, height, distance: DIST };
      glass.style.transform = screenMatrix(p, view);
      // the screen layer shows only while the glass faces the camera, easing in as it comes round (no pop)
      const o = glassOpacity(p, view);
      if (o !== shown) { shown = o; glass.style.visibility = o > 0 ? "" : "hidden"; glass.style.opacity = o < 1 ? String(Math.round(o * 1000) / 1000) : ""; }
      sheen.style.transform = `translate3d(${sheenOffset(p)}px,0,0)`;
      schedule();
    };
    // the layout box (untransformed CSS px), the same measure on the first frame and on every resize
    const measure = () => { width = root.clientWidth; height = root.clientHeight; phone?.setSize(width, height); apply(held.current); };
    // let the phone go: the renderer, then its context (given back at once), then its canvas
    const release = (giveBack: boolean) => {
      cancelAnimationFrame(raf); raf = 0;
      const p = phone, c = canvas;
      phone = null; canvas = null; prepared = false;
      p?.dispose();
      if (c) { if (giveBack) loseContext(c); c.remove(); }
    };
    const build = () => {
      if (phone || failed) return;
      const c = document.createElement("canvas");
      c.className = "phone-stage-canvas";
      c.setAttribute("aria-hidden", "true");
      root.prepend(c);
      try { phone = createPhone(c, { reduceMotion: false }); } catch { phone = null; }
      if (!phone) { c.remove(); failed = true; toStill(); return; }
      canvas = c;
      const p = phone;
      p.onContextLost(() => { release(false); failed = true; toStill(); });
      measure();
      // its light and shaders in steps of their own; a phone let go meanwhile is never drawn
      p.prepare().then(
        () => { if (phone === p) { prepared = true; schedule(); } },
        () => { if (phone === p) { release(true); failed = true; toStill(); } },
      );
    };

    measure();
    live.current = { apply };
    const ro = new ResizeObserver(measure);
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) build(); }, { rootMargin: NEAR });
    const far = new IntersectionObserver(([e]) => { if (!e.isIntersecting) release(true); }, { rootMargin: FAR });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); });
    ro.observe(root);
    near.observe(root); far.observe(root); seen.observe(root);
    return () => {
      live.current = null;
      ro.disconnect(); near.disconnect(); far.disconnect(); seen.disconnect();
      release(true);
    };
  }, []);

  const { yaw, pitch, roll, x, y, scale } = pose;
  useEffect(() => { live.current?.apply({ yaw, pitch, roll, x, y, scale }); }, [yaw, pitch, roll, x, y, scale]);
  useImperativeHandle(ref, () => ({ setPose: (p) => { held.current = p; live.current?.apply(p); }, pose: () => ({ ...held.current }) }), []);

  const L = GLASS_LAYER;
  return (
    <div ref={rootRef} className={["phone-stage", className].filter(Boolean).join(" ")} data-mode={mode}>
      <div className="phone-stage-css" hidden={mode === "still"}>
        <div className="phone-stage-persp" style={{ perspective: `${DIST}px` }}>
          <div ref={glassRef} className="phone-glass" style={{ width: L.width, height: L.height, borderRadius: L.radius, clipPath: `inset(0 round ${L.radius}px)` }}>
            {fill && <div className="phone-fill">{fill}</div>}
            <div className="phone-app" style={{ left: L.app.x, top: L.app.y, width: L.app.width, height: L.app.height }}>{screen}</div>
            <StatusBar />
            <i className="phone-island" aria-hidden="true"
              style={{ left: L.island.x, top: L.island.y, width: L.island.width, height: L.island.height, borderRadius: L.island.height / 2 }} />
            <i ref={sheenRef} className="phone-sheen" aria-hidden="true" />
          </div>
        </div>
      </div>
      {still && (
        // eslint-disable-next-line @next/next/no-img-element -- the composed still, the reduced-motion / no-WebGL fallback
        <img className="phone-stage-still" src={still.src} alt={still.alt} width={still.width} height={still.height}
          loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" hidden={mode !== "still"} />
      )}
    </div>
  );
}
