"use client";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
import { ORBIT_HERO_STILL, ORBIT_LOOPS, ORBIT_POSES } from "@/content/case-studies/orbit-media";
import { HERO_CARDS_DESKTOP, HERO_CARDS_PHONE, HERO_TIMES, heroFrame, type HeroCard, type HeroCardId, type HeroFrame, type PhoneNudge, type ScreenRect } from "./hero-timeline";
import { loadOrbitEngine, startOrbit, type MoveRunner, type OrbitEngine, type OrbitPlace } from "./orbit-engine";
import { PhoneStage, type PhoneStageHandle } from "./phone-stage";
import { DIST, GLASS, GLASS_LAYER, PHONE, projectGlass, screenMatrix, type PhonePose, type PhoneView } from "./phone3d";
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

/** The loop's frames (780 x 1688: the app at 2x). */
const LOOP_PX = { width: 780, height: 1688 };
/** A column of the loop that is Today's bare ground beside every piece (app x 4; the pieces start at 16.5): a piece's
    cover is painted from it, so the cover is the screen's own colour as this browser shows the loop. */
const GROUND_COL = 8;
/** Orbit behind the phone: how far in from its edge his centre sits (hidden, × his head's radius: his calm spheres
    circle out to 2.6, js/field.js CALM, so 3.6 keeps the farthest well inside), and how far out when he peeks (his
    head about 60 % past the edge). */
const HIDDEN_IN = 3.6, PEEK_OUT = 0.25;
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

/** A card: a picture of one of Today's pieces (scripts/capture/orbit-hero-pieces.mjs), the size of the rect it lands on,
    so on landing it is the piece on the screen, pixel for pixel. */
function Card({ id }: { id: HeroCardId }) {
  const r = rectOf(id);
  return (
    <div className="hero-card" data-id={id} data-only={id === "title" ? "desktop" : undefined} style={{ width: r.w, height: r.h }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a piece of the app, drawn in 3D by its parent's matrix */}
      <img src={`/case-studies/orbit/hero-pieces/${id}.webp`} alt="" draggable={false} decoding="async" />
    </div>
  );
}
const CARD_IDS: readonly HeroCardId[] = ["title", "class-card", "test-chip", "path-card"];

type Actor = { run: ReturnType<typeof startOrbit>; runner: MoveRunner; canvas: HTMLCanvasElement };

/**
 * Board frame 01, the hero (spec §4): the real app on the code-built phone. Pieces of its Today screen float around it,
 * get pushed in and land exactly where each sits on the screen, then fade into the loop. Orbit, live (the app's own
 * engine), waits behind the phone, peeks around its edge with his own glide and comes out with his own jump, beside it
 * (above it on phones). The glass around the app is filled from the loop's own edges, so the screen has no inner frame. Idle: the phone floats and leans to the pointer and his eyes follow it; a click, Enter or Space brings the
 * phone closer and Escape returns it. Scrolling on before the end shows the end. Reduced motion and no WebGL2: the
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

    // ---------- where everything is: the layout, the boxes, the phone's rest pose, Orbit's spots ----------
    let cards: readonly HeroCard[] = HERO_CARDS_DESKTOP, u = 1, unit = 300;
    let view: PhoneView = { width: 1, height: 1, distance: DIST }, stageAt = { x: 0, y: 0 }, boxAt = { x: 0, y: 0, w: 1, h: 1 };
    let rest: PhonePose = { yaw: -18, pitch: 8, roll: 0, x: 0, y: 0, scale: 1 };
    let out: { x: number; y: number; r: number } = LAYOUTS.desktop.out, layout: LayoutId = "desktop";
    // his three places: hidden behind the phone, peeking around its edge, out beside it. His runner moves him between
    // two spots, read again every frame: home is where he hides until he comes out, then where he rests; down, his peek.
    const place: Record<"hidden" | "peek" | "rest", OrbitPlace> = { hidden: { x: 0, y: 0, scale: 0.5 }, peek: { x: 0, y: 0, scale: 0.5 }, rest: { x: 0, y: 0, scale: 0.5 } };
    let phase: "hidden" | "peek" | "out" = "hidden";
    const spots = { get home() { return phase === "out" ? place.rest : place.hidden; }, get down() { return place.peek; } };
    const cardEls = new Map<string, HTMLElement>();
    cardsEl.querySelectorAll<HTMLElement>(".hero-card").forEach((el) => cardEls.set(el.dataset.id!, el));
    const app = GLASS_LAYER.app;
    const onBox = (p: { x: number; y: number }) => ({ x: p.x + stageAt.x - boxAt.x, y: p.y + stageAt.y - boxAt.y });
    const glassOnBox = (x: number, y: number) => onBox(projectGlass(rest, view, x, y));
    const appOnBox = (x: number, y: number) => glassOnBox(app.x + x, app.y + y);

    function measure() {
      const id: LayoutId = getComputedStyle(scene).getPropertyValue("--hero-layout").trim() === "phone" ? "phone" : "desktop";
      const L = LAYOUTS[id];
      cards = L.cards; out = L.out; layout = id;
      if (t0 === null) { covered.clear(); for (const c of cards) covered.add(c.id); }
      u = scene.clientWidth / (id === "phone" ? 390 : 1440) || 1;
      const st = scene.querySelector<HTMLElement>(".hero-stage");
      if (st) { view = { width: st.clientWidth || 1, height: st.clientHeight || 1, distance: DIST }; stageAt = { x: st.offsetLeft, y: st.offsetTop }; }
      boxAt = { x: orbitBox.offsetLeft, y: orbitBox.offsetTop, w: orbitBox.clientWidth || 1, h: orbitBox.clientHeight || 1 };
      rest = { yaw: L.phone.yaw, pitch: L.phone.pitch, roll: 0, scale: L.phone.scale * u, x: L.phone.x * u - (stageAt.x + view.width / 2), y: L.phone.y * u - (stageAt.y + view.height / 2) };
      // Orbit's places, on his canvas: resting beside the phone (the board's spot), and on the line from there to the
      // phone's body edge (its left side; its top on phones): just past it when he peeks, well behind it when hidden
      const short = Math.min(boxAt.w, boxAt.h), rH = out.r * u, size = rH / (HEAD * short);
      const R0 = { x: out.x * u - boxAt.x, y: out.y * u - boxAt.y };
      const k = GLASS_LAYER.scale, W = GLASS_LAYER.width, H = GLASS_LAYER.height;
      place.rest = { ...R0, scale: size };
      if (layout === "phone") {
        const b = ((PHONE.height - GLASS.height) / 2) * k, p0 = glassOnBox(0, -b), p1 = glassOnBox(W, -b);
        const edge = p0.y + (p1.y - p0.y) * ((R0.x - p0.x) / (p1.x - p0.x || 1));
        place.peek = { x: R0.x, y: edge - PEEK_OUT * rH, scale: size };
        place.hidden = { x: R0.x, y: edge + HIDDEN_IN * rH, scale: size };
      } else {
        const b = ((PHONE.width - GLASS.width) / 2) * k, p0 = glassOnBox(-b, 0), p1 = glassOnBox(-b, H);
        const edge = p0.x + (p1.x - p0.x) * ((R0.y - p0.y) / (p1.y - p0.y || 1));
        place.peek = { x: edge - PEEK_OUT * rH, y: R0.y, scale: size };
        place.hidden = { x: edge + HIDDEN_IN * rH, y: R0.y, scale: size };
      }
      const a = appOnBox(0, 422), b = appOnBox(390, 422);
      unit = Math.hypot(b.x - a.x, b.y - a.y) || 300;   // a move's size: the app's width here (in the app, its screen's short side)
      const calm = calmRef.current;
      if (calm) {
        const k = (out.r * u) / CALM_HEAD.r;
        Object.assign(calm.style, { left: `${out.x * u - CALM_HEAD.x * k}px`, top: `${out.y * u - CALM_HEAD.y * k}px`, width: `${ORBIT_POSES.calm.width * k}px` });
      }
    }

    // ---------- Orbit: the app's engine on a canvas of his own (under the phone), moved by the app's move runner ----------
    let engine: OrbitEngine | null = null, actor: Actor | null = null, near = false, gen = 0;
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
      // where his moves have him now: hidden (home), peeking (down), or out (home, now beside the phone). Already past
      // hiding (a late start, back from far down the page): a reduced runner simply puts him there.
      const runner = makeRunner(run, phase !== "hidden");
      if (phase === "peek") void runner.play("glide"); else runner.settle();
      actor = { run, runner, canvas };
      paintOrbit(true);
    }
    function stopActor() {
      if (!actor) return;
      gen++;
      actor.run.stop(); actor.canvas.remove(); actor = null;
    }
    /** His moves, on time: the peek (his glide, hidden to his peek), then out (his jump from the peek to beside the
        phone, then his Come closer). Late (the intro skipped, or the page came back to it): he is simply put there. */
    function moveOrbit(f: HeroFrame) {
      const late = done || t - (f.orbitMove === "out" ? HERO_TIMES.comeOutAt : HERO_TIMES.peekAt) > 0.35;
      if (f.orbitMove === "out" && phase !== "out") {
        phase = "out";
        const a = actor;
        if (!a) return;   // he isn't here yet: startActor puts him there when he is
        if (late) { a.runner = makeRunner(a.run, true); a.runner.settle(); return; }
        void a.runner.play("backOut").then((ok) => { if (ok && actor === a) void a.runner.play("closer"); });
      } else if (f.orbitMove === "peek" && phase === "hidden") {
        phase = "peek";
        const a = actor;
        if (!a) return;
        if (late) { a.runner = makeRunner(a.run, true); void a.runner.play("glide"); return; }
        void a.runner.play("glide");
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
    // ---------- the glass around the app: the loop's own edges, carried out to the glass's edge ----------
    // The app sits in the glass's safe area; around it, the glass must read as the same screen on every frame (Today's
    // navy, the class's near-black, the swell between). So each new frame of the loop paints its outermost rows and
    // columns, stretched, into the margin on a canvas under the app (requestVideoFrameCallback: only when a frame
    // changes, about 8 tiny draws). It is the browser's own decode of that frame, so the join is exact in every browser,
    // and it follows an edge that changes along its length.
    const fctx = fill?.getContext("2d") ?? null;
    if (fill) { fill.width = Math.round(GLASS_LAYER.width); fill.height = Math.round(GLASS_LAYER.height); }
    function paintFill() {
      if (!fctx || !fill || video.readyState < 2) return;
      const W = fill.width, H = fill.height, A = GLASS_LAYER.app;
      const vw = video.videoWidth || LOOP_PX.width, vh = video.videoHeight || LOOP_PX.height;
      // each band reaches 1 px under the app, so no seam shows between them and it
      const ax = A.x + 1, ay = A.y + 1, rx = A.x + A.width - 1, by = A.y + A.height - 1;
      const d = (sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => {
        if (dw > 0 && dh > 0) fctx.drawImage(video, sx, sy, sw, sh, dx, dy, dw, dh);
      };
      d(0, 0, vw, 1, A.x, 0, A.width, ay);                  // above: the top row (the status band's ground)
      d(0, vh - 1, vw, 1, A.x, by, A.width, H - by);        // below: the bottom row
      d(0, 0, 1, vh, 0, A.y, ax, A.height);                 // left: the first column
      d(vw - 1, 0, 1, vh, rx, A.y, W - rx, A.height);       // right: the last column
      d(0, 0, 1, 1, 0, 0, ax, ay); d(vw - 1, 0, 1, 1, rx, 0, W - rx, ay);
      d(0, vh - 1, 1, 1, 0, by, ax, H - by); d(vw - 1, vh - 1, 1, 1, rx, by, W - rx, H - by);
    }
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
    if (fctx && byFrame) vfc = fv.requestVideoFrameCallback!(onVideoFrame);
    /** without requestVideoFrameCallback: each animation frame in which the loop's time moved */
    function fillByTime() {
      if (byFrame || !fctx || !screenOn) return;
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
      // his calm picture (no engine): beside the phone once he would be out
      if (calmRef.current) calmRef.current.style.opacity = f.orbitMove === "out" ? "1" : "0";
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
          // its piece on the screen shows from its landing (the card, still whole, lies exactly over it)
          if (c.landed && covered.delete(c.id)) paintCovers();
        }
        // gone once all have landed and faded (before they appear they are at 0 too)
        if ((done || t >= HERO_TIMES.snapEnd) && f.cards.every((c) => c.opacity === 0)) { cardsGone = true; cardsEl.hidden = true; }
      }
      setScreen(f.screenOn);
      if (f.orbitMove !== phase) moveOrbit(f);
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
      const settling = !cardsGone || !screenOn || orbitState !== "outside" || shown < 1 || phase !== "out";
      if (done) {
        idleT += dt;
        const pose = idlePose(dt);
        stageRef.current?.setPose(pose);
        if (settling) paint(pose);
      } else if (settling) paint();
      // his eyes, from his peek on: on the pointer, or (none) on the visitor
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
    scene.dataset.orbit = "behind";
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
          {/* Orbit first: under the phone, whose body covers him until he peeks around its edge */}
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
                  <source src={swell.src.replace(/\.mp4$/, ".webm")} type="video/webm" />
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
