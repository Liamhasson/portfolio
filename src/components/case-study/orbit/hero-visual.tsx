"use client";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
import { ORBIT_HERO_STILL, ORBIT_LOOPS, ORBIT_POSES } from "@/content/case-studies/orbit-media";
import { orbitAppFontVariables } from "./fonts";
import { HERO_CARDS_DESKTOP, HERO_CARDS_PHONE, HERO_TIMES, heroFrame, type HeroCard, type HeroCardId, type PhoneNudge, type ScreenRect } from "./hero-timeline";
import { loadOrbitEngine, startOrbit, type MoveRunner, type OrbitEngine, type OrbitPlace } from "./orbit-engine";
import { PhoneStage, type PhoneStageHandle } from "./phone-stage";
import { DIST, GLASS_LAYER, projectGlass, screenMatrix, type PhonePose, type PhoneView } from "./phone3d";
import "./orbit.css";

/** The seam for the Solution pin (Task 7): the hero phone's pose this frame (stage px) and the stage box it is drawn in. */
export type OrbitHeroHandle = { pose(): PhonePose | null; stage(): HTMLElement | null };

const RECTS = rects as ScreenRect[];
const rectOf = (id: HeroCardId) => RECTS.find((r) => r.id === id)!;

/**
 * Where things sit, in the board's units (--u: 1/1440 of the frame at desktop, 1/390 on phones), in the scene's box.
 * Desktop: board frame 01 (the lean phone, fitted to the board's glass corners at the camera's distance, DIST; Orbit's
 * head at 702, 712). The board's stills were drawn smaller and scaled up, so its perspective is flatter: at this size
 * a gentler turn (yaw -16, pitch 4, not the stills' -18 / 8) gives the same outline. Phones:
 * the board's Mobile 390 frame (a straighter phone; Orbit steps out above it). The boxes themselves are in orbit.css.
 */
const LAYOUTS = {
  desktop: { cards: HERO_CARDS_DESKTOP, phone: { x: 986, y: 765, scale: 2.45, yaw: -16, pitch: 4 }, out: { x: 702, y: 712, r: 60 } },
  phone: { cards: HERO_CARDS_PHONE, phone: { x: 195, y: 420, scale: 1.4, yaw: -8, pitch: 8 }, out: { x: 195, y: 75, r: 30 } },
} as const;
type LayoutId = keyof typeof LAYOUTS;

/** The app's own Orbit on the recorded Today screen (swell.jpg): his head's centre and radius in app px. */
const IN_APP = { x: 195, y: 85, r: 24.5 };
/** calm.png: his head's centre and radius in the picture's px (the moods' shared box, ORBIT_POSES). */
const CALM_HEAD = { x: 231, y: 214, r: 86 };
/** The engine draws his head at 0.11 x the canvas's short side x his place's scale (js/orbit.js, R0). */
const HEAD = 0.11;
/** px scrolled before the intro gives way to its end */
const SKIP_AFTER = 24;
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

/** The board's glassy cards (.c-chip, .c-pill, .c-trip, .c-cut): real pieces of the app in its own type, each the size of
    the rect it lands on. The words come from the recording and the snapshot (ruling R7), never invented. */
function Card({ id }: { id: HeroCardId }) {
  const r = rectOf(id);
  const box = { width: r.w, height: r.h };
  switch (id) {
    case "test-chip":
      return <div className="hero-card c-chip" data-id={id} style={box}><i />{r.text}</div>;
    case "answer-a":
      return <div className="hero-card c-pill is-right" data-id={id} style={box}>Almost all of it</div>;
    case "answer-b":
      return <div className="hero-card c-pill" data-id={id} data-only="desktop" style={box}>A small corner in the south</div>;
    case "tripped-card":
      return (
        <div className="hero-card c-trip" data-id={id} data-only="desktop" style={box}>
          <div><small>What tripped you up</small>{" "}<strong>2 questions</strong></div>{" "}<span>Start</span>
        </div>
      );
    case "cut-line":
      return <div className="hero-card c-cut" data-id={id} style={box}>Three in a row!</div>;
  }
}
const CARD_IDS: readonly HeroCardId[] = ["test-chip", "tripped-card", "answer-b", "answer-a", "cut-line"];

type Actor = { run: ReturnType<typeof startOrbit>; runner: MoveRunner; canvas: HTMLCanvasElement };

/**
 * Board frame 01, the hero (spec §4): the real app on the code-built phone. The app's pieces float around it as glassy
 * cards, fly in and land where each sits on the screen; the screen's loop comes on; then Orbit, live (the app's own
 * engine), breaks out of the glass with his own Jump in and Come closer and settles beside the phone (above it on
 * phones). Idle: the phone floats and leans to the pointer and his eyes follow it; a click, Enter or Space brings the
 * phone closer and Escape returns it. Scrolling on before the end shows the end. Reduced motion and no WebGL2: the
 * composed still.
 */
export function OrbitHeroVisual({ ref }: { ref?: Ref<OrbitHeroHandle> }) {
  const sceneRef = useRef<HTMLDivElement>(null), stageRef = useRef<PhoneStageHandle>(null);
  const cardsRef = useRef<HTMLDivElement>(null), orbitBoxRef = useRef<HTMLDivElement>(null);
  const calmRef = useRef<HTMLImageElement>(null), videoRef = useRef<HTMLVideoElement>(null);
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
    const header = scene.parentElement ?? scene;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;   // the stage reports the still
    let alive = true;

    // ---------- where everything is: the layout, the boxes, the phone's rest pose, Orbit's two spots ----------
    let cards: readonly HeroCard[] = HERO_CARDS_DESKTOP, u = 1, unit = 300;
    let view: PhoneView = { width: 1, height: 1, distance: DIST }, stageAt = { x: 0, y: 0 }, boxAt = { x: 0, y: 0, w: 1, h: 1 };
    let rest: PhonePose = { yaw: -18, pitch: 8, roll: 0, x: 0, y: 0, scale: 1 };
    // the glass's outline on Orbit's canvas (and its centre), so the clip can open outward as he leaves
    let clipPts: { x: number; y: number }[] = [], clipMid = { x: 0, y: 0 }, clipOpen = -1;
    let out: { x: number; y: number; r: number } = LAYOUTS.desktop.out;
    const spots: Record<"home" | "down", OrbitPlace> = { home: { x: 0, y: 0, scale: 0.2 }, down: { x: 0, y: 0, scale: 0.5 } };
    const cardEls = new Map<string, HTMLElement>();
    cardsEl.querySelectorAll<HTMLElement>(".hero-card").forEach((el) => cardEls.set(el.dataset.id!, el));
    const app = GLASS_LAYER.app;
    const onBox = (p: { x: number; y: number }) => ({ x: p.x + stageAt.x - boxAt.x, y: p.y + stageAt.y - boxAt.y });
    const glassOnBox = (x: number, y: number) => onBox(projectGlass(rest, view, x, y));
    const appOnBox = (x: number, y: number) => glassOnBox(app.x + x, app.y + y);

    function measure() {
      const id: LayoutId = getComputedStyle(scene).getPropertyValue("--hero-layout").trim() === "phone" ? "phone" : "desktop";
      const L = LAYOUTS[id];
      cards = L.cards; out = L.out;
      u = scene.clientWidth / (id === "phone" ? 390 : 1440) || 1;
      const st = scene.querySelector<HTMLElement>(".hero-stage");
      if (st) { view = { width: st.clientWidth || 1, height: st.clientHeight || 1, distance: DIST }; stageAt = { x: st.offsetLeft, y: st.offsetTop }; }
      boxAt = { x: orbitBox.offsetLeft, y: orbitBox.offsetTop, w: orbitBox.clientWidth || 1, h: orbitBox.clientHeight || 1 };
      rest = { yaw: L.phone.yaw, pitch: L.phone.pitch, roll: 0, scale: L.phone.scale * u, x: L.phone.x * u - (stageAt.x + view.width / 2), y: L.phone.y * u - (stageAt.y + view.height / 2) };
      // the glass's outline on Orbit's canvas, round corners and all: he is inside it until he breaks out
      const W = GLASS_LAYER.width, H = GLASS_LAYER.height, R = GLASS_LAYER.radius;
      clipPts = [];
      for (const [cx, cy, a0] of [[W - R, R, -90], [W - R, H - R, 0], [R, H - R, 90], [R, R, 180]] as const)
        for (let i = 0; i <= 6; i++) {
          const a = (a0 + i * 15) * Math.PI / 180;
          clipPts.push(glassOnBox(cx + R * Math.cos(a), cy + R * Math.sin(a)));
        }
      clipMid = glassOnBox(W / 2, H / 2);
      clipOpen = -1;
      const short = Math.min(boxAt.w, boxAt.h), c = appOnBox(IN_APP.x, IN_APP.y), e = appOnBox(IN_APP.x + IN_APP.r, IN_APP.y);
      spots.home = { x: c.x, y: c.y, scale: Math.hypot(e.x - c.x, e.y - c.y) / (HEAD * short) };
      spots.down = { x: out.x * u - boxAt.x, y: out.y * u - boxAt.y, scale: (out.r * u) / (HEAD * short) };
      const a = appOnBox(0, 422), b = appOnBox(390, 422);
      unit = Math.hypot(b.x - a.x, b.y - a.y) || 300;   // a move's size: the app's width here (in the app, its screen's short side)
      const calm = calmRef.current;
      if (calm) {
        const k = (out.r * u) / CALM_HEAD.r;
        Object.assign(calm.style, { left: `${out.x * u - CALM_HEAD.x * k}px`, top: `${out.y * u - CALM_HEAD.y * k}px`, width: `${ORBIT_POSES.calm.width * k}px` });
      }
    }

    // ---------- Orbit: the app's engine on a canvas of his own, moved by the app's move runner ----------
    let engine: OrbitEngine | null = null, actor: Actor | null = null, near = false, brokeOut = false, gen = 0;
    const makeRunner = (run: Actor["run"], reduced: boolean) => {
      const g = ++gen;   // a newer runner takes over; the older one's frames draw nothing
      return engine!.createMoveRunner({ show: (p) => { if (g === gen) run.orbit.setPlace(p); }, spotOf: (w) => spots[w], unit: () => unit, reduce: reduced });
    };
    function startActor() {
      if (actor || !engine || !near || !alive) return;
      const canvas = document.createElement("canvas");
      canvas.className = "hero-orbit";
      canvas.setAttribute("aria-hidden", "true");
      orbitBox.append(canvas);
      let run: Actor["run"];
      try { run = startOrbit(engine, { canvas, reduceMotion: false }); } catch { canvas.remove(); fail(); return; }
      // out already (a late start, back from far down the page): a reduced runner simply puts him on his spot
      const runner = makeRunner(run, brokeOut);
      if (brokeOut) void runner.play("jumpIn"); else runner.settle();
      actor = { run, runner, canvas };
      paintOrbit(true);
    }
    function stopActor() {
      if (!actor) return;
      gen++;
      actor.run.stop(); actor.canvas.remove(); actor = null;
    }
    function breakOut(late: boolean) {
      brokeOut = true;
      const a = actor;
      if (!a) return;   // he isn't here yet: startActor puts him on his spot when he is
      if (late) { a.runner = makeRunner(a.run, true); void a.runner.play("jumpIn"); return; }
      void a.runner.play("jumpIn").then((ok) => { if (ok && actor === a) void a.runner.play("closer"); });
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
    /** The glass's clip on his canvas, opened by `open` (0: the glass itself, 1: gone). It grows outward from the
        glass's centre, eased (heroFrame's orbitClip), so his crossing of the edge is never a cut. */
    function clipAt(open: number) {
      if (open >= 1) return "none";
      const k = 1 + 3 * open;
      return `polygon(${clipPts.map((p) => `${(clipMid.x + (p.x - clipMid.x) * k).toFixed(1)}px ${(clipMid.y + (p.y - clipMid.y) * k).toFixed(1)}px`).join(",")})`;
    }
    function paintOrbit(force = false) {
      const f = frameNow();
      if (f.orbit !== orbitState || force) { orbitState = f.orbit; scene.dataset.orbit = f.orbit; }
      if (actor && (f.orbitClip !== clipOpen || force)) { clipOpen = f.orbitClip; actor.canvas.style.clipPath = clipAt(clipOpen); }
      if (f.orbitShown !== shown || force) {
        shown = f.orbitShown;
        if (actor) actor.canvas.style.opacity = String(shown);
        if (calmRef.current) calmRef.current.style.opacity = f.orbit === "inside" ? "0" : String(shown);
      }
    }
    /** The phone taking the landings: heroFrame's nudge (board units, degrees) added to a pose. */
    const withNudge = (p: PhonePose, k: PhoneNudge): PhonePose =>
      ({ ...p, x: p.x + k.x * u, y: p.y + k.y * u, yaw: p.yaw + k.yaw, pitch: p.pitch + k.pitch });
    let posed = false;   // the intro's phone is off its rest pose (a nudge): put it back when the nudge ends
    function paint(pose?: PhonePose) {
      const f = frameNow();
      if (!pose) {
        const still = f.nudge.x === 0 && f.nudge.y === 0 && f.nudge.yaw === 0 && f.nudge.pitch === 0;
        pose = still ? rest : withNudge(rest, f.nudge);
        if (!still || posed) { stageRef.current?.setPose(pose); posed = !still; }
      }
      if (!cardsGone) {
        // the cards live on the glass: they ride the phone's pose this frame (its nudges included)
        const base = `${screenMatrix(pose, view)} translate(${app.x}px, ${app.y}px) `;
        for (const c of f.cards) {
          const el = cardEls.get(c.id)!;
          el.style.transform = base + c.transform;
          el.style.opacity = String(c.opacity);
        }
        // gone once all have landed and faded (before they appear they are at 0 too)
        if ((done || t >= HERO_TIMES.snapEnd) && f.cards.every((c) => c.opacity === 0)) { cardsGone = true; cardsEl.hidden = true; }
      }
      setScreen(f.screenOn);
      if (f.orbit !== "inside" && !brokeOut) breakOut(done || t - HERO_TIMES.snapEnd > 0.35);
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
      const k = smooth(idleT / 1.2), s = idleT, ck = close.cur.k;
      return {
        yaw: rest.yaw + Math.sin(s * 0.7) * 1.4 * k + lean.cur.x * 6 + (-6 - rest.yaw) * 0.45 * ck,
        pitch: rest.pitch + Math.sin(s * 0.9 + 1) * 0.8 * k - lean.cur.y * 4,
        roll: Math.sin(s * 0.5 + 2) * 0.6 * k,
        x: rest.x,
        y: rest.y + Math.sin(s * 1.05) * 6 * u * k - 30 * u * ck,
        scale: rest.scale * (1 + 0.12 * ck),
      };
    }
    function tick() {
      raf = 0;
      if (!alive || t0 === null) return;
      const now = performance.now();   // the clock t0 was read on (a frame's own timestamp may not share it)
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!done) { t = (now - t0) / 1000; if (t >= HERO_TIMES.end) done = true; }
      const settling = !cardsGone || !screenOn || orbitState !== "outside" || shown < 1 || (actor !== null && clipOpen < 1);
      if (done) {
        idleT += dt;
        const pose = idlePose(dt);
        stageRef.current?.setPose(pose);
        if (settling) paint(pose);
        if (actor) {
          const r = pointer && actor.canvas.getBoundingClientRect();
          actor.run.orbit.pose.look = pointer && r ? { x: pointer.x - r.left, y: pointer.y - r.top } : null;
        }
      } else if (settling) paint();
      if (visible) raf = requestAnimationFrame(tick);
    }
    const loop = () => { if (!raf && visible && t0 !== null && alive) raf = requestAnimationFrame(tick); };
    function finish() {
      if (done || t0 === null) return;
      done = true;
      paint();
    }

    live.current = {
      ready() {
        if (t0 !== null || !alive) return;
        measure();
        scene.dataset.ready = "yes";
        try { video.preload = "auto"; video.load(); } catch { /* no media here */ }
        t0 = performance.now();
        paint();
        if (window.scrollY > SKIP_AFTER) finish();
        loop();
      },
      refresh() { measure(); paintOrbit(true); },
      finish,
    };

    measure();
    stageRef.current?.setPose(rest);   // before the phone's first frame: it starts where it rests
    scene.dataset.screen = "off";
    scene.dataset.orbit = "inside";
    const onScroll = () => { if (!done && window.scrollY > SKIP_AFTER) finish(); };
    const onMove = (e: PointerEvent) => { pointer = { x: e.clientX, y: e.clientY }; };
    const onLeave = () => { pointer = null; };
    const ro = new ResizeObserver(() => {
      measure();
      if (!done) stageRef.current?.setPose(rest);
      if (t0 !== null) { if (!cardsGone) paint(); paintOrbit(true); }
      actor?.runner.settle();
    });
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
    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("pointermove", onMove);
    header.addEventListener("pointerleave", onLeave);
    loadOrbitEngine().then((e) => { if (!alive) return; engine = e; startActor(); }, fail);

    return () => {
      alive = false;
      live.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect(); seen.disconnect(); nearIO.disconnect(); farIO.disconnect();
      window.removeEventListener("scroll", onScroll);
      header.removeEventListener("pointermove", onMove);
      header.removeEventListener("pointerleave", onLeave);
      stopActor();
      video.pause();
    };
  }, [mode]);

  const swell = ORBIT_LOOPS.swell, S = ORBIT_HERO_STILL;
  return (
    <div ref={sceneRef} className={`hero-scene ${orbitAppFontVariables}`} data-mode={mode} data-product>
      {mode === "live" && (
        <>
          <PhoneStage ref={stageRef} className="hero-stage" pose={LAYOUT_POSE}
            onReady={() => live.current?.ready()} onStill={() => setMode("still")}
            screen={
              <video ref={videoRef} className="hero-screen" muted playsInline loop preload="none" aria-label={swell.alt}>
                <source src={swell.src.replace(/\.mp4$/, ".webm")} type="video/webm" />
                <source src={swell.src} type="video/mp4" />
              </video>
            } />
          <div ref={cardsRef} className="hero-cards" aria-hidden="true">
            {CARD_IDS.map((id) => <Card key={id} id={id} />)}
          </div>
          <div ref={orbitBoxRef} className="hero-orbit-box" aria-hidden="true" />
          {orbitFailed && (
            // eslint-disable-next-line @next/next/no-img-element -- his calm pose, when his engine can't load
            <img ref={calmRef} className="hero-orbit-still" src={ORBIT_POSES.calm.src} alt={ORBIT_POSES.calm.alt}
              width={ORBIT_POSES.calm.width} height={ORBIT_POSES.calm.height} decoding="async" />
          )}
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
