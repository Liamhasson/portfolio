import { act, cleanup, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Media } from "@/lib/case-studies/types";

const phone = vi.hoisted(() => ({
  lost: [] as (() => void)[],
  setPose: vi.fn(), setSize: vi.fn(), render: vi.fn(), dispose: vi.fn(),
  /** what prepare() returns (the light and the shaders being readied); resolved unless a test holds it */
  prepared: Promise.resolve() as Promise<void>,
}));

vi.mock("./phone3d", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./phone3d")>()),
  hasWebGL2: vi.fn(() => true),
  createPhone: vi.fn(() => ({
    setPose: phone.setPose, setSize: phone.setSize, render: phone.render, dispose: phone.dispose, prepare: () => phone.prepared,
    onContextLost: (cb: () => void) => { phone.lost.push(cb); },
  })),
}));

import { PhoneStage } from "./phone-stage";
import { createPhone, hasWebGL2, REST_POSE } from "./phone3d";

const STILL: Media = { src: "/case-studies/orbit/peek.jpg", alt: "The phone on the Today screen, Orbit calm beside it.", width: 1456, height: 1120 };

let reduce = false;
/** Where the stage is: "in" view, "near" it (inside the build margin), or "far" (outside the dispose margin too). */
let where: "in" | "near" | "far" = "in";
const observers: { margin: string; fire(on: boolean): void }[] = [];
const inView = (margin: string) => where === "in" || (where === "near" && margin !== "0px");
/** Scroll the stage to `w`: every live observer reports what it sees from there. */
const scrollTo = (w: typeof where) => { where = w; act(() => observers.forEach((o) => o.fire(inView(o.margin)))); };

beforeEach(() => {
  where = "in";
  reduce = false;
  phone.lost.length = 0;
  phone.prepared = Promise.resolve();
  vi.clearAllMocks();
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
  observers.length = 0;
  vi.stubGlobal("IntersectionObserver", class {
    margin: string; target: Element | null = null; live = true;
    constructor(private cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) { this.margin = opts?.rootMargin ?? "0px"; observers.push(this); }
    observe(el: Element) { this.target = el; this.fire(inView(this.margin)); }
    fire(on: boolean) { if (this.live) this.cb([{ isIntersecting: on, target: this.target } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
    disconnect() { this.live = false; }
    unobserve() {}
  });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { cb(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => null);   // jsdom has no WebGL
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const stage = (onReady?: () => void, extra: Partial<ComponentProps<typeof PhoneStage>> = {}) =>
  render(<PhoneStage pose={REST_POSE} still={STILL} onReady={onReady} screen={<video aria-label="Orbit's Today screen" />} {...extra} />);
const canvasOf = (call: number) => vi.mocked(createPhone).mock.calls[call][0];

describe("PhoneStage", () => {
  it("shows the still under reduced motion", () => {
    reduce = true;
    const { container } = stage();
    expect(screen.getByAltText(STILL.alt)).toBeVisible();
    expect(container.querySelector("canvas")).toBeNull();
    expect(createPhone).not.toHaveBeenCalled();
  });

  it("shows the still without WebGL2", () => {
    vi.mocked(hasWebGL2).mockReturnValueOnce(false);
    const { container } = stage();
    expect(screen.getByAltText(STILL.alt)).toBeVisible();
    expect(container.querySelector("canvas")).toBeNull();
    expect(createPhone).not.toHaveBeenCalled();
  });

  it("builds one phone, renders it in view, then shows the 3D phone and its screen", async () => {
    const onReady = vi.fn();
    const { container } = stage(onReady);
    await act(async () => {});
    expect(createPhone).toHaveBeenCalledTimes(1);
    expect(phone.render).toHaveBeenCalled();
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(container.querySelector("canvas")).toBeVisible();
    expect(screen.getByAltText(STILL.alt)).not.toBeVisible();
    expect(screen.getByLabelText("Orbit's Today screen")).toBeInTheDocument();
    expect(container.querySelector<HTMLElement>(".phone-glass")!.style.transform).toMatch(/^matrix3d\(/);
    expect(container.querySelector(".phone-status")).toBeInTheDocument();
  });

  it("falls back to the still when the context is lost", () => {
    const { container } = stage();
    expect(screen.getByAltText(STILL.alt)).not.toBeVisible();
    act(() => phone.lost.forEach((cb) => cb()));
    expect(screen.getByAltText(STILL.alt)).toBeVisible();
    expect(container.querySelector("canvas")).toBeNull();
    expect(phone.dispose).toHaveBeenCalled();
  });

  it("builds its phone only near the viewport and disposes it when far, on a fresh canvas each time", async () => {
    where = "far";
    const { container } = stage();
    expect(createPhone).not.toHaveBeenCalled();
    scrollTo("near");
    expect(createPhone).toHaveBeenCalledTimes(1);
    expect(container.contains(canvasOf(0))).toBe(true);
    scrollTo("far");
    expect(phone.dispose).toHaveBeenCalledTimes(1);
    expect(container.contains(canvasOf(0))).toBe(false);
    scrollTo("in");
    await act(async () => {});
    expect(createPhone).toHaveBeenCalledTimes(2);
    expect(canvasOf(1)).not.toBe(canvasOf(0));
    expect(container.querySelectorAll("canvas")).toHaveLength(1);
    expect(phone.render).toHaveBeenCalled();
  });

  it("draws only once the phone has readied its light and shaders (a step of their own, not the build's)", async () => {
    let done!: () => void;
    phone.prepared = new Promise<void>((r) => { done = r; });
    const onReady = vi.fn();
    stage(onReady);
    expect(createPhone).toHaveBeenCalledTimes(1);
    expect(phone.render).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
    await act(async () => { done(); });
    expect(phone.render).toHaveBeenCalled();
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("never draws a phone that was let go before it was ready", async () => {
    let done!: () => void;
    phone.prepared = new Promise<void>((r) => { done = r; });
    stage();
    scrollTo("far");
    await act(async () => { done(); });
    expect(phone.render).not.toHaveBeenCalled();
  });

  it("force-loses its WebGL context when it lets the phone go (WEBGL_lose_context)", () => {
    const loseContext = vi.fn();
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(
      (() => ({ getExtension: (n: string) => (n === "WEBGL_lose_context" ? { loseContext } : null) })) as unknown as typeof HTMLCanvasElement.prototype.getContext);
    const { unmount } = stage();
    unmount();
    expect(phone.dispose).toHaveBeenCalledTimes(1);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });

  it("sizes the phone from the stage's layout box", () => {
    const box = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(640);
    const boxH = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(1100);
    stage();
    expect(phone.setSize).toHaveBeenLastCalledWith(640, 1100);
    box.mockRestore(); boxH.mockRestore();
  });

  it("tells its owner when it shows the still", () => {
    reduce = true;
    const onStill = vi.fn();
    stage(undefined, { onStill });
    expect(onStill).toHaveBeenCalledTimes(1);
  });

  it("loads the still at once when it is the first view's picture", () => {
    reduce = true;
    stage(undefined, { priority: true });
    const img = screen.getByAltText(STILL.alt);
    expect(img).not.toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("fetchpriority", "high");
  });

  it("reports the pose it holds, for whoever takes the phone over", () => {
    const ref = { current: null as null | { setPose(p: typeof REST_POSE): void; pose(): typeof REST_POSE } };
    stage(undefined, { ref });
    const p = { ...REST_POSE, yaw: -18, pitch: 8, x: 40 };
    act(() => ref.current!.setPose(p));
    expect(ref.current!.pose()).toEqual(p);
  });
});
