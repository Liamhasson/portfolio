"use client";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
import { AV1_LEVEL, ORBIT_HERO_STILL, ORBIT_LOOPS, ORBIT_POSES, av1Type } from "@/content/case-studies/orbit-media";
import { HERO_CARDS_DESKTOP, HERO_CARDS_PHONE, HERO_TIMES, heroFrame, type HeroCard, type HeroCardId, type HeroFrame, type ScreenRect } from "./hero-timeline";
import { introPose, lerpPose, turnEnd } from "./hero-turn";
import { idlePose as idlePoseAt, orbitGeometry, riseAt, spinAt, type OrbitGeometry, type OrbitSpot, type StageLayout } from "./hero-orbit";
import { loadOrbitEngine, startOrbit, type OrbitEngine } from "./orbit-engine";
import { PhoneStage, type PhoneStageHandle } from "./phone-stage";
import { LOOP_PX, createGlassFill } from "./glass-fill";
import { DIST, GLASS_LAYER, screenMatrix, type PhonePose, type PhoneView } from "./phone3d";
import "./orbit.css";

/** The seam for the Solution pin (Task 7): the hero phone's pose this frame (stage px) and the stage box it is drawn in. */
export type OrbitHeroHandle = { pose(): PhonePose | null; stage(): HTMLElement | null };

const RECTS = rects as ScreenRect[];
const rectOf = (id: HeroCardId) => RECTS.find((r) => r.id === id)!;

/**
 * Each layout's cards. Where the phone and Orbit sit is hero-orbit.ts's ORBIT_STAGE (board units: desktop, board frame
 * 01, the lean phone fitted to the board's glass corners at the camera's distance, DIST, a gentler turn than the stills'
 * as their flatter perspective needs; phones, the board's Mobile 390 frame). The boxes themselves are in orbit.css.
 */
const LAYOUTS = { desktop: { cards: HERO_CARDS_DESKTOP }, phone: { cards: HERO_CARDS_PHONE } } as const;
type LayoutId = StageLayout;

/** A column of the loop that is Today's bare ground beside every piece (app x 4; the pieces start at 16.5): a piece's
    cover is painted from it, so the cover is the screen's own colour as this browser shows the loop. */
const GROUND_COL = 8;
/** calm.png: his head's centre and radius in the picture's px (the moods' shared box, ORBIT_POSES). */
const CALM_HEAD = { x: 231, y: 214, r: 86 };
/** A phone's URL bar showing or hiding changes the viewport's height by less than this (px): not a new screen. */
const URL_BAR = 160;
/** Orbit's engine runs within a viewport of the hero and stops past two (as the phone's renderer, phone-stage.tsx). */
const NEAR = "100% 0px", FAR = "200% 0px";

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

/** Critically damped springs, stepped each frame (the phone's lean toward the pointer, its come-closer). */
function follower<K extends string>(keys: readonly K[], omega: number) {
  const cur = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  const vel = { ...cur }, to = { ...cur };
  return {
    cur, to,
    step(dt: number) {
      const e = Math.exp(-omega * dt);
      for (const k of keys) {
        const d = cur[k] - to[k], c = vel[k] + omega * d;
        cur[k] = to[k] + (d + c * dt) * e;
        vel[k] = (vel[k] - c * omega * dt) * e;
      }
    },
  };
}

/** A card: a picture of one of Today's pieces (scripts/capture/orbit-hero-pieces.mjs). The card is its rect; the
    picture sits in its own box around it (whole px, so a little larger), at 1:1: on landing it is the piece on the
    screen, pixel for pixel. */
function Card({ id }: { id: HeroCardId }) {
  const r = rectOf(id), b = r.img ?? { dx: 0, dy: 0, w: r.w, h: r.h };
  return (
    <div className="hero-card" data-id={id} data-only={id === "title" ? "desktop" : undefined} style={{ width: r.w, height: r.h }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a piece of the app, drawn in 3D by its parent's matrix */}
      <img src={`/case-studies/orbit/hero-pieces/${id}.webp`} alt="" draggable={false} decoding="async"
        width={b.w} height={b.h} style={{ left: b.dx, top: b.dy, width: b.w, height: b.h }} />
    </div>
  );
}
const CARD_IDS: readonly HeroCardId[] = ["title", "class-card", "test-chip", "path-card"];

type Actor = { run: ReturnType<typeof startOrbit>; canvas: HTMLCanvasElement };

/**
 * Board frame 01, the hero (spec §4): the real app on the code-built phone. Pieces of its Today screen float around it,
 * get pushed in and land exactly where each sits on the screen, then fade into the loop. Orbit, live (the app's own
 * engine), rises from below the first view's bottom edge to rest in front of the phone, over its edge (hero-orbit.ts),
 * his spheres trailing him and bouncing on past him as he lands.
 * The glass around the app takes the loop's own edge colour, softly, so the screen has no inner frame. Idle: the phone
 * floats and leans to the pointer and his eyes follow it; a click, Enter or Space brings the
 * phone closer and Escape returns it. The intro always plays at its own pace, whether the page scrolls or not (Liam,
 * 5 Dec); only once the hero is wholly out of view does it go straight to its end. Reduced motion and no WebGL2: the
 * composed still.
 */
export function OrbitHeroVisual({ ref }: { ref?: Ref<OrbitHeroHandle> }) {
  const sceneRef = useRef<HTMLDivElement>(null), stageRef = useRef<PhoneStageHandle>(null);
  const cardsRef = useRef<HTMLDivElement>(null), orbitBoxRef = useRef<HTMLDivElement>(null);
  const calmRef = useRef<HTMLImageElement>(null), videoRef = useRef<HTMLVideoElement>(null);
  const fillRef = useRef<HTMLCanvasElement>(null), coversRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"live" | "still">("live");
  const [orbitFailed, setOrbitFailed] = useState(false);
  const [closer, setCloser] = useState(false);
  const closerRef = useRef(closer);
  // the running scene's hooks into React's world (set by the effect below)
  const live = useRef<{ ready(): void; refresh(): void; finish(): void } | null>(null);

  useImperativeHandle(ref, () => ({
    pose: () => stageRef.current?.pose() ?? null,
    stage: () => sceneRef.current?.querySelector<HTMLElement>(".hero-stage") ?? null,
  }), []);

  useEffect(() => { closerRef.current = closer; if (closer) live.current?.finish(); }, [closer]);
  useEffect(() => {
    if (!closer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setCloser(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closer]);
  useEffect(() => { if (orbitFailed) live.current?.refresh(); }, [orbitFailed]);

  useEffect(() => {
    if (mode !== "live") return;
    const scene = sceneRef.current!, cardsEl = cardsRef.current!, orbitBox = orbitBoxRef.current!, video = videoRef.current!;
    const fill = fillRef.current, covers = coversRef.current;
    const header = scene.parentElement ?? scene;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;   // the stage reports the still
    let alive = true;

    // ---------- where everything is: the layout, the boxes, the phone's rest pose, Orbit's rise and rest ----------
    let cards: readonly HeroCard[] = HERO_CARDS_DESKTOP, u = 1, layout: LayoutId = "desktop";
    let view: PhoneView = { width: 1, height: 1, distance: DIST };
    let rest: PhonePose = { yaw: -18, pitch: 8, roll: 0, x: 0, y: 0, scale: 1 };
    let geo: OrbitGeometry | null = null;
    let phase: HeroFrame["orbitMove"] = "hidden";
    const cardEls = new Map<string, HTMLElement>();
    cardsEl.querySelectorAll<HTMLElement>(".hero-card").forEach((el) => cardEls.set(el.dataset.id!, el));
    const app = GLASS_LAYER.app;

    function measure() {
      const id: LayoutId = getComputedStyle(scene).getPropertyValue("--hero-layout").trim() === "phone" ? "phone" : "desktop";
      const changed = id !== layout || t0 === null;
      cards = LAYOUTS[id].cards; layout = id;
      // the covers: this layout's pieces whose cards haven't landed yet (again on a change of layout mid-intro)
      if (changed) {
        covered.clear();
        for (const c of frameNow().cards) if (!c.landed) covered.add(c.id);
        if (covers) covers.hidden = covered.size === 0;
        paintCovers();
      }
      u = scene.clientWidth / (id === "phone" ? 390 : 1440) || 1;
      const st = scene.querySelector<HTMLElement>(".hero-stage");
      const stage = st ? { x: st.offsetLeft, y: st.offsetTop, w: st.clientWidth || 1, h: st.clientHeight || 1 } : { x: 0, y: 0, w: 1, h: 1 };
      const box = { x: orbitBox.offsetLeft, y: orbitBox.offsetTop, w: orbitBox.clientWidth || 1, h: orbitBox.clientHeight || 1 };
      // the first view: the viewport at the top of the page, in the scene's px; the hero's words (he never rests on them)
      const sr = scene.getBoundingClientRect(), de = document.documentElement;
      const first = { x: -(sr.left + window.scrollX), y: -(sr.top + window.scrollY), w: de.clientWidth || window.innerWidth, h: window.innerHeight };
      const words = header.querySelector<HTMLElement>(".hero-head")?.getBoundingClientRect();
      const text = words && words.width > 0 ? { x: words.left - sr.left, y: words.top - sr.top, w: words.width, h: words.height } : undefined;
      measured = { w: first.w, h: first.h, scene: scene.clientWidth, sh: scene.clientHeight };
      const shownAt = actor && phase === "rest" && geo ? restSpot() : null;
      geo = orbitGeometry({ layout: id, u, stage, box, view: first, text });
      rest = geo.rest; view = geo.view;
      atRest = NaN; placed = false;   // his start and his rest are placed again
      // at rest already (a resize): he eases to his new spot instead of jumping there
      moving = shownAt ? { from: shownAt, at: performance.now() } : null;
      const calm = calmRef.current;
      if (calm) {
        const e = geo.end, k = e.r / CALM_HEAD.r;
        Object.assign(calm.style, { left: `${box.x + e.x - CALM_HEAD.x * k}px`, top: `${box.y + e.y - CALM_HEAD.y * k}px`, width: `${ORBIT_POSES.calm.width * k}px` });
      }
    }

    // ---------- Orbit: the app's engine on a canvas of his own, in front of the phone ----------
    let engine: OrbitEngine | null = null, actor: Actor | null = null, near = false;
    function startActor() {
      if (actor || !engine || !near || !alive) return;
      const canvas = document.createElement("canvas");
      canvas.className = "hero-orbit";
      canvas.setAttribute("aria-hidden", "true");
      orbitBox.append(canvas);
      let run: Actor["run"];
      try { run = startOrbit(engine, { canvas, reduceMotion: false }); } catch { canvas.remove(); fail(); return; }
      actor = { run, canvas };
      atRest = NaN; placed = false;
      driveOrbit();
      paintOrbit(true);
    }
    function stopActor() {
      if (!actor) return;
      actor.run.stop(); actor.canvas.remove(); actor = null;
    }
    /** Where the hero carries him, each frame: waiting below the first view, on his rise, then at rest in front (where
        the phone has come closer, if it has). He is Calm all the way (the engine starts him so), so nothing but his own
        springs moves his spheres as he lands. On the way up he spins (spinAt), the lab's whirl. */
    let atRest = NaN, placed = false;
    // a re-measure while he rests: where he was shown, and when he set off for his new spot
    let moving: { from: OrbitSpot; at: number } | null = null;
    const MOVE_S = 0.35;
    /** his resting spot now: between his spot and the closer one, as far as the phone has come closer */
    const restSpot = (): OrbitSpot => {
      const e = geo!.end, c = geo!.endCloser, k = close.cur.k;
      return { x: e.x + (c.x - e.x) * k, y: e.y + (c.y - e.y) * k, r: e.r };
    };
    let measured = { w: 0, h: 0, scene: 0, sh: 0 };
    function driveOrbit() {
      const a = actor;
      if (!geo || !a) return;
      a.run.orbit.pose.spin = phase === "rise" ? spinAt(geo.rise, done ? HERO_TIMES.end : t) : 0;   // he spins as he rises
      if (phase === "hidden") {
        if (!placed) { placed = true; a.run.orbit.setPlace(geo.place(geo.rise.from)); }
      } else if (phase === "rise") {
        a.run.orbit.setPlace(geo.place(riseAt(geo.rise, done ? HERO_TIMES.end : t)));
      } else {
        const k = close.cur.k;
        if (moving) {
          // eased from where he was to his new spot (a resize), the engine's own body motion carrying on
          const e = Math.min(1, (performance.now() - moving.at) / 1000 / MOVE_S), s = e * e * (3 - 2 * e), to = restSpot(), f = moving.from;
          a.run.orbit.setPlace(geo.place({ x: f.x + (to.x - f.x) * s, y: f.y + (to.y - f.y) * s, r: f.r + (to.r - f.r) * s }));
          if (e >= 1) { moving = null; atRest = k; }
          return;
        }
        if (k === atRest) return;
        atRest = k;
        a.run.orbit.setPlace(geo.place(restSpot()));
      }
    }
    const fail = () => { if (alive) setOrbitFailed(true); };

    // ---------- the clock: the intro (heroFrame), then the idle ----------
    let t0: number | null = null, t = 0, done = false, raf = 0, visible = false, last = 0, idleT = 0;
    let screenOn = false, orbitState = "", shown = -1, cardsGone = false;
    let pointer: { x: number; y: number } | null = null;
    const lean = follower(["x", "y"] as const, 6), close = follower(["k"] as const, 7);
    const frameNow = () => heroFrame(done ? HERO_TIMES.end : t, cards, RECTS);

    function setScreen(on: boolean) {
      if (on === screenOn) return;
      screenOn = on;
      scene.dataset.screen = on ? "on" : "off";
      if (on) { try { video.currentTime = 0; } catch { /* not loaded yet */ } if (visible) void video.play()?.catch(() => {}); }
    }
    // ---------- the glass around the app: the screen's own ground (glass-fill.ts) ----------
    const glassFill = fill ? createGlassFill(fill) : null;
    const paintFill = () => glassFill?.paint(video);

    // ---------- each piece's place on the screen, until its card lands: the loop's own ground, painted over it ----------
    const cctx = covers?.getContext("2d") ?? null;
    if (covers) { covers.width = LOOP_PX.width; covers.height = LOOP_PX.height; }
    const covered = new Set<HeroCardId>();
    function paintCovers() {
      if (!covers) return;
      if (!covered.size) { covers.hidden = true; return; }
      if (!cctx || video.readyState < 2) return;
      const k = LOOP_PX.width / app.width;
      cctx.clearRect(0, 0, covers.width, covers.height);
      for (const id of covered) {
        const r = rectOf(id);
        const x = Math.floor((r.x - 1.5) * k), y = Math.floor((r.y - 1.5) * k);
        const w = Math.ceil((r.x + r.w + 1.5) * k) - x, h = Math.ceil((r.y + r.h + 1.5) * k) - y;
        cctx.drawImage(video, GROUND_COL, y, 1, h, x, y, w, h);
      }
    }
    const paintScreen = () => { paintFill(); if (covered.size) paintCovers(); };
    type FrameCallbackVideo = HTMLVideoElement & { requestVideoFrameCallback?(cb: () => void): number; cancelVideoFrameCallback?(h: number): void };
    const fv = video as FrameCallbackVideo;
    const byFrame = !!fv.requestVideoFrameCallback;
    let vfc = 0, lastVT = -1;
    const onVideoFrame = () => { paintScreen(); if (alive) vfc = fv.requestVideoFrameCallback!(onVideoFrame); };
    if (glassFill && byFrame) vfc = fv.requestVideoFrameCallback!(onVideoFrame);
    /** without requestVideoFrameCallback: each animation frame in which the loop's time moved */
    function fillByTime() {
      if (byFrame || !glassFill || !screenOn) return;
      const vt = video.currentTime;
      if (vt !== lastVT) { lastVT = vt; paintScreen(); }
    }
    video.addEventListener("loadeddata", paintScreen);
    video.addEventListener("seeked", paintScreen);

    function paintOrbit(force = false) {
      const f = frameNow();
      if (f.orbit !== orbitState || force) { orbitState = f.orbit; scene.dataset.orbit = f.orbit; }
      if (f.orbitShown !== shown || force) {
        shown = f.orbitShown;
        if (actor) actor.canvas.style.opacity = String(shown);
      }
      // his calm picture (no engine): at his resting spot, in front, once he would be there
      if (calmRef.current) calmRef.current.style.opacity = f.orbitMove === "rest" ? "1" : "0";
    }
    /** The intro's phone at t: turning from its back to face us, taking the landings' nudges (hero-turn.ts). */
    const introAt = (tt: number) => introPose(tt, rest, u, layout, cards, RECTS);
    let posed = false;   // the intro's phone is off its rest pose (the turn, a nudge): put it back when they end
    function paint(pose?: PhonePose) {
      const f = frameNow();
      if (!pose) {
        const tt = done ? HERO_TIMES.end : t;
        const still = tt >= turnEnd() && f.nudge.x === 0 && f.nudge.y === 0 && f.nudge.yaw === 0 && f.nudge.pitch === 0;
        pose = still ? rest : introAt(tt);
        if (!still || posed) { stageRef.current?.setPose(pose); posed = !still; }
      }
      if (!cardsGone) {
        // a card floats in the room (the rest pose's glass plane: it never turns with the phone's back); over its flight
        // its plane eases onto the turning glass, so it lands on the glass and rides its pose (the nudges included)
        const tail = `translate(${app.x}px, ${app.y}px) `;
        let room = "", glass = "";
        for (const c of f.cards) {
          const el = cardEls.get(c.id)!;
          const base = c.attach <= 0 ? (room ||= screenMatrix(rest, view) + " " + tail)
            : c.attach >= 1 ? (glass ||= screenMatrix(pose, view) + " " + tail)
            : `${screenMatrix(lerpPose(rest, pose, c.attach), view)} ${tail}`;
          el.style.transform = base + c.transform;
          el.style.opacity = String(c.opacity);
          // its piece on the screen shows from its landing (the card, still whole, lies exactly over it)
          if (c.landed && covered.delete(c.id)) paintCovers();
        }
        // gone once all have landed and faded (before they appear they are at 0 too)
        if ((done || t >= HERO_TIMES.snapEnd) && f.cards.every((c) => c.opacity === 0)) { cardsGone = true; cardsEl.hidden = true; }
      }
      setScreen(f.screenOn);
      phase = f.orbitMove;
      paintOrbit();
    }
    function idlePose(dt: number): PhonePose {
      if (pointer) {
        const r = header.getBoundingClientRect();
        lean.to.x = clamp(((pointer.x - r.left) / r.width) * 2 - 1, -1, 1);
        lean.to.y = clamp(((pointer.y - r.top) / r.height) * 2 - 1, -1, 1);
      } else { lean.to.x = 0; lean.to.y = 0; }
      close.to.k = closerRef.current ? 1 : 0;
      lean.step(dt); close.step(dt);
      return idlePoseAt(rest, u, { s: idleT, k: smooth(idleT / 1.2), lean: lean.cur, ck: close.cur.k });
    }
    function tick() {
      raf = 0;
      if (!alive || t0 === null) return;
      const now = performance.now();   // the clock t0 was read on (a frame's own timestamp may not share it)
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!done) { t = (now - t0) / 1000; if (t >= HERO_TIMES.end) done = true; }
      const settling = !cardsGone || !screenOn || orbitState !== "front" || shown < 1 || phase !== "rest";
      if (done) {
        idleT += dt;
        const pose = idlePose(dt);
        stageRef.current?.setPose(pose);
        if (settling) paint(pose);
      } else if (settling) paint();
      driveOrbit();
      // his eyes: on the pointer, or (none) on the visitor
      if (actor) {
        const r = pointer && actor.canvas.getBoundingClientRect();
        actor.run.orbit.pose.look = pointer && r ? { x: pointer.x - r.left, y: pointer.y - r.top } : null;
      }
      fillByTime();
      if (visible) raf = requestAnimationFrame(tick);
    }
    const loop = () => { if (!raf && visible && t0 !== null && alive) raf = requestAnimationFrame(tick); };
    function finish() {
      if (done || t0 === null) return;
      done = true;
      paint();
      driveOrbit();
    }

    live.current = {
      ready() {
        if (t0 !== null || !alive) return;
        measure();
        scene.dataset.ready = "yes";
        try { video.preload = "auto"; video.load(); } catch { /* no media here */ }
        t0 = performance.now();
        paint();
        loop();
      },
      refresh() { measure(); paintOrbit(true); driveOrbit(); },
      finish,
    };

    measure();
    stageRef.current?.setPose(introAt(0));   // before the phone's first frame: it starts with its back to us
    scene.dataset.screen = "off";
    scene.dataset.orbit = "below";
    const onMove = (e: PointerEvent) => { pointer = { x: e.clientX, y: e.clientY }; };
    const onLeave = () => { pointer = null; };
    /** Laid out again: the scene's size changed (its width sizes it), or the viewport's (its height places Orbit's
        resting spot in the first view; a height-only change never resizes the scene). On phones the URL bar showing and
        hiding changes the height a little as the visitor scrolls: that is not a new screen, so it moves nothing. */
    function relayout(force: boolean) {
      const w = document.documentElement.clientWidth || window.innerWidth, h = window.innerHeight;
      const dh = Math.abs(h - measured.h);
      const same = w === measured.w && scene.clientWidth === measured.scene && scene.clientHeight === measured.sh && (dh === 0 || (layout === "phone" && dh < URL_BAR));
      if (same && !force) return;
      measure();
      if (!done) stageRef.current?.setPose(introAt(t));
      if (t0 !== null) { if (!cardsGone) paint(); paintOrbit(true); }
      driveOrbit();
    }
    const ro = new ResizeObserver(() => relayout(false));
    const onResize = () => relayout(false);
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) { loop(); if (screenOn) void video.play()?.catch(() => {}); }
      else { video.pause(); finish(); }
    });
    // his start in a task of its own: the phone's stage builds in this same observer task
    const nearIO = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; setTimeout(startActor, 0); } }, { rootMargin: NEAR });
    const farIO = new IntersectionObserver(([e]) => { if (!e.isIntersecting) { near = false; stopActor(); } }, { rootMargin: FAR });
    ro.observe(scene);
    seen.observe(scene); nearIO.observe(scene); farIO.observe(scene);
    window.addEventListener("resize", onResize);
    header.addEventListener("pointermove", onMove);
    header.addEventListener("pointerleave", onLeave);
    loadOrbitEngine().then((e) => { if (!alive) return; engine = e; startActor(); }, fail);

    return () => {
      alive = false;
      live.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect(); seen.disconnect(); nearIO.disconnect(); farIO.disconnect();
      window.removeEventListener("resize", onResize);
      header.removeEventListener("pointermove", onMove);
      header.removeEventListener("pointerleave", onLeave);
      stopActor();
      if (vfc) fv.cancelVideoFrameCallback?.(vfc);
      video.removeEventListener("loadeddata", paintScreen);
      video.removeEventListener("seeked", paintScreen);
      video.pause();
    };
  }, [mode]);

  const swell = ORBIT_LOOPS.swell, S = ORBIT_HERO_STILL;
  return (
    <div ref={sceneRef} className="hero-scene" data-mode={mode} data-product>
      {mode === "live" && (
        <>
          {/* Orbit: in front of the phone (orbit.css), rising from below the first view's bottom edge */}
          <div ref={orbitBoxRef} className="hero-orbit-box" aria-hidden="true" />
          {orbitFailed && (
            // eslint-disable-next-line @next/next/no-img-element -- his calm pose, when his engine can't load
            <img ref={calmRef} className="hero-orbit-still" src={ORBIT_POSES.calm.src} alt={ORBIT_POSES.calm.alt}
              width={ORBIT_POSES.calm.width} height={ORBIT_POSES.calm.height} decoding="async" />
          )}
          <PhoneStage ref={stageRef} className="hero-stage" pose={LAYOUT_POSE}
            onReady={() => live.current?.ready()} onStill={() => setMode("still")}
            fill={<canvas ref={fillRef} className="hero-screen-fill" aria-hidden="true" />}
            screen={
              <div className="hero-screen-box">
                <video ref={videoRef} className="hero-screen" muted playsInline loop preload="none" aria-label={swell.alt}>
                  <source src={swell.src.replace(/\.mp4$/, ".webm")} type={av1Type(AV1_LEVEL.loops)} />
                  <source src={swell.src} type="video/mp4" />
                </video>
                {/* each piece's place on the screen, in the loop's own ground, until its card lands there */}
                <canvas ref={coversRef} className="hero-covers" aria-hidden="true" />
              </div>
            } />
          <div ref={cardsRef} className="hero-cards" aria-hidden="true">
            {CARD_IDS.map((id) => <Card key={id} id={id} />)}
          </div>
          <button type="button" className="hero-phone-hit" aria-pressed={closer} aria-label="Bring the phone closer"
            onClick={() => setCloser((c) => !c)} onKeyDown={(e) => { if (e.key === "Escape") setCloser(false); }} />
        </>
      )}
      {/* The composed final frame. Live, its sources answer only to reduced motion (first paint, before any script), so a
          visitor who gets the 3D hero never downloads it; once the stage reports the still, they always apply. */}
      <picture className="hero-still" hidden={mode !== "still"}>
        <source media={`${mode === "live" ? "(prefers-reduced-motion: reduce) and " : ""}(min-width: 1100px)`} srcSet={S.desktop.src} width={S.desktop.width} height={S.desktop.height} />
        <source media={mode === "live" ? "(prefers-reduced-motion: reduce)" : undefined} srcSet={S.phone.src} width={S.phone.width} height={S.phone.height} />
        {/* inside <picture>, so no next/image */}
        <img alt={S.alt} width={S.phone.width} height={S.phone.height} loading="eager" fetchPriority="high" decoding="async" />
      </picture>
    </div>
  );
}

/** The stage's pose before the hero has measured (the effect sets the real one before the phone's first frame). */
const LAYOUT_POSE: PhonePose = { yaw: -18, pitch: 8, roll: 0, x: 0, y: 0, scale: 1 };
