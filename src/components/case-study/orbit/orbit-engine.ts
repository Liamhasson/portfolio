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

/** Ends a stopped Orbit's frame loop (see startOrbit). */
class OrbitStopped extends Error {
  constructor() { super("Orbit stopped"); this.name = "OrbitStopped"; }
}

/**
 * Orbit on `canvas`, with the app's own settings (the defaults everyone gets; no line: the page has no words of his).
 * `stop()`: the engine has no off switch (its frame asks for the next one, always), so leaving the page would leave him
 * running. Its frame reads `settings.timeScale` first, so after stop() that read throws: his next frame ends there and
 * asks for no other. The browser would report that throw as an error; it is ours, so it is cancelled (the window's
 * error event, prevented), and nothing shows.
 */
export function startOrbit(engine: OrbitEngine, { canvas, reduceMotion }: { canvas: HTMLCanvasElement; reduceMotion: boolean }) {
  let stopped = false;
  const settings: OrbitSettings = { ...engine.DEFAULTS, cycle: false, interactive: !reduceMotion, eyes: true };
  Object.defineProperty(settings, "timeScale", {
    enumerable: false,
    get() { if (stopped) throw new OrbitStopped(); return 1; },
  });
  const orbit = engine.createOrbit({ canvas, lineEl: null, settings, reduceMotion });
  const swallow = (e: ErrorEvent) => {
    if (!(e.error instanceof OrbitStopped)) return;
    e.preventDefault();
    window.removeEventListener("error", swallow);
  };
  return {
    orbit,
    settings,
    stop() {
      if (stopped) return;
      stopped = true;
      window.addEventListener("error", swallow);
    },
  };
}
