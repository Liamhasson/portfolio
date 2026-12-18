"use client";
import { useRef } from "react";
import { useDrawProgress } from "../orbit/draw-on-scroll";

/** Two paths become one, drawn by the scroll. */
export function Paths() {
  const ref = useRef<HTMLDivElement>(null);
  useDrawProgress(ref);
  return (
    <div ref={ref} className="v paths">
      <svg viewBox="0 0 640 400" role="img" aria-label="Two paths, one for investors and one for CISOs, become one">
        <path pathLength={1} d="M60 112H200V152H260V192H330" />
        <path pathLength={1} d="M60 288H200V248H260V208H330" />
        <path pathLength={1} className="one" d="M330 200H580" />
        <text x="60" y="92">Investors</text>
        <text x="60" y="326">CISOs</text>
      </svg>
    </div>
  );
}
