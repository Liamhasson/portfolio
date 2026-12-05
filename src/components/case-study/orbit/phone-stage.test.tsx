import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Media } from "@/lib/case-studies/types";

const phone = vi.hoisted(() => ({
  lost: [] as (() => void)[],
  setPose: vi.fn(), setSize: vi.fn(), render: vi.fn(), dispose: vi.fn(),
}));

vi.mock("./phone3d", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./phone3d")>()),
  hasWebGL2: vi.fn(() => true),
  createPhone: vi.fn(() => ({
    setPose: phone.setPose, setSize: phone.setSize, render: phone.render, dispose: phone.dispose,
    onContextLost: (cb: () => void) => { phone.lost.push(cb); },
  })),
}));

import { PhoneStage } from "./phone-stage";
import { createPhone, hasWebGL2, REST_POSE } from "./phone3d";

const STILL: Media = { src: "/case-studies/orbit/peek.jpg", alt: "The phone on the Today screen, Orbit calm beside it.", width: 1456, height: 1120 };

let reduce = false;
beforeEach(() => {
  reduce = false;
  phone.lost.length = 0;
  vi.clearAllMocks();
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(el: Element) { this.cb([{ isIntersecting: true, target: el } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
    disconnect() {}
    unobserve() {}
  });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { cb(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
});
afterEach(() => vi.unstubAllGlobals());

const stage = (onReady?: () => void) =>
  render(<PhoneStage pose={REST_POSE} still={STILL} onReady={onReady} screen={<video aria-label="Orbit's Today screen" />} />);

describe("PhoneStage", () => {
  it("shows the still under reduced motion", () => {
    reduce = true;
    const { container } = stage();
    expect(screen.getByAltText(STILL.alt)).toBeVisible();
    expect(container.querySelector("canvas")).not.toBeVisible();
    expect(createPhone).not.toHaveBeenCalled();
  });

  it("shows the still without WebGL2", () => {
    vi.mocked(hasWebGL2).mockReturnValueOnce(false);
    const { container } = stage();
    expect(screen.getByAltText(STILL.alt)).toBeVisible();
    expect(container.querySelector("canvas")).not.toBeVisible();
    expect(createPhone).not.toHaveBeenCalled();
  });

  it("builds one phone, renders it in view, then shows the 3D phone and its screen", () => {
    const onReady = vi.fn();
    const { container } = stage(onReady);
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
    expect(container.querySelector("canvas")).not.toBeVisible();
    expect(phone.dispose).toHaveBeenCalled();
  });
});
