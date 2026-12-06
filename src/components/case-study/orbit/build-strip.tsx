"use client";
import { useRef, type CSSProperties } from "react";
import { useDrawProgress } from "./draw-on-scroll";
import { orbitHand } from "./fonts";
import { pencilLine } from "./pencil";
import { At, Drawn, Shown, frame, pencilSeg, type Orient, type Pt } from "./sketch-kit";

/** How it was built, the 3½ weeks as a picture (Liam, 7 Dec 2026: show it was built fast and in code, "November until
 *  December or like 3-4 weeks"). One pencil day line from the first commit to the last, each day's commits as a pencil
 *  bar, the AI studio's days bracketed, and the moments that moved the app on. Every number is the app repo's own:
 *  `git log --format=%ad --date=short | uniq -c` in the Orbit repo (218 commits, 12 Nov to 5 Dec 2026); the studio's days
 *  are its event log's first and last entries for Orbit (16 to 21 Nov); each moment is a commit of that day. */
export const BUILD_DAYS: Readonly<Record<string, number>> = {
  "11-12": 54, "11-13": 9, "11-14": 1, "11-15": 6, "11-17": 40, "11-18": 27, "11-19": 8,
  "11-22": 9, "11-25": 2, "11-26": 13, "11-27": 25, "11-28": 17, "11-29": 6, "12-05": 1,
};
export const BUILD_SPAN = { from: "12 Nov", to: "5 Dec", days: 24 } as const;
export const STUDIO_DAYS = { from: 4, to: 9, label: "The AI studio, 16 to 21 Nov" } as const;
export const BUILD_MOMENTS = [
  { day: 0, date: "12 Nov", text: "The first class on screen" },
  { day: 6, date: "18 Nov", text: "Three SAT classes in a day" },
  { day: 10, date: "22 Nov", text: "Installs on a phone and opens offline" },
  { day: 15, date: "27 Nov", text: "The lab sets every move" },
  { day: 17, date: "29 Nov", text: "Cutout moments in the app" },
  { day: 23, date: "5 Dec", text: "The last build" },
] as const;

const AXIS = 210;
const F = frame(1200, 400, 480, 0.9, 60);
const dayA = (day: number) => 60 + day * 47;
const dayOf = (key: string) => { const [m, d] = key.split("-").map(Number); return m === 11 ? d - 12 : 30 - 12 + d; };
const LINE_WIN = [0, 0.3] as const;
const at = (day: number) => LINE_WIN[0] + (day / (BUILD_SPAN.days - 1)) * (LINE_WIN[1] - LINE_WIN[0]);

function Strip({ o }: { o: Orient }) {
  const { w, h } = F.box[o];
  const seed = o === "h" ? 201 : 231;
  const line = (from: Pt, to: Pt, s: number, weight = 1) => pencilSeg(F, o, ["M", from, "L", to], seed + s, weight);
  return (
    <div className={`st-${o}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        <Drawn cls="st-track" w={LINE_WIN} passes={line([dayA(0) - 14, AXIS], [dayA(BUILD_SPAN.days - 1) + 14, AXIS], 1, 1.1)} />
        {Object.entries(BUILD_DAYS).map(([k, n], i) => {
          const a = dayA(dayOf(k));
          return <Drawn key={k} cls="st-bar" w={[at(dayOf(k)) + 0.02, at(dayOf(k)) + 0.12]} passes={line([a, AXIS - 3], [a, AXIS - 6 - n * 2.3], 10 + i, 1.5)} />;
        })}
        {/* the studio's days, bracketed: above the bars when wide, beside the line on a phone */}
        {(() => {
          const [c0, c1] = o === "h" ? [70, 84] : [AXIS + 26, AXIS + 16];
          const a0 = dayA(STUDIO_DAYS.from) - 10, a1 = dayA(STUDIO_DAYS.to) + 10;
          return <Shown cls="st-bracket" show={at(STUDIO_DAYS.to)} passes={[...line([a0, c0], [a1, c0], 40, 0.8), ...line([a0, c0], [a0, c1], 41, 0.7), ...line([a1, c0], [a1, c1], 42, 0.7)]} />;
        })()}
        {BUILD_MOMENTS.map((m, i) => (
          <Shown key={m.date} cls="st-node" show={at(m.day) + 0.05} passes={pencilLine([F.map(o, [dayA(m.day), AXIS + 6]), F.map(o, [dayA(m.day), AXIS + 22])], seed + 60 + i, 0.8)} />
        ))}
      </svg>
      {o === "h" ? (
        <At f={F} o={o} p={[(dayA(STUDIO_DAYS.from) + dayA(STUDIO_DAYS.to)) / 2, 62]} an="above" show={at(STUDIO_DAYS.to)} cls="st-note st-studio">{STUDIO_DAYS.label}</At>
      ) : (
        <At f={F} o={o} p={[dayA(STUDIO_DAYS.from), AXIS + 44]} an="right" show={at(STUDIO_DAYS.to)} cls="st-note st-studio">{STUDIO_DAYS.label}</At>
      )}
      {BUILD_MOMENTS.map((m, i) => (
        <At key={m.date} f={F} o={o} p={[dayA(m.day), AXIS + (o === "h" ? (i % 2 ? 92 : 26) : 44)]} an={o === "h" ? "below" : "right"} show={at(m.day) + 0.05} cls="st-step">
          <span className="st-stage">{m.date}</span>
          <span className="st-def">{m.text}</span>
        </At>
      ))}
    </div>
  );
}

export function BuildStrip() {
  const ref = useRef<HTMLDivElement>(null);
  useDrawProgress(ref);
  return (
    <div ref={ref} className={`sketch strip-days ${orbitHand.variable}`} style={{ "--p": 1 } as CSSProperties} role="group"
      aria-label={`The build from ${BUILD_SPAN.from} to ${BUILD_SPAN.to} 2026: commits each day, the AI studio's days and the moments that moved the app on`}>
      <Strip o="h" />
      <Strip o="v" />
    </div>
  );
}
