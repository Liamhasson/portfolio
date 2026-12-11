/**
 * Orbit himself: the app's own engine (js/orbit.js), moves (js/move-runner.js) and settings (js/settings.js), loaded at run
 * time from the snapshot in public/case-studies/orbit/app (spec §7; never modified, never bundled), so he looks and moves
 * exactly as in the app.
 */

export type OrbitPlace = { x: number; y: number; scale: number };

/** What the page uses of createOrbit's object (js/orbit.js). */
export interface Orbit {
  readonly mood: string;
  setMood(m: string): void;
  /** his centre in canvas CSS px, and his size as a multiple of the canvas's short side (null: round 1, the centre) */
  setPlace(p: OrbitPlace | null): void;
  /** look: a point he looks at, in canvas CSS px (the visitor's pointer), or null */
  pose: { look: { x: number; y: number } | null; [k: string]: unknown };
  on(evt: "land" | "mood" | "frame", fn: (data: unknown) => void): () => void;
}
export type OrbitSettings = Record<string, boolean | number | undefined>;
export type CreateOrbit = (o: { canvas: HTMLCanvasElement; lineEl: HTMLElement | null; settings: OrbitSettings; reduceMotion?: boolean }) => Orbit;

/** js/move-runner.js: plays his moves (Jump in, Back out, Come closer, Glide) between two spots, frame by frame. */
export interface MoveRunner {
  play(id: "jumpIn" | "backOut" | "closer" | "glide"): Promise<boolean>;
  refit(): void;
  settle(): void;
  readonly where: "home" | "down";
  readonly moving: boolean;
  /** where he was last drawn (null before his first frame) */
  readonly now: OrbitPlace | null;
}
export type CreateMoveRunner = (o: {
  show: (p: OrbitPlace) => void; spotOf: (w: "home" | "down") => OrbitPlace; unit: () => number; reduce?: boolean;
}) => MoveRunner;

export type OrbitEngine = { createOrbit: CreateOrbit; MOODS: string[]; createMoveRunner: CreateMoveRunner; DEFAULTS: Readonly<OrbitSettings> };

/** The engine, his moves and his settings, from the snapshot's own files (the browser loads them; the bundler never sees them). */
export async function loadOrbitEngine(base = "/case-studies/orbit/app"): Promise<OrbitEngine> {
  const [orbit, moves, settings] = await Promise.all([
    import(/* webpackIgnore: true */ /* @vite-ignore */ `${base}/js/orbit.js`),
    import(/* webpackIgnore: true */ /* @vite-ignore */ `${base}/js/move-runner.js`),
    import(/* webpackIgnore: true */ /* @vite-ignore */ `${base}/js/settings.js`),
  ]);
  return { createOrbit: orbit.createOrbit, MOODS: orbit.MOODS, createMoveRunner: moves.createMoveRunner, DEFAULTS: settings.DEFAULTS };
}

/**
 * Orbit on `canvas`, with the app's own settings (the defaults everyone gets; no line: the page has no words of his).
 * `stop()`: the engine has no off switch. Each frame ends by asking for the next one through the global
 * requestAnimationFrame, so leaving the page would leave him running. So his frames pass through a gate of ours: while
 * the engine's own code runs (createOrbit, then each of his frames), the global requestAnimationFrame is ours for that
 * moment only. It hands the request to the page's own and wraps his callback. Once stopped, the wrapped frame simply
 * doesn't run him, so his loop ends cleanly: nothing throws and no error event fires. (An earlier version threw from
 * his settings and cancelled the error, but Next's dev overlay listens on window first and showed every stop.)
 */
export function startOrbit(engine: OrbitEngine, { canvas, reduceMotion }: { canvas: HTMLCanvasElement; reduceMotion: boolean }) {
  let stopped = false;
  const settings: OrbitSettings = { ...engine.DEFAULTS, cycle: false, interactive: !reduceMotion, eyes: true };
  const g = globalThis as typeof globalThis & { requestAnimationFrame: typeof requestAnimationFrame };
  // run the engine's own code with our requestAnimationFrame in place, then put the page's back
  const inside = <T,>(fn: () => T): T => {
    const page = g.requestAnimationFrame;
    const gated: typeof requestAnimationFrame = (cb) => page.call(g, (now) => { if (!stopped) inside(() => cb(now)); });
    g.requestAnimationFrame = gated;
    try { return fn(); } finally { g.requestAnimationFrame = page; }
  };
  const orbit = inside(() => engine.createOrbit({ canvas, lineEl: null, settings, reduceMotion }));
  return {
    orbit,
    settings,
    stop() { stopped = true; },
  };
}
