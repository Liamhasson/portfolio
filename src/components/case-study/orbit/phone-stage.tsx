"use client";
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import type { Media } from "@/lib/case-studies/types";
import {
  DIST, GLASS_LAYER, createPhone, glassFacesCamera, hasWebGL2, screenMatrix, sheenOffset,
  type PhoneHandle, type PhonePose,
} from "./phone3d";
import "./phone-stage.css";

/** For per-frame motion (the hero, the pinned Solution): moves the phone without a React render. */
export type PhoneStageHandle = { setPose(p: PhonePose): void };

type Mode = "pending" | "3d" | "still";

/** "9:41" in Inter SemiBold (SIL OFL), as outlines: the status bar reads the same whatever fonts the page has. */
const TIME_PATH =
  "M625 21Q485 21 376 -34Q267 -89 200 -185Q133 -281 117 -403H381Q401 -317 464 -263.5Q527 -210 625 -210Q780 -210 864 -345.5Q948 -481 948 -719H938Q884 -624 785.5 -568.5Q687 -513 566 -513Q435 -513 330.5 -575.5Q226 -638 164.5 -748Q103 -858 103 -998Q103 -1145 170.5 -1262Q238 -1379 359.5 -1446Q481 -1513 642 -1511Q747 -1510 848 -1473.5Q949 -1437 1030 -1354Q1111 -1271 1159 -1132.5Q1207 -994 1207 -789Q1207 -533 1135.5 -352Q1064 -171 933.5 -75Q803 21 625 21ZM637 -718Q717 -718 780.5 -757.5Q844 -797 881.5 -863Q919 -929 919 -1007Q919 -1083 883 -1148.5Q847 -1214 784 -1253.5Q721 -1293 641 -1293Q562 -1293 499 -1254.5Q436 -1216 399.5 -1150.5Q363 -1085 363 -1004Q363 -923 398.5 -858.5Q434 -794 496 -756Q558 -718 637 -718Z" +
  "M1636 17Q1569 17 1522.5 -29Q1476 -75 1476 -143Q1476 -210 1522.5 -256Q1569 -302 1636 -302Q1704 -302 1750.5 -256Q1797 -210 1797 -143Q1797 -75 1750.5 -29Q1704 17 1636 17ZM1636 -747Q1569 -747 1522.5 -793Q1476 -839 1476 -907Q1476 -974 1522.5 -1020Q1569 -1066 1636 -1066Q1704 -1066 1750.5 -1020Q1797 -974 1797 -907Q1797 -839 1750.5 -793Q1704 -747 1636 -747Z" +
  "M2070 -277V-490L2703 -1490H3035V-497H3227V-277H3035V0H2779V-277ZM2784 -497V-1186H2772L2343 -509V-497Z" +
  "M4044 -1490V0H3779V-1252H3769L3421 -1002V-1256L3748 -1490Z";

/** The phone's own status bar, in glass units (the band above the app, flanking the island), as the board draws it. */
function StatusBar() {
  const band = GLASS_LAYER.statusBand / GLASS_LAYER.scale;
  const arc = (r: number) => `M${119 - r * Math.SQRT1_2} ${21.3 - r * Math.SQRT1_2}A${r} ${r} 0 0 1 ${119 + r * Math.SQRT1_2} ${21.3 - r * Math.SQRT1_2}`;
  return (
    <svg className="phone-status" viewBox={`0 0 160 ${band}`} width={GLASS_LAYER.width} height={GLASS_LAYER.statusBand} aria-hidden="true" focusable="false">
      <path d={TIME_PATH} transform={`translate(13.85 20.7) scale(${9 / 2048})`} />
      {[2.6, 4, 5.5, 7].map((h, i) => <rect key={h} x={103.1 + i * 1.9} y={21.2 - h} width={1.3} height={h} rx={0.35} />)}
      <g fill="none" stroke="currentColor" strokeWidth={1.35} strokeLinecap="round"><path d={arc(6.3)} /><path d={arc(3.85)} /></g>
      <circle cx={119} cy={20.25} r={1.1} />
      <rect x={128.1} y={13.3} width={15.4} height={7.4} rx={2.4} fill="none" stroke="currentColor" strokeWidth={1} />
      <rect x={129.9} y={15.1} width={11.8} height={3.8} rx={1.1} />
      <rect x={144.1} y={15.9} width={1.2} height={2.2} rx={0.6} opacity={0.5} />
    </svg>
  );
}

/**
 * The 3D phone with the app on its glass. `screen` is the app (a 390 x 844 element: a loop, a poster, a still), placed in
 * the glass's safe area, whole and never clipped. `still` is the composed final frame: shown, and nothing built, under
 * reduced motion or without WebGL2, and if the GPU drops the context. One renderer; it draws only while in view, when the
 * pose or the size changes. `onReady`: after the first 3D frame.
 */
export function PhoneStage({ pose, screen, still, onReady, className, ref }: {
  pose: PhonePose; screen: ReactNode; still: Media; onReady?: () => void; className?: string; ref?: Ref<PhoneStageHandle>;
}) {
  const rootRef = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLCanvasElement>(null);
  const glassRef = useRef<HTMLDivElement>(null), sheenRef = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<Mode>("pending");
  const live = useRef<{ apply: (p: PhonePose) => void } | null>(null);
  const firstPose = useRef(pose);
  const onReadyRef = useRef(onReady);
  useEffect(() => { onReadyRef.current = onReady; });

  useEffect(() => {
    const root = rootRef.current!, canvas = canvasRef.current!, glass = glassRef.current!, sheen = sheenRef.current!;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let phone: PhoneHandle | null = null;
    if (!reduce && hasWebGL2()) {
      try { phone = createPhone(canvas, { reduceMotion: reduce }); } catch { phone = null; }
    }
    if (!phone) { setMode("still"); return; }

    let pose = firstPose.current, width = 0, height = 0, visible = false, ready = false, raf = 0;
    const draw = () => {
      raf = 0;
      if (!phone || !visible) return;
      phone.render();
      if (!ready) { ready = true; setMode("3d"); onReadyRef.current?.(); }
    };
    const schedule = () => { if (!raf && visible && phone) raf = requestAnimationFrame(draw); };
    const apply = (p: PhonePose) => {
      pose = p;
      phone?.setPose(p);
      const view = { width, height, distance: DIST };
      glass.style.transform = screenMatrix(p, view);
      glass.style.visibility = glassFacesCamera(p, view) ? "" : "hidden";
      sheen.style.transform = `translate3d(${sheenOffset(p)}px,0,0)`;
      schedule();
    };
    const size = (w: number, h: number) => { width = w; height = h; phone?.setSize(w, h); apply(pose); };
    phone.onContextLost(() => {
      cancelAnimationFrame(raf); raf = 0;
      const p = phone; phone = null; p?.dispose();
      setMode("still");
    });

    const box = root.getBoundingClientRect();
    size(box.width, box.height);
    live.current = { apply };
    const ro = new ResizeObserver(([e]) => size(e.contentRect.width, e.contentRect.height));
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); });
    ro.observe(root);
    io.observe(root);
    return () => {
      live.current = null;
      ro.disconnect(); io.disconnect();
      cancelAnimationFrame(raf);
      phone?.dispose(); phone = null;
    };
  }, []);

  const { yaw, pitch, roll, x, y, scale } = pose;
  useEffect(() => { live.current?.apply({ yaw, pitch, roll, x, y, scale }); }, [yaw, pitch, roll, x, y, scale]);
  useImperativeHandle(ref, () => ({ setPose: (p) => live.current?.apply(p) }), []);

  const L = GLASS_LAYER;
  return (
    <div ref={rootRef} className={["phone-stage", className].filter(Boolean).join(" ")} data-mode={mode}>
      <canvas ref={canvasRef} className="phone-stage-canvas" aria-hidden="true" hidden={mode === "still"} />
      <div className="phone-stage-css" hidden={mode === "still"}>
        <div className="phone-stage-persp" style={{ perspective: `${DIST}px` }}>
          <div ref={glassRef} className="phone-glass" style={{ width: L.width, height: L.height, borderRadius: L.radius, clipPath: `inset(0 round ${L.radius}px)` }}>
            <div className="phone-app" style={{ left: L.app.x, top: L.app.y, width: L.app.width, height: L.app.height }}>{screen}</div>
            <StatusBar />
            <i className="phone-island" aria-hidden="true"
              style={{ left: L.island.x, top: L.island.y, width: L.island.width, height: L.island.height, borderRadius: L.island.height / 2 }} />
            <i ref={sheenRef} className="phone-sheen" aria-hidden="true" />
          </div>
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- the composed still, the reduced-motion / no-WebGL fallback */}
      <img className="phone-stage-still" src={still.src} alt={still.alt} width={still.width} height={still.height}
        loading="lazy" decoding="async" hidden={mode !== "still"} />
    </div>
  );
}
