import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ORBIT_HERO_FILM } from "@/content/case-studies/orbit-media";
import { OrbitHeroFilm } from "./hero-film";

let reduce = false, phone = false, refuse = false;
let seen: (on: boolean) => void = () => {};
const play = vi.fn(), pause = vi.fn();
const videos = (c: HTMLElement) => ({ film: c.querySelector<HTMLVideoElement>(".hf-film")!, rest: c.querySelector<HTMLVideoElement>(".hf-rest")!, box: c.querySelector<HTMLElement>(".hf")! });
const flush = () => act(async () => { await Promise.resolve(); });

beforeEach(() => {
  reduce = phone = refuse = false; play.mockClear(); pause.mockClear();
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") ? reduce : phone, media: q, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class { constructor(cb: (e: { intersectionRatio: number }[]) => void) { seen = (on) => cb([{ intersectionRatio: on ? 1 : 0 }]); } observe() {} disconnect() {} });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLMediaElement) { play(this.className); return refuse ? Promise.reject(new DOMException("no", "NotAllowedError")) : Promise.resolve(); });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (this: HTMLMediaElement) { pause(this.className); });
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue("");
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("OrbitHeroFilm", () => {
  test("plays the wide film once, then the resting clip takes over once it is really playing", async () => {
    const { container } = render(<OrbitHeroFilm />); await flush();
    const { film, rest, box } = videos(container);
    expect(film).toHaveAttribute("src", ORBIT_HERO_FILM.wide.film.mp4);
    expect(film.loop).toBe(false); expect(rest.loop).toBe(true);
    expect(rest).not.toHaveAttribute("src");                       // not fetched before it is needed
    fireEvent.playing(film);
    expect(box.dataset.phase).toBe("film");
    fireEvent.ended(film);
    expect(rest).toHaveAttribute("src", ORBIT_HERO_FILM.wide.rest.mp4);
    expect(box.dataset.phase).toBe("film");                        // still the film's last frame: no gap
    Object.defineProperty(film, "ended", { value: true, configurable: true });
    fireEvent.playing(rest);
    expect(box.dataset.phase).toBe("rest");
  });

  test("a phone gets the upright film, and a browser that plays AV1 gets the webm", async () => {
    phone = true; vi.mocked(HTMLMediaElement.prototype.canPlayType).mockReturnValue("probably");
    const { container } = render(<OrbitHeroFilm />); await flush();
    expect(videos(container).film).toHaveAttribute("src", ORBIT_HERO_FILM.upright.film.webm);
  });

  test("pause stops it and play goes on; start again goes back to the film from its end", async () => {
    const { container } = render(<OrbitHeroFilm />); await flush();
    const { film, rest, box } = videos(container);
    fireEvent.playing(film);
    fireEvent.click(screen.getByRole("button", { name: "Pause the film" }));
    expect(pause).toHaveBeenCalledWith(film.className);
    fireEvent.click(screen.getByRole("button", { name: "Play the film" }));
    expect(screen.getByRole("button", { name: "Pause the film" })).toBeVisible();
    Object.defineProperty(film, "ended", { value: true, configurable: true });
    fireEvent.ended(film); fireEvent.playing(rest);
    expect(box.dataset.phase).toBe("rest");
    play.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Start the film again" }));
    expect(play).toHaveBeenCalledWith(film.className);
    expect(film.currentTime).toBe(0);
  });

  test("off the screen it stops, and a reader's own pause survives the way back", async () => {
    const { container } = render(<OrbitHeroFilm />); await flush();
    const { film } = videos(container);
    act(() => seen(true)); expect(document.documentElement).toHaveAttribute("data-over-film");
    act(() => seen(false)); expect(document.documentElement).not.toHaveAttribute("data-over-film"); expect(pause).toHaveBeenCalledWith(film.className);
    play.mockClear(); act(() => seen(true)); expect(play).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Pause the film" }));
    act(() => seen(false)); play.mockClear(); act(() => seen(true));
    expect(play).not.toHaveBeenCalled();
  });

  test("reduced motion: the last picture, nothing fetched or played until play is pressed", async () => {
    reduce = true;
    const { container } = render(<OrbitHeroFilm />); await flush();
    const { film } = videos(container);
    expect(play).not.toHaveBeenCalled(); expect(film).not.toHaveAttribute("src");
    expect(screen.getByAltText(ORBIT_HERO_FILM.alt)).toHaveAttribute("src", ORBIT_HERO_FILM.wide.end);
    fireEvent.click(screen.getByRole("button", { name: "Play the film" }));
    expect(play).toHaveBeenCalledWith(film.className);
  });

  test("a browser that refuses to play by itself shows the last picture and offers play", async () => {
    refuse = true;
    render(<OrbitHeroFilm />); await flush(); await flush();
    expect(screen.getByRole("button", { name: "Play the film" })).toBeVisible();
    expect(screen.getByAltText(ORBIT_HERO_FILM.alt)).toHaveAttribute("src", ORBIT_HERO_FILM.wide.end);
  });
});
