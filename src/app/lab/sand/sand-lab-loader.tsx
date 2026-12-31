"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { HeroFirst } from "./hero-copy";
import { releaseHold } from "./loader-mode";

// the story's code (three.js and the scene) starts downloading as soon as this module runs, not when React first
// renders it (Liam, 2026-10-13); its data is already on its way from the HTML (src/app/story-preload.ts)
const story = typeof window !== "undefined" ? import("./sand-lab") : null;

// WebGL only exists in the browser: never prerender the stage.
const load = () => (story ?? import("./sand-lab")).then((m) => m.SandLab);
const SandLab = dynamic(load, { ssr: false });
// (the home page: its words are in the HTML, there before the story is)
const Story = dynamic(load, { ssr: false, loading: HeroFirst });

export function SandLabLoader({ hero }: { hero: boolean }) {
  // (the menu works from the first second: leaving before the story is there must not leave the next page locked)
  useEffect(() => (hero ? releaseHold : undefined), [hero]);
  return hero ? <Story hero /> : <SandLab hero={false} />;
}
