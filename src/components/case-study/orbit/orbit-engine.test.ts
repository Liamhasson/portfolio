import { pathToFileURL } from "node:url";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadOrbitEngine, startOrbit } from "./orbit-engine";

// the app snapshot itself (never modified), loaded the way the page loads it: by URL, at run time
const APP = pathToFileURL(path.resolve(__dirname, "../../../../public/case-studies/orbit/app")).href;

/** A canvas the engine can draw on in node: every 2D call is a no-op. */
function fakeCanvas() {
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (o, k) => (k in o ? o[k as string] : () => {}),
    set: (o, k, v) => { o[k as string] = v; return true; },
  });
  return {
    width: 0, height: 0,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 500, right: 600, bottom: 500, x: 0, y: 0 }),
    addEventListener() {}, removeEventListener() {},
  } as unknown as HTMLCanvasElement;
}

let frames: FrameRequestCallback[] = [];
beforeEach(() => {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} unobserve() {} });
});
afterEach(() => vi.unstubAllGlobals());

/** Run the next frame as the browser would: an exception in it is reported as the window's `error` event. */
function nextFrame(now: number) {
  const cb = frames.shift();
  if (!cb) return null;
  try { cb(now); return "ran"; } catch (error) {
    const ev = new ErrorEvent("error", { error, cancelable: true });
    window.dispatchEvent(ev);
    return ev.defaultPrevented ? "silent" : "reported";
  }
}

describe("loadOrbitEngine", () => {
  it("loads the app's own engine, moves and settings from the snapshot", async () => {
    const e = await loadOrbitEngine(APP);
    expect(e.MOODS).toHaveLength(12);
    expect(e.MOODS[0]).toBe("calm");
    expect(typeof e.createOrbit).toBe("function");
    expect(typeof e.createMoveRunner).toBe("function");
    expect(e.DEFAULTS.eyes).toBe(true);
  });
});

describe("startOrbit", () => {
  it("runs Orbit's frames until stopped, then his loop ends without an error showing", async () => {
    const e = await loadOrbitEngine(APP);
    const run = startOrbit(e, { canvas: fakeCanvas(), reduceMotion: false });
    expect(run.orbit.mood).toBe("calm");
    for (let i = 1; i <= 3; i++) expect(nextFrame(i * 16)).toBe("ran");
    expect(frames).toHaveLength(1);              // he always asks for his next frame
    run.stop();
    expect(nextFrame(64)).toBe("silent");         // the frame after stop ends his loop, unreported
    expect(frames).toHaveLength(0);               // and nothing is asked for after it
    run.stop();                                   // twice is harmless
  });

  it("gives him the app's own settings, with no line to say (the page has no words of his)", async () => {
    const e = await loadOrbitEngine(APP);
    const run = startOrbit(e, { canvas: fakeCanvas(), reduceMotion: false });
    expect(run.settings.field).toBe(true);
    expect(run.settings.eyes).toBe(true);
    expect(run.settings.cycle).toBe(false);
    run.stop();
  });
});
