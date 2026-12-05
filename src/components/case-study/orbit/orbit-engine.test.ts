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
const raf = (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; };
beforeEach(() => {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", raf);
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
  it("runs Orbit's frames until stopped, then his loop ends without throwing", async () => {
    const e = await loadOrbitEngine(APP);
    const run = startOrbit(e, { canvas: fakeCanvas(), reduceMotion: false });
    expect(run.orbit.mood).toBe("calm");
    let drawn = 0;
    run.orbit.on("frame", () => { drawn++; });
    for (let i = 1; i <= 3; i++) expect(nextFrame(i * 16)).toBe("ran");
    expect(drawn).toBe(3);
    expect(frames).toHaveLength(1);              // he always asks for his next frame
    run.stop();
    expect(nextFrame(64)).toBe("ran");            // the frame already asked for passes quietly: no throw, no error event
    expect(drawn).toBe(3);                        // he isn't drawn again
    expect(frames).toHaveLength(0);               // and nothing is asked for after it
    run.stop();                                   // twice is harmless
    expect(globalThis.requestAnimationFrame).toBe(raf);   // the page's own requestAnimationFrame, untouched
  });

  it("his stop never reaches a window error listener registered before him (Next's dev overlay is one)", async () => {
    const seen: unknown[] = [];
    const earlier = (ev: ErrorEvent) => seen.push(ev.error);   // as next-devtools' handleGlobalErrors: bubble, at boot
    window.addEventListener("error", earlier);
    try {
      const e = await loadOrbitEngine(APP);
      const a = startOrbit(e, { canvas: fakeCanvas(), reduceMotion: false });
      const b = startOrbit(e, { canvas: fakeCanvas(), reduceMotion: false });
      expect(nextFrame(16)).toBe("ran");
      expect(nextFrame(16)).toBe("ran");
      a.stop(); b.stop();
      expect(nextFrame(32)).toBe("ran");
      expect(nextFrame(32)).toBe("ran");
      expect(frames).toHaveLength(0);
      expect(seen).toEqual([]);
      // anyone else's error still reaches it
      const other = new Error("not his");
      window.dispatchEvent(new ErrorEvent("error", { error: other, cancelable: true }));
      expect(seen).toEqual([other]);
    } finally {
      window.removeEventListener("error", earlier);
    }
  });

  it("through the hero's moods (Search, Combo, Proud, Calm) he never shows a line: nothing written to the page or his canvas", async () => {
    const e = await loadOrbitEngine(APP);
    const canvas = fakeCanvas(), ctx = canvas.getContext("2d") as unknown as Record<string, unknown>;
    const written: string[] = [];
    ctx.fillText = (t: string) => { written.push(t); };
    ctx.strokeText = (t: string) => { written.push(t); };
    const before = document.body.innerHTML;
    const run = startOrbit(e, { canvas, reduceMotion: false });
    let now = 0;
    for (const m of ["search", "combo", "proud", "calm"]) {
      run.orbit.setMood(m);
      for (let i = 0; i < 30; i++) { now += 16; nextFrame(now); }
    }
    expect(written).toEqual([]);
    expect(document.body.innerHTML).toBe(before);
    run.stop();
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
