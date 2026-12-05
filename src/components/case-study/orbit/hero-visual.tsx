"use client";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import rects from "../../../../public/case-studies/orbit/loops/swell.rects.json";
import { AV1_LEVEL, ORBIT_HERO_STILL, ORBIT_LOOPS, ORBIT_POSES, av1Type } from "@/content/case-studies/orbit-media";
import { HERO_CARDS_DESKTOP, HERO_CARDS_PHONE, HERO_TIMES, glassFillGrid, heroFrame, type HeroCard, type HeroCardId, type HeroFrame, type ScreenRect } from "./hero-timeline";
import { introPose, lerpPose, turnEnd } from "./hero-turn";
import { HEAD, idlePose as idlePoseAt, inFront, moodAt, orbitGeometry, tripAt, tripFrom, type OrbitGeometry, type OrbitSpot, type StageLayout, type Trip } from "./hero-orbit";
import { loadOrbitEngine, startOrbit, type MoveRunner, type OrbitEngine, type OrbitPlace } from "./orbit-engine";
import { PhoneStage, type PhoneStageHandle } from "./phone-stage";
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

/** The loop's frames (780 x 1688: the app at 2x). */
const LOOP_PX = { width: 780, height: 1688 };
/** The glass's margins: how far (app px) what touches the app's edge carries out before it is the screen's ground. */
const FILL_FADE = 6;
/** A column of the loop that is Today's bare ground beside every piece (app x 4; the pieces start at 16.5): a piece's
    cover is painted from it, so the cover is the screen's own colour as this browser shows the loop. */
const GROUND_COL = 8;
/** calm.png: his head's centre and radius in the picture's px (the moods' shared box, ORBIT_POSES). */
const CALM_HEAD = { x: 231, y: 214, r: 86 };
/** px scrolled before the intro gives way to its end */
const SKIP_AFTER = 24;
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

type Actor = { run: ReturnType<typeof startOrbit>; runner: MoveRunner; canvas: HTMLCanvasElement };

/**
 * Board frame 01, the hero (spec §4): the real app on the code-built phone. Pieces of its Today screen float around it,
 * get pushed in and land exactly where each sits on the screen, then fade into the loop. Orbit, live (the app's own
 * engine), waits behind the phone, peeks around its edge with his own glide, then swings out and around the phone and
 * comes to rest in front of it, over its edge (hero-orbit.ts), his moods melting from Search to Combo to Proud to Calm.
 * The glass around the app takes the loop's own edge colour, softly, so the screen has no inner frame. Idle: the phone
 * floats and leans to the pointer and his eyes follow it; a click, Enter or Space brings the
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

    // ---------- where everything is: the layout, the boxes, the phone's rest pose, Orbit's places and trip ----------
    let cards: readonly HeroCard[] = HERO_CARDS_DESKTOP, u = 1, unit = 300, layout: LayoutId = "desktop";
    let view: PhoneView = { width: 1, height: 1, distance: DIST }, shortSide = 1;
    let rest: PhonePose = { yaw: -18, pitch: 8, roll: 0, x: 0, y: 0, scale: 1 };
    let geo: OrbitGeometry | null = null;
    // his runner (his own glide) takes him from hidden behind the phone (home) to his peek (down); from there the
    // hero carries him: around the phone on his trip, then at rest in front of it
    const place: Record<"hidden" | "peek", OrbitPlace> = { hidden: { x: 0, y: 0, scale: 0.5 }, peek: { x: 0, y: 0, scale: 0.5 } };
    let phase: HeroFrame["orbitMove"] = "hidden";
    const spots = { get home() { return place.hidden; }, get down() { return place.peek; } };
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
      rest = geo.rest; view = geo.view; unit = geo.unit; shortSide = Math.min(box.w, box.h);
      place.hidden = geo.place(geo.hidden); place.peek = geo.place(geo.peek);
      trip = null; atRest = NaN;   // his trip starts again from his peek here; his rest is placed again
      // at rest already (a resize): he eases to his new spot instead of jumping there
      moving = shownAt ? { from: shownAt, at: performance.now() } : null;
      const calm = calmRef.current;
      if (calm) {
        const e = geo.end, k = e.r / CALM_HEAD.r;
        Object.assign(calm.style, { left: `${box.x + e.x - CALM_HEAD.x * k}px`, top: `${box.y + e.y - CALM_HEAD.y * k}px`, width: `${ORBIT_POSES.calm.width * k}px` });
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
      // where his moves have him now: hidden (home), or peeking (down). Already past his peek (a late start, back from
      // far down the page): the hero carries him from here, and no runner frame draws him.
      const runner = makeRunner(run, phase !== "hidden");
      actor = { run, runner, canvas };
      mood = "calm"; atRest = NaN;
      if (phase === "peek") void runner.play("glide");
      else if (phase === "hidden") runner.settle();
      else gen++;
      driveOrbit();
      paintOrbit(true);
    }
    function stopActor() {
      if (!actor) return;
      gen++;
      actor.run.stop(); actor.canvas.remove(); actor = null;
    }
    /** His peek (his own glide, hidden to his peek), on time; late (the intro skipped, or the page came back to it), he
        is simply put there. From his trip on, the hero carries him (driveOrbit) and his runner draws nothing. */
    function moveOrbit(f: HeroFrame) {
      const from = phase;
      phase = f.orbitMove;
      const a = actor;
      if (!a) return;   // he isn't here yet: startActor puts him where he belongs when he is
      if (phase === "peek" && from === "hidden") {
        if (done || t - HERO_TIMES.peekAt > 0.35) a.runner = makeRunner(a.run, true);
        void a.runner.play("glide");
      } else if ((phase === "trip" || phase === "rest") && (from === "hidden" || from === "peek")) {
        // after his peek, his trip starts where his glide has him (it has settled by now), so nothing jumps, and swaps
        // where that path is clear of the phone. No frame while he peeked (from hidden): the planned trip, whose swap
        // is clear (he is still covered by the phone until it).
        const n = a.runner.now;
        trip = n && phase === "trip" && from === "peek" && geo ? tripFrom(geo.trip, { x: n.x, y: n.y, r: n.scale * HEAD * shortSide }, geo.body) : null;
        gen++;
      }
    }
    /** Where the hero carries him, each frame: on his trip, then at rest in front (where the phone has come closer, if
        it has); his layer (in front of the phone from the swap on: the swap is where nothing of him overlaps it); his
        mood (melting from one to the next, the engine's own blend). */
    let trip: Trip | null = null, atRest = NaN, front = false, mood = "calm";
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
      if (!geo) return;
      const tc = done ? HERO_TIMES.end : t, T = trip ?? geo.trip;
      const nowFront = phase === "rest" || (phase === "trip" && inFront(T, tc));
      if (nowFront !== front) {
        front = nowFront;
        orbitBox.style.zIndex = front ? "3" : "";
      }
      const a = actor;
      if (!a) return;
      // his moods on the intro's clock, then the idle's (a late swap puts Calm a blend after Proud, past the intro's end)
      const m = moodAt(done ? HERO_TIMES.end + idleT : tc, T.swapAt);
      if (m !== mood) { mood = m; a.run.orbit.setMood(m); }
      if (phase === "trip") {
        a.run.orbit.setPlace(geo.place(tripAt(T, tc)));
      } else if (phase === "rest") {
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
    // ---------- the glass around the app: the screen's own ground, with what touches the app's edge fading into it ----------
    // The app sits in the glass's safe area; around it, the glass must read as the same screen on every frame and never
    // show a line. On each new frame of the loop (requestVideoFrameCallback):
    //  - the frame is averaged down to cells of ~16 app px (five half-size draws: each a 2x2 average);
    //  - the screen's ground is the darkest cell (a per-channel min, folded on the GPU with "darken": no read-back), as
    //    everything the app puts on its ground (cards, words, Orbit, the swell's wave) is lighter than it;
    //  - the margins are that ground, and the edge cells, carried out, fade into it within FILL_FADE app px of the app.
    // On Today and in the class the edges are the ground, so the glass is exactly the screen's colour (the browser's own
    // decode). What crosses the edge (the wave, Orbit's hop) eases off softly instead of being smeared across the margin.
    // About 25 small draws a frame, all inside one work canvas: kept large so the browser holds it on the GPU (small
    // canvases stay in software, and drawing a GPU canvas into one forces a read-back each frame).
    const fctx = fill?.getContext("2d") ?? null;
    if (fill) { fill.width = Math.round(GLASS_LAYER.width); fill.height = Math.round(GLASS_LAYER.height); }
    const FG = glassFillGrid(GLASS_LAYER, LOOP_PX);
    const canvasOf = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    // the work canvas's regions: the first half on the left, the smaller halves and the grid stacked beside it, 4 px apart
    // (every halving is exact, so a smooth draw samples only its own region)
    const GAP = 4;
    type Box = { x: number; y: number; w: number; h: number };
    const steps: Box[] = [];
    let wy = 0;
    FG.steps.forEach((st, i) => {
      if (i === 0) { steps.push({ x: 0, y: 0, ...st }); return; }
      steps.push({ x: FG.steps[0].w + GAP, y: wy, ...st }); wy += st.h + GAP;
    });
    const gridBox: Box = { x: FG.steps[0].w + GAP, y: wy + GAP, w: FG.grid.w, h: FG.grid.h };
    const cellBox = steps[steps.length - 1];
    const work = fctx ? canvasOf(
      FG.steps[0].w + GAP + Math.max(FG.steps[1]?.w ?? 0, FG.grid.w) + GAP,
      Math.max(FG.steps[0].h, gridBox.y + gridBox.h + GAP),
    ) : null;
    const wctx = work?.getContext("2d") ?? null;
    // the fade: opaque on the app, falling to nothing FILL_FADE px out (sides: linear; corners: round)
    const mask = fctx && fill ? canvasOf(fill.width, fill.height) : null;
    const mctx = mask?.getContext("2d") ?? null;
    if (mctx && fill) {
      const k = fill.width / GLASS_LAYER.width, A = GLASS_LAYER.app, F = FILL_FADE * k;
      const x0 = A.x * k, y0 = A.y * k, x1 = (A.x + A.width) * k, y1 = (A.y + A.height) * k;
      mctx.fillStyle = "#000"; mctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      const side = (gx0: number, gy0: number, gx1: number, gy1: number, rx: number, ry: number, rw: number, rh: number) => {
        const g = mctx.createLinearGradient(gx0, gy0, gx1, gy1); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
        mctx.fillStyle = g; mctx.fillRect(rx, ry, rw, rh);
      };
      side(x0, 0, x0 - F, 0, x0 - F, y0, F, y1 - y0); side(x1, 0, x1 + F, 0, x1, y0, F, y1 - y0);
      side(0, y0, 0, y0 - F, x0, y0 - F, x1 - x0, F); side(0, y1, 0, y1 + F, x0, y1, x1 - x0, F);
      for (const [cx, cy, sx, sy] of [[x0, y0, -1, -1], [x1, y0, 1, -1], [x0, y1, -1, 1], [x1, y1, 1, 1]] as const) {
        const g = mctx.createRadialGradient(cx, cy, 0, cx, cy, F); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
        mctx.fillStyle = g; mctx.fillRect(sx < 0 ? cx - F : cx, sy < 0 ? cy - F : cy, F, F);
      }
    }
    function paintFill() {
      if (!fctx || !fill || !wctx || !work || !mask || video.readyState < 2) return;
      // the loop is opaque, so every draw below simply replaces what was there
      wctx.globalCompositeOperation = "source-over";
      wctx.imageSmoothingEnabled = true; wctx.imageSmoothingQuality = "low";   // bilinear at half size: a 2x2 average
      const v0 = steps[0];
      wctx.drawImage(video, 0, 0, video.videoWidth || LOOP_PX.width, video.videoHeight || LOOP_PX.height, v0.x, v0.y, v0.w, v0.h);
      for (let i = 1; i < steps.length; i++) {
        const a = steps[i - 1], b = steps[i];
        wctx.drawImage(work, a.x, a.y, a.w, a.h, b.x, b.y, b.w, b.h);
      }
      // the edge cells, carried out past the glass
      const c = cellBox, { left: L, top: T, right: R, bottom: B } = FG.pad, G = gridBox;
      wctx.imageSmoothingEnabled = false;
      wctx.drawImage(work, c.x, c.y, c.w, c.h, G.x + L, G.y + T, c.w, c.h);
      wctx.drawImage(work, G.x + L, G.y + T, 1, c.h, G.x, G.y + T, L, c.h);                       // the first column, left
      wctx.drawImage(work, G.x + L + c.w - 1, G.y + T, 1, c.h, G.x + L + c.w, G.y + T, R, c.h);   // the last, right
      wctx.drawImage(work, G.x, G.y + T, G.w, 1, G.x, G.y, G.w, T);                               // the top row, up
      wctx.drawImage(work, G.x, G.y + T + c.h - 1, G.w, 1, G.x, G.y + T + c.h, G.w, B);           // the bottom row, down
      // the ground: the darkest cell, folded to the cells' first by halving shifts (left, then up)
      wctx.globalCompositeOperation = "darken";
      for (let d = 1; d < c.w; d *= 2) wctx.drawImage(work, c.x + d, c.y, c.w - d, c.h, c.x, c.y, c.w - d, c.h);
      for (let d = 1; d < c.h; d *= 2) wctx.drawImage(work, c.x, c.y + d, 1, c.h - d, c.x, c.y, 1, c.h - d);
      wctx.globalCompositeOperation = "source-over";
      // drawn up smoothly, kept only near the app, over the ground
      const kx = fill.width / GLASS_LAYER.width, ky = fill.height / GLASS_LAYER.height;
      fctx.imageSmoothingEnabled = true; fctx.imageSmoothingQuality = "high";
      fctx.globalCompositeOperation = "copy";
      fctx.drawImage(work, G.x, G.y, G.w, G.h, FG.at.x * kx, FG.at.y * ky, G.w * FG.cw * kx, G.h * FG.ch * ky);
      fctx.globalCompositeOperation = "destination-in"; fctx.drawImage(mask, 0, 0);
      fctx.imageSmoothingEnabled = false;
      fctx.globalCompositeOperation = "destination-over"; fctx.drawImage(work, c.x, c.y, 1, 1, 0, 0, fill.width, fill.height);
      fctx.globalCompositeOperation = "source-over";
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
        if (window.scrollY > SKIP_AFTER) finish();
        loop();
      },
      refresh() { measure(); paintOrbit(true); driveOrbit(); },
      finish,
    };

    measure();
    stageRef.current?.setPose(introAt(0));   // before the phone's first frame: it starts with its back to us
    scene.dataset.screen = "off";
    scene.dataset.orbit = "behind";
    const onScroll = () => { if (!done && window.scrollY > SKIP_AFTER) finish(); };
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
      actor?.runner.settle();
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
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    header.addEventListener("pointermove", onMove);
    header.addEventListener("pointerleave", onLeave);
    loadOrbitEngine().then((e) => { if (!alive) return; engine = e; startActor(); }, fail);

    return () => {
      alive = false;
      live.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect(); seen.disconnect(); nearIO.disconnect(); farIO.disconnect();
      window.removeEventListener("scroll", onScroll);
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
          {/* Orbit first: under the phone, whose body covers him until he peeks around its edge; he comes to the top
              layer (z-index) halfway around his trip, where nothing of him overlaps the phone */}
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
