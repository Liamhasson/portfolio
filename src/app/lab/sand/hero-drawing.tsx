"use client";

/**
 * What stands round the hero's sand (Liam, 2026-12-29; lib/hero-drawing.ts has the idea and the places). The page's own part
 * of it: six skills, each a link to a real project under an empty frame of the loader's drawing, near or far, sliding with
 * the cursor. The vortex turns to the skill the visitor is at (three/sand/aim.ts), a tunnel opens out of it to the skill's
 * frame, and its own thing comes through to the middle of that frame (hero-actors.ts) for as long as they stay; a click
 * anywhere on it, the word, the thing or the way there, opens the project. Where the labels don't fit (phones, narrow or low
 * windows) a word under the line says which, and there is one frame for all, under the vortex.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createActors, songMark } from "./hero-actors";
import { ALL_SKILLS, PACE, SKILLS, distanceTo, drawing, layoutDrawing, nearestSkill, slide, tunnelTo, turned, type Box, type Layout } from "@/lib/hero-drawing";
import "./hero-drawing.css";

/** A line of text that rolls over, letter by letter, when it changes (each word keeps its own letter spacing). */
function Roll({ text, className = "" }: { text: string; className?: string }) {
  const [pair, setPair] = useState<{ now: string; was: string | null; n: number }>({ now: text, was: null, n: 0 });
  if (pair.now !== text) setPair({ now: text, was: pair.now, n: pair.n + 1 });
  const letters = (t: string) => [...t].map((c, i) => <span key={i} style={{ "--i": i } as React.CSSProperties}>{c}</span>);
  return (
    <span aria-hidden className={`hd-roll ${className}`}>
      {pair.was !== null && <span key={`o${pair.n}`} className="hd-out">{letters(pair.was)}</span>}
      <span key={`i${pair.n}`} className={pair.was === null ? "" : "hd-in"}>{letters(pair.now)}</span>
    </span>
  );
}

const ease = (t: number) => { const k = Math.min(Math.max(t, 0), 1); return 1 - Math.pow(1 - k, 3); };
const mark = (x: number, y: number, h: number) => `M${x.toFixed(1)} ${y.toFixed(1)}v${h.toFixed(1)}`;
const POINT = 5;   // (the loader's hollow points)
const point = (x: number, y: number) => `M${(x - POINT / 2).toFixed(1)} ${(y - POINT / 2).toFixed(1)}h${POINT}v${POINT}h${-POINT}z`;
/** A skill's frame, by its corners, as [its faint whole, its lines so far, its points]: its corners hold it, and `lit`
 *  0..1 draws its lines out of them until they meet. */
function frame(c: readonly (readonly [number, number])[], lit: number, come: number): [string, string, string] {
  const long = Math.max(Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), Math.hypot(c[2][0] - c[1][0], c[2][1] - c[1][1])), arm = (10 + (long / 2 - 10) * ease(lit)) * come;
  const to = (a: readonly [number, number], b: readonly [number, number]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(arm / l, 0.5); return `${(a[0] + (b[0] - a[0]) * k).toFixed(1)} ${(a[1] + (b[1] - a[1]) * k).toFixed(1)}`; }, p = (a: readonly [number, number]) => `${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
  return [`M${c.map(p).join("L")}z`, c.map((a, i) => `M${to(a, c[(i + 3) % 4])}L${p(a)}L${to(a, c[(i + 1) % 4])}`).join(""), c.map((a) => point(...a)).join("")];
}
const cornersOf = ({ x, y, w, h }: Box): [number, number][] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

export function HeroDrawing({ exit }: { exit: () => number }) {
  const word = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const count = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLAnchorElement | null)[]>([]);
  /** The lit skill; -1: none yet (reduced motion, where nothing goes round by itself: the line lists all six). */
  const [sel, setSel] = useState(0);
  const [mode, setMode] = useState<Layout["mode"] | null>(null);
  const pickRef = useRef<(i: number) => void>(() => {});

  useEffect(() => {
    const root = word.current?.closest<HTMLElement>("[data-testid=hero-overlay]");
    if (!root || !word.current) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let layout: Layout | null = null, current = 0, sizes: [number, number][] = [], copyAt: [number, number, number, number][] = [];
    let cursor: [number, number] | null = null, touch = false, moved = -Infinity, stepped = performance.now(), waiting = -1, since = 0;
    let raf = 0, focused = false, first = true, out = -1;
    // how far each skill's frame is drawn, and how far the tunnel to it is open
    const fill = SKILLS.map(() => 0), open = SKILLS.map(() => 0);
    const actors = createActors(layer.current!);
    actors.room.still = still.matches;
    const trial = new URLSearchParams(window.location.search).get("hover") ?? "", turning = /turn|both/.test(trial) && !still.matches;
    drawing.sand = /sand|both/.test(trial);
    /** The way the open frame faces, easing after the cursor; and 0..1, how far the rest steps back. */
    const way = [0, 0]; let apart = 0;
    const pick = (i: number) => { if (i === current) return; current = i; stepped = performance.now(); setSel(i); };
    pickRef.current = (i) => { focused = i >= 0; if (i >= 0) pick(i); };

    const measure = () => {
      const w = window.innerWidth, h = window.innerHeight;
      const copy = root.querySelector<HTMLElement>("h1"), cue = root.querySelector<HTMLElement>("[data-cue]");
      if (!copy || !cue || !word.current) return;
      // (their own places, without the drift the scroll gives them: the copy hangs from the window's bottom)
      const box = root.querySelector<HTMLElement>("[data-copy]")!;
      const top = box.offsetTop + copy.offsetTop, bottom = box.offsetTop + box.offsetHeight;
      const name = document.querySelector(".sh-name")?.getBoundingClientRect();
      layout = layoutDrawing(w, h, { nav: Math.max(name?.bottom ?? 0, w < 768 ? 56 : 92), copyTop: top, copyBottom: bottom, cueTop: cue.offsetTop });
      const l = layout;
      l.spots.forEach((s, i) => {
        const el = labels.current[i], b = s.box;
        if (el && l.mode === "labels") { el.style.top = `${b.y + b.h + 12 * l.k}px`; el.style.left = s.align === "left" ? `${b.x}px` : ""; el.style.right = s.align === "right" ? `${w - b.x - b.w}px` : ""; el.style.fontSize = `${s.size.toFixed(1)}px`; }
      });
      sizes = labels.current.map((el) => [el?.offsetWidth ?? 0, el?.offsetHeight ?? 0]);
      if (count.current) { count.current.style.left = `${l.count[0]}px`; count.current.style.top = `${l.count[1]}px`; }
      // (the page's own type: the lines pass behind it)
      const wide = (el: Element) => { const g = document.createRange(); g.selectNodeContents(el); return g.getBoundingClientRect?.().right ?? 0; };
      const line = root.querySelector<HTMLElement>("[data-line]");
      copyAt = line ? [[0, top, wide(copy), top + copy.offsetHeight], [0, box.offsetTop + line.offsetTop, wide(line), bottom]] : [];
      drawing.frame = l.frame; drawing.radius = l.radius;
      actors.room.compact = layout.mode === "compact"; actors.room.k = l.k;
      setMode(layout.mode);
    };

    const [dim, quiet, lit] = [...svg.current!.querySelectorAll("path")];
    /** What the visitor is at: near a line, or on the thing that came out. */
    const at = (x: number, y: number): number => {
      if (!layout) return -1;
      if (out >= 0 && actors.over(out, x, y)) return out;
      const n = nearestSkill(layout, x, y, current), d = layout.mode === "compact" ? Infinity : distanceTo(layout, layout.spots[n], x, y);
      // (a finger anywhere on the vortex is at the nearest)
      if (layout.mode === "compact" && Math.hypot(x - layout.centre[0], y - layout.centre[1]) < layout.radius * 1.3) return n;
      return d < (out === n ? PACE.stay : PACE.near) ? n : -1;
    };
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.1); last = now;   // (the first frame can be stamped before this ran)
      const e = exit(), seen = Math.max(1 - e * 2.2, 0);
      const el = layer.current;
      if (!el || !layout) return;
      if (first) { first = false; if (still.matches && !focused) pick(-1); }
      const shown = document.documentElement.dataset.loader === "play" || document.documentElement.dataset.loader === "reduced" ? 0 : seen;
      el.style.opacity = String(shown); el.style.visibility = word.current!.style.visibility = shown > 0 ? "" : "hidden";
      el.toggleAttribute("data-plain", !drawing.drawn);
      if (shown === 0) { stepped = now; out = -1; cursor = null; hand(false); drawing.hover = false; drawing.aim = null; actors.frame(-1, [], 1); drawing.inside = []; drawing.tunnels = []; open.fill(0); return; }
      // the one the visitor is at, once they have been there a moment, for as long as they are; left alone, they go round
      const here = focused ? current : cursor ? at(cursor[0], cursor[1]) : -1;
      if (here >= 0) {
        if (here !== waiting) { waiting = here; since = now; }
        if (here !== current && now - since >= PACE.dwell) pick(here);
        stepped = now;
      } else {
        waiting = -1;
        if (still.matches || now - moved < PACE.rest) stepped = now;
        else if (now - stepped > PACE.step) pick((current + 1) % SKILLS.length);
      }
      if (here < 0) out = -1; else if (here === current) out = current;
      const compact = layout.mode === "compact", spot = layout.spots[current];
      hand(out >= 0);

      // the vortex turns to it (on a phone, to where its thing comes down)
      if (spot) {
        const l = layout, landing = compact && out >= 0, x = spot.box.x + spot.box.w / 2 - l.centre[0], y = l.centre[1] - spot.box.y - spot.box.h / 2;
        drawing.aim = landing ? (Math.atan2(y, x) * 180) / Math.PI : spot.angle;
        drawing.hover = out >= 0;
      } else { drawing.aim = null; drawing.hover = false; }
      fill.forEach((v, i) => { const on = i === current && (!compact || out === i) ? 1 : 0; fill[i] = still.matches ? on : Math.min(Math.max(v + (on ? dt / 0.55 : -dt / 0.35), 0), 1); });
      // (the tunnel is there only for something to come through; it goes back in with it)
      open.forEach((v, i) => { const on = i === out; open[i] = still.matches ? Number(on) : Math.min(Math.max(v + (on ? dt / 1.15 : -dt / 0.6), 0), 1); });

      // each skill slides with the cursor as far as it is near, its frame, its thing and its tunnel with it
      const grow = drawing.drawn ? drawing.grow : 1, come = (i: number) => ease(grow * 2.2 - 0.9 - i * 0.06);
      drawing.keep = [...copyAt]; drawing.tunnels = [];
      let q = "", b = "", d = "";
      apart += ((turning && !compact && out >= 0 ? 1 : 0) - apart) * (1 - Math.exp(-dt * 6));
      let turn: ReturnType<typeof turned> | null = null;
      const lean = drawing.lean, l = layout, frames = l.spots.map((s, i): Box => {
        const dx = lean[0] * slide(s.z), dy = lean[1] * slide(s.z), el = labels.current[i], own = { ...s.box, x: s.box.x + dx, y: s.box.y + dy };
        const tunnel = tunnelTo(l.centre, own, open[i]);
        if (turning && !compact && i === current && fill[i] > 0) {
          const c = out === i && cursor ? [(cursor[0] - own.x - own.w / 2) / (own.w * 0.75), (cursor[1] - own.y - own.h / 2) / (own.h * 0.9)] : [0, 0];
          for (const a of [0, 1]) way[a] += (Math.min(Math.max(c[a], -1), 1) - way[a]) * (1 - Math.exp(-dt * 7));
          turn = turned(own, [way[0], way[1]], apart);
        }
        const now = cornersOf(own).map(([x, y], j): [number, number] => (turn && i === current ? [x + turn.corners[j][0], y + turn.corners[j][1]] : [x, y]));
        if (tunnel) drawing.tunnels.push(turn && i === current ? { ...tunnel, turn: turn.corners } : tunnel);
        if (el && !compact) {
          const [w, h] = sizes[i], x0 = own.x, x1 = own.x + own.w, y = own.y + own.h + 12 * l.k;
          drawing.keep.push(s.align === "left" ? [x0, y, x0 + w, y + h] : [x1 - w, y, x1, y + h]);
          el.style.transform = `translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,0)`;
          if (turning) el.style.opacity = i === current ? "1" : String(1 - 0.62 * apart);
          const [whole, lines, points] = frame(now, fill[i], come(i));
          if (come(i) > 0) { d += whole; if (fill[i] > 0) b += lines + points; else q += lines + points; }
        }
        return own;
      });
      actors.room.cursor = cursor; actors.room.core = layout.centre; actors.room.ring = layout.radius; actors.room.inside = drawing.core !== null; actors.room.turn = turn;
      const song = actors.frame(out, frames, dt, drawing.drew), time = actors.time();
      drawing.inside = actors.inside;

      const box = frames[current];
      if (compact && box && fill[current] > 0) { const [, lines, points] = frame(cornersOf(box), fill[current], 1); b += lines + points; }
      // the song, along the floor of its frame
      if (song > 0 && !still.matches && box) {
        const n = Math.round(box.w / 9), floor = box.y + box.h;
        for (let j = 1; j < n; j++) { const h = songMark((j * box.w) / n, time) * 17 * song * l.k; if (h > 1) b += mark(box.x + (j * box.w) / n, floor - h, h); }
      }
      if (turning) quiet.style.opacity = String(0.8 - 0.5 * apart);
      quiet.setAttribute("d", q); lit.setAttribute("d", b); dim.setAttribute("d", d);
    };
    let pointing = false;
    const hand = (on: boolean) => { if (on !== pointing) { pointing = on; document.documentElement.toggleAttribute("data-hero-link", on); } };

    // (a finger on the word itself is about to open it: what it says must not change under the finger. One on the page's
    // own type or links lets go)
    let down: { x: number; y: number; out: number } | null = null;
    const onPointer = (ev: PointerEvent) => {
      const target = ev.target as Element | null;
      if (layout?.mode === "compact" && target?.closest?.(".hd-go")) return;
      if (ev.type === "pointerdown") down = { x: ev.clientX, y: ev.clientY, out };
      touch = ev.pointerType === "touch";
      cursor = [ev.clientX, ev.clientY]; moved = performance.now();
    };
    // a click anywhere on it opens the project, as a click on its label does. (A finger's first touch brings the thing out;
    // the next one on it opens it)
    const onClick = (ev: MouseEvent) => {
      if (ev.button !== 0 || ev.defaultPrevented || !layer.current || layer.current.style.visibility === "hidden") return;
      if ((ev.target as Element | null)?.closest?.("a, button, input, [role=button], [role=dialog]")) return;
      if (down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 8) return;
      const i = at(ev.clientX, ev.clientY);
      if (i < 0 || (touch && down?.out !== i)) return;
      labels.current[i]?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: ev.metaKey, ctrlKey: ev.ctrlKey, shiftKey: ev.shiftKey }));
    };
    // (their pictures are fetched once the page has settled, so the first one comes out at once)
    const early = window.setTimeout(() => SKILLS.forEach((_, i) => actors.load(i)), 3500);
    const onLeave = () => { cursor = null; moved = performance.now(); };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("click", onClick);
    document.documentElement.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf); clearTimeout(early);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("click", onClick);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      actors.destroy(); hand(false); drawing.hover = false; drawing.aim = null; drawing.inside = []; drawing.tunnels = [];
    };
  }, [exit]);

  const skill = SKILLS[sel];
  // (none lit: the labels already say all six; without them, the line does)
  const shown = skill ? skill.word : mode === "labels" ? "" : ALL_SKILLS.slice(0, -1);
  return (
    <>
      <div ref={word} data-exit="2" data-skill={skill?.word ?? "all"} className="hd-word text-[clamp(17px,1.75vw,25px)] leading-[1.3]">
        <span className="sr-only">{ALL_SKILLS}</span>
        {mode === "compact" && skill ? (
          <Link href={skill.href} className="hd-go" aria-label={`${skill.word}: ${skill.project}`}>
            <Roll text={shown} /><Roll text={skill.project} className="hd-project" />
          </Link>
        ) : (
          <span className="hd-go">
            {skill ? <Roll text={shown} /> : <span aria-hidden>{shown}</span>}
          </span>
        )}
      </div>
      <div ref={layer} data-mode={mode ?? ""} className="hd-layer" style={{ opacity: 0 }}>
        <svg ref={svg} aria-hidden className="hd-svg">
          <path className="hd-dim" /><path className="hd-quiet" /><path />
        </svg>
        <div ref={count} aria-hidden className="hd-count">{skill ? <Roll text={`0${sel + 1}`} /> : null}<span>{skill ? " / " : ""}0{SKILLS.length}</span></div>
        <nav aria-label="What I build" style={{ visibility: mode === "labels" ? undefined : "hidden" }}>
          {SKILLS.map((s, i) => {
            return (
              <Link key={s.word} ref={(el) => { labels.current[i] = el; }} href={s.href} className={`hd-label${i === sel ? " is-lit" : ""}`} data-side={i === 3 || i === 5 ? "right" : "left"}
                onFocus={() => pickRef.current(i)} onBlur={() => pickRef.current(-1)}>
                <span>{s.word}</span><span className="hd-sub">{s.project}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
