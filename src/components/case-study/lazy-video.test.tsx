import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { LazyVideo } from "./lazy-video";

test("a board video waits: no source until near the screen, poster shown, muted and inline", () => {
  const { container } = render(<LazyVideo src="/case-studies/pulse/home.mp4" poster="/case-studies/pulse/home-poster.jpg" label="Pulse's home screen" />);
  const v = container.querySelector("video")!;
  expect(v.getAttribute("src")).toBeNull();
  expect(v.getAttribute("preload")).toBe("none");
  expect(v.getAttribute("poster")).toBe("/case-studies/pulse/home-poster.jpg");
  expect(v.muted).toBe(true);
  expect(v.hasAttribute("playsinline")).toBe(true);
  expect(v.getAttribute("aria-label")).toBe("Pulse's home screen");
});

test("with a webm twin: nothing until near; then its typed source first, the mp4 second, loaded once", () => {
  const obs: { cb: (e: { isIntersecting: boolean }[]) => void; m?: string }[] = [];
  const IO = globalThis.IntersectionObserver;
  globalThis.IntersectionObserver = class {
    constructor(cb: (e: { isIntersecting: boolean }[]) => void, o?: IntersectionObserverInit) { obs.push({ cb, m: o?.rootMargin }); }
    observe() {} unobserve() {} disconnect() {}
  } as unknown as typeof IntersectionObserver;
  const load = HTMLMediaElement.prototype.load;
  let loads = 0;
  HTMLMediaElement.prototype.load = function () { loads++; };
  try {
    const type = 'video/webm; codecs="av01.0.08M.08"';
    const { container } = render(<LazyVideo src="/x/a.mp4" webm="/x/a.webm" webmType={type} poster="/x/a.jpg" label="A loop" />);
    const v = container.querySelector("video")!;
    expect(v.dataset.webm).toBe("/x/a.webm");
    expect(v.querySelector("source")).toBeNull();
    const near = obs.find((o) => o.m)!;
    near.cb([{ isIntersecting: true }]);
    near.cb([{ isIntersecting: true }]);
    const s = [...v.querySelectorAll("source")];
    expect(s.map((x) => [x.getAttribute("src"), x.getAttribute("type")])).toEqual([["/x/a.webm", type], ["/x/a.mp4", "video/mp4"]]);
    expect(v.getAttribute("src")).toBeNull();
    expect(loads).toBe(1);
  } finally {
    globalThis.IntersectionObserver = IO;
    HTMLMediaElement.prototype.load = load;
  }
});

test("deferPoster: no poster fetched until near the screen, then shown; under reduced motion too, without loading the video", async () => {
  const { act } = await import("@testing-library/react");
  const obs: { cb: (e: { isIntersecting: boolean }[]) => void; m?: string }[] = [];
  const IO = globalThis.IntersectionObserver, MM = window.matchMedia;
  globalThis.IntersectionObserver = class {
    constructor(cb: (e: { isIntersecting: boolean }[]) => void, o?: IntersectionObserverInit) { obs.push({ cb, m: o?.rootMargin }); }
    observe() {} unobserve() {} disconnect() {}
  } as unknown as typeof IntersectionObserver;
  const play = HTMLMediaElement.prototype.play, load = HTMLMediaElement.prototype.load;
  HTMLMediaElement.prototype.play = () => Promise.resolve();
  HTMLMediaElement.prototype.load = () => {};
  try {
    for (const reduce of [false, true]) {
      obs.length = 0;
      window.matchMedia = ((q: string) => ({ matches: reduce && /reduce/.test(q), addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
      const { container, unmount } = render(<LazyVideo deferPoster src="/x/b.mp4" poster="/x/b.jpg" label="B" />);
      const v = container.querySelector("video")!;
      expect(v.getAttribute("poster"), `reduce ${reduce}`).toBeNull();
      expect(v.dataset.poster).toBe("/x/b.jpg");
      act(() => obs.find((o) => o.m)!.cb([{ isIntersecting: true }]));
      expect(v.getAttribute("poster"), `reduce ${reduce}`).toBe("/x/b.jpg");
      expect(!!v.getAttribute("src"), `reduce ${reduce}`).toBe(!reduce);
      unmount();
    }
  } finally {
    globalThis.IntersectionObserver = IO;
    window.matchMedia = MM;
    HTMLMediaElement.prototype.play = play;
    HTMLMediaElement.prototype.load = load;
  }
});
