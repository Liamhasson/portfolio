"use client";
import { useEffect, useId, useRef, useState } from "react";
import { AV1_LEVEL } from "@/content/case-studies/orbit-media";
import { JOURNEY_SCREEN } from "@/content/case-studies/orbit-journey";
import type { Media } from "@/lib/case-studies/types";
import { AppScreen } from "./app-screen";

/** The app itself, right after the hero (Liam, 23 Dec 2026: no finished screen showed before Solution, and "one video is
 *  stronger than 3 still screens"). Since 29 Dec 2026 (Liam: "i think this section can be better", then "B, three tests")
 *  it says what Orbit is: one phone draws a picture from a class of each test in turn, and that test's name is the one
 *  underlined. Filmed from the app of 27 Dec 2026 at 60 pictures a second, at the app's own pace; one class gives way to
 *  the next as an iPhone changes its screen, and the clock stays. The film opens on a finished drawing, so its first
 *  picture says something where a phone won't autoplay, and with reduced motion, and it closes on the same one. */
export const SHOWN_LINE = ["Three big tests.", "One tutor", "who draws."] as const;
export const SHOWN_NOTE = "46 classes, with drawings in every one.";
export const SHOWN_TESTS = ["SAT", "US citizenship", "Life in the UK"] as const;
/** From when each test is on the phone, in seconds of the film (it opens and closes on the SAT). */
const CUES = [[0, 0], [1.84, 1], [8.89, 2], [14.98, 0]] as const;
export const testAt = (t: number) => CUES.findLast(([from]) => t >= from)?.[1] ?? 0;
const BASE = "/case-studies/orbit/shown";
export const SHOWN_FILM: Media = {
  src: `${BASE}/three-tests.mp4`, poster: `${BASE}/three-tests-first.webp`, ...JOURNEY_SCREEN,
  alt: "Orbit draws a picture from a class of each test. SAT: a weathercock in the sun turns round as a storm comes in, for the word however. US citizenship: men tip chests of tea into the sea at the Boston Tea Party. Life in the UK: people of every kind gather under one umbrella, for human rights.",
};

type FrameVideo = HTMLVideoElement & { requestVideoFrameCallback?(cb: () => void): number; cancelVideoFrameCallback?(h: number): void };

export function OrbitShown() {
  const id = useId(), box = useRef<HTMLElement>(null);
  const [on, setOn] = useState(0);
  // the name follows the film's own time, so the two can't drift apart
  useEffect(() => {
    const v = box.current?.querySelector("video") as FrameVideo | null | undefined; if (!v) return;
    const read = () => setOn(testAt(v.currentTime));
    if (!v.requestVideoFrameCallback) { v.addEventListener("timeupdate", read); return () => v.removeEventListener("timeupdate", read); }
    let h = 0;
    const frame = () => { read(); h = v.requestVideoFrameCallback!(frame); };
    h = v.requestVideoFrameCallback(frame);
    return () => v.cancelVideoFrameCallback?.(h);
  }, []);
  return (
    <section ref={box} aria-labelledby={id} className="f shown">
      <div className="sh-words">
        <h2 id={id} className="sh-line"><span>{SHOWN_LINE[0]}</span> <span>{SHOWN_LINE[1]}</span> <span>{SHOWN_LINE[2]}</span></h2>
        <p className="sh-note">{SHOWN_NOTE}</p>
        <ul className="sh-tests">{SHOWN_TESTS.map((t, i) => <li key={t} data-on={i === on || undefined}>{t}</li>)}</ul>
      </div>
      <AppScreen m={SHOWN_FILM} fit="full" level={AV1_LEVEL.journey} />
    </section>
  );
}
