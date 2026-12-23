import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ORBIT_HERO_FILM } from "@/content/case-studies/orbit-media";
import { OrbitHeroFilm } from "./hero-film";

let reduce = false, refuse = false;
let seen: (on: boolean) => void = () => {};
const play = vi.fn(), pause = vi.fn();
const filmOf = (c: HTMLElement) => c.querySelector<HTMLVideoElement>("video")!;
const button = (name: string) => screen.getByRole("button", { name });
const flush = () => act(async () => { await Promise.resolve(); });

beforeEach(() => {
  reduce = refuse = false; play.mockClear(); pause.mockClear();
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") && reduce, media: q, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class { constructor(cb: (e: { intersectionRatio: number }[]) => void) { seen = (on) => cb([{ intersectionRatio: on ? 1 : 0 }]); } observe() {} disconnect() {} });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLMediaElement) { play(this.className); return refuse ? Promise.reject(new DOMException("no", "NotAllowedError")) : Promise.resolve(); });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (this: HTMLMediaElement) { pause(this.className); });
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue("");
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("OrbitHeroFilm", () => {
  test("starts by itself without sound, plays once and rests on its last picture", async () => {
    const { container } = render(<OrbitHeroFilm />); await flush();
    const film = filmOf(container);
    expect(film).toHaveAttribute("src", ORBIT_HERO_FILM.mp4);
    expect(film.muted).toBe(true); expect(film.loop).toBe(false); expect(play).toHaveBeenCalledTimes(1);
    fireEvent.playing(film); expect(container.querySelector(".hf")).toHaveAttribute("data-started");
    fireEvent.ended(film); play.mockClear();
    act(() => seen(false)); act(() => seen(true)); expect(play).not.toHaveBeenCalled();   // scrolling back doesn't restart it
    film.currentTime = 27; fireEvent.click(button("Play the film again"));
    expect(film.currentTime).toBe(0); expect(play).toHaveBeenCalledTimes(1);
  });

  test("a browser that plays AV1 gets the webm", async () => {
    vi.mocked(HTMLMediaElement.prototype.canPlayType).mockReturnValue("probably");
    const { container } = render(<OrbitHeroFilm />); await flush();
    expect(filmOf(container)).toHaveAttribute("src", ORBIT_HERO_FILM.webm);
  });

  test("Play with sound starts it over with its music; Sound off only mutes it", async () => {
    const { container } = render(<OrbitHeroFilm />); await flush();
    const film = filmOf(container); film.currentTime = 9;
    fireEvent.click(button("Play with sound"));
    expect(film.muted).toBe(false); expect(film.currentTime).toBe(0);
    film.currentTime = 9; fireEvent.click(button("Sound off"));
    expect(film.muted).toBe(true); expect(film.currentTime).toBe(9); expect(button("Play with sound")).toBeVisible();
  });

  test("off the screen it stops, and a reader's own pause survives the way back", async () => {
    const { container } = render(<OrbitHeroFilm />); await flush();
    Object.defineProperty(filmOf(container), "paused", { value: true, configurable: true });
    act(() => seen(true)); expect(document.documentElement).toHaveAttribute("data-over-film");
    pause.mockClear(); act(() => seen(false)); expect(pause).toHaveBeenCalled(); expect(document.documentElement).not.toHaveAttribute("data-over-film");
    play.mockClear(); act(() => seen(true)); expect(play).toHaveBeenCalledTimes(1);
    fireEvent.click(button("Pause the film"));
    act(() => seen(false)); play.mockClear(); act(() => seen(true)); expect(play).not.toHaveBeenCalled();
    fireEvent.click(button("Play the film")); expect(play).toHaveBeenCalledTimes(1);
  });

  test("reduced motion: the last picture, nothing fetched or played until play is pressed", async () => {
    reduce = true;
    const { container } = render(<OrbitHeroFilm />); await flush();
    expect(play).not.toHaveBeenCalled(); expect(filmOf(container)).not.toHaveAttribute("src");
    expect(screen.getByAltText(ORBIT_HERO_FILM.alt)).toHaveAttribute("src", ORBIT_HERO_FILM.end);
    fireEvent.click(button("Play the film")); expect(play).toHaveBeenCalledTimes(1);
  });

  test("a browser that refuses to play by itself shows the last picture and offers play", async () => {
    refuse = true;
    render(<OrbitHeroFilm />); await flush(); await flush();
    expect(button("Play the film")).toBeVisible();
    expect(screen.getByAltText(ORBIT_HERO_FILM.alt)).toHaveAttribute("src", ORBIT_HERO_FILM.end);
  });
});
