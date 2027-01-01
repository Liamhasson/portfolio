"use client";

/** The hero's quiet row of words, and which one the sand is being (lib/hero-ways.ts has the idea). */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HERO_SKILLS, HERO_THINGS, drawing } from "@/lib/hero-drawing";
import { nextImplosion, type Implosion } from "@/lib/hero-implosion";
import { FLOW, phone } from "@/lib/hero-scan";
import { MAKERS, type Thing } from "@/lib/hero-things";
import { TIMES, apart, frameOn, turned, ways } from "@/lib/hero-ways";
import { HeroPop, NEAR, ROOM } from "./hero-pop";
import "./hero-ways.css";

const smooth = (t: number) => { const k = Math.min(Math.max(t, 0), 1); return k * k * k * (k * (k * 6 - 15) + 10); };
const breathe = () => new Promise<void>((done) => { window.setTimeout(done, 12); });

/** Each of HERO_THINGS in sand (only these are loaded: the sand becomes nothing else). */
const SAND = [MAKERS[0], MAKERS[1], MAKERS[2], phone], N = HERO_THINGS.length, PHONE = 3;
/** The one after `i` that belongs to the same word (itself, if it is the only one). */
const beside = (i: number) => { for (let j = 1; j < N; j++) if (HERO_THINGS[(i + j) % N].word === HERO_THINGS[i].word) return (i + j) % N; return i; };
/** What stands in for a word: the thing that is on, if it is one of its own, or its first. */
const thingOf = (word: number, on: number) => (HERO_THINGS[on]?.word === word ? on : HERO_THINGS.findIndex((t) => t.word === word));

export function HeroWays({ scrolled }: { scrolled: () => number }) {
  const [sel, setSel] = useState(-1);
  const row = useRef<HTMLElement>(null), hit = useRef<HTMLAnchorElement>(null), says = useRef<HTMLDivElement>(null);
  /** (a finger's first touch shows it; the next opens it) */ const fresh = useRef(false);
  /** (held on a word: it shows all that belongs to it, one after the other; on a thing or its lines: that one stays) */
  const asked = useRef<{ i: number; held: boolean; word: boolean }>({ i: -1, held: false, word: false });

  useEffect(() => {
    const root = row.current!.closest<HTMLElement>("[data-testid=hero-overlay]")!, link = hit.current!, sand = document.querySelector<HTMLElement>("[data-testid=sand-canvas]");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    Object.assign(ways, { on: true, k: 0, m: 1, q: 0, from: null, to: null, clock: 0, look: [0, 0] });
    Object.assign(drawing, { tunnels: [], inside: [], keep: [], aim: null, hover: false, sand: false });
    // the things, one after the other: the first is ready before the loader lets go, the rest while it stands
    // (?scan=phone: Scan My SMS alone, staying there to be looked at; Liam, 2026-12-30)
    const scan = new URLSearchParams(window.location.search).get("scan") === "phone";
    const made: (Thing | undefined)[] = [];
    let gone = false;
    void (async () => {
      for (let i = scan ? PHONE : 0; i < N && !gone; i++) made[i] = await SAND[i](breathe).catch(() => undefined);   // (one that fails is passed over)
    })();
    let leaving = false, now = -1, ready = 0, stay = 0, raf = 0, last = performance.now(), auto = scan ? PHONE : 0, begun = false, key = "", right = 0;
    const look = [0, 0]; let cursor: [number, number] | null = null;
    const before: Implosion[] = [];   // (the last changes)
    const next = (i: number) => { for (let j = 1; j <= N; j++) if (made[(i + j) % N]) return (i + j) % N; return i; };
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(Math.max((t - last) / 1000, 0), 0.05); last = t;
      const w = window.innerWidth, h = window.innerHeight, small = w < 900 || w / h < 1.15, copy = root.querySelector<HTMLElement>("[data-copy]")!;
      const side = h <= 540 && w <= 940;   // (hero-ways.css .hero-copy)
      // (a small window: the pop-up stands over it, not beside it)
      const short = h < 700, lines = side ? ROOM.side : small ? (short ? ROOM.short : ROOM.tall) : 0, top = (small ? 84 : 92) + lines, floor = copy.offsetTop - 12;
      if (drawing.drawn && ways.go) ready += dt;
      const q = (ways.q = apart(scrolled())), ask = asked.current;

      // which: the one asked for, or the next in turn; never one half way to another
      const want = ask.i >= 0 ? ask.i : auto, turning = ways.m < 1;
      if (ask.i >= 0) auto = ask.i;   // (left alone, it goes on from there)
      if (ready > 0 && q < 0.02 && want !== now && !turning && made[want] && (now < 0 || ways.k >= 1)) {
        const first = now < 0;
        ways.from?.thing.video?.pause();
        ways.from = ways.to; ways.to = { thing: made[want]!, size: 1, age: still ? (made[want]!.screen ? FLOW.stay : 0) : first ? -TIMES.form * 0.8 : -TIMES.turn * 0.8 }; ways.m = first || still ? 1 : 0; ways.change = nextImplosion(before); before.unshift(ways.change); before.length = Math.min(before.length, 3);
        const v = made[want]!.video; if (v) { v.currentTime = 0; if (!still) void v.play().catch(() => {}); }
        now = want; stay = 0; leaving = false; setSel(want);
      }
      if (now >= 0) ways.k = still ? 1 : Math.min(ways.k + dt / TIMES.form, 1);
      ways.m = Math.min(ways.m + dt / ((ask.i >= 0 ? TIMES.asked : TIMES.turn) * ways.change.pace), 1);
      if (now >= 0 && ways.k >= 1 && ways.m >= 1 && q === 0 && !still && !scan) {
        // (held on a word with one thing, or on a thing: it stays)
        const long = Math.max(begun ? TIMES.stay : TIMES.welcome, ways.to?.thing.stay ?? 0), other = ask.held ? (ask.word ? beside(now) : now) : next(now);
        if (other !== now && made[other]) stay += dt; else stay = 0;
        leaving = stay > long - TIMES.leaves;
        if (stay > long) { begun = true; if (ask.held) ask.i = other; else { asked.current = { i: -1, held: false, word: false }; auto = other; } stay = 0; }
      }

      // they turn (Orbit's spheres by his app's clock, whirling along while he spins)
      if (!still && ways.to) {
        const was = turned(ways.to.thing.kind, ways.to.age); ways.to.age += dt; if (ways.from) ways.from.age += dt;
        ways.clock += dt * (1 + 0.35 * Math.min((turned(ways.to.thing.kind, ways.to.age) - was) / Math.max(dt, 1e-3), 6));
      }

      // where it stands, and how big: in the middle, between the menu and the words (a phone on its side: beside them)
      if (key !== `${w} ${h}`) { key = `${w} ${h}`; right = Math.max(...[...copy.querySelectorAll<HTMLElement>("h1 > *, [data-line], .hw-row a")].map((el) => el.getBoundingClientRect().right)); }
      const R = side ? Math.min((w - right) * 0.4, (h - top) * 0.4) : Math.min(w * 0.41, (floor - top) * 0.47);
      const to: [number, number] = side ? [(right + w) / 2, (top + h) / 2] : [w / 2, (top + floor) / 2];
      const size = (t: Thing) => Math.min((R * 0.95) / t.h, (R * (small ? 1.04 : 1.13)) / t.w);
      const a = smooth(ways.k), at = to, reach = 1.2 + 0.7 * a;
      drawing.radius = R; drawing.frame = frameOn(at, [R * reach, R * reach], [w, sand?.clientHeight || h]);
      ways.words = side ? { left: right + 16, below: h } : { left: 0, below: floor };
      if (ways.to) ways.to.size = size(ways.to.thing); if (ways.from) ways.from.size = size(ways.from.thing);
      const c = cursor ? [(cursor[0] - at[0]) / (w / 2), (at[1] - cursor[1]) / (h / 2)] : [0, 0];
      for (const j of [0, 1]) look[j] += (Math.min(Math.max(c[j], -1), 1) - look[j]) * (1 - Math.exp(-dt * 5));
      ways.look = [look[0], look[1]];

      const u = ways.to ? ways.to.size * 2 : 0, [hw, hh] = ways.to ? [ways.to.thing.w * u, ways.to.thing.h * u] : [0, 0];
      // its pop-up: comes once the sand is the thing, and is gone before it is not; the phone's waits for its story's end
      const settled = now >= 0 && ways.k > 0.86 && ways.m > 0.93 && q < 0.02 && !leaving && want === now && (now !== PHONE || (ways.to?.age ?? 0) > FLOW.blocked + 0.2);
      [...says.current!.children].forEach((node, i) => {
        const el = node as HTMLElement;
        el.classList.toggle("is-in", settled && i === now);
        if (i !== now) return;
        el.dataset.over = side ? "side" : small ? "small" : "wide"; el.dataset.short = String(small && short);
        const vars = { "--x": at[0], "--y": at[1], "--reach": (hw / 2) * NEAR[i], "--r": R, "--top": top - lines, "--lines": lines };
        for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, `${v.toFixed(1)}px`);
        el.style.setProperty("--lx", look[0].toFixed(3));
      });
      Object.assign(link.style, { left: `${at[0] - hw / 2}px`, top: `${at[1] - hh / 2}px`, width: `${hw}px`, height: `${hh}px`, visibility: ways.k > 0.6 && q < 0.1 ? "visible" : "hidden" });
    };
    const move = (ev: PointerEvent) => { cursor = [ev.clientX, ev.clientY]; }, leave = () => { cursor = null; };
    window.addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("mouseleave", leave);
    raf = requestAnimationFrame(tick);
    return () => { gone = true; made.forEach((m) => m?.video?.pause()); cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("mouseleave", leave); Object.assign(ways, { on: false, k: 0, from: null, to: null }); };
  }, [scrolled]);

  const hold = (i: number, word = false) => { asked.current = { i, held: true, word }; }, let_ = () => { asked.current = { ...asked.current, held: false }; };
  return (
    <>
      <nav ref={row} data-exit="2" aria-label="What I build" className="hw-row">
        {HERO_SKILLS.map((s, j) => {
          const i = thingOf(j, sel), t = HERO_THINGS[i], on = HERO_THINGS[sel]?.word === j;
          return <Link key={s.word} href={t.href} aria-label={`${s.word}: ${t.project}`} className={on ? "is-on" : ""} onPointerEnter={() => hold(i, true)} onPointerLeave={let_} onPointerDown={(ev) => { fresh.current = ev.pointerType === "touch" && !on; }} onClick={(ev) => { if (fresh.current) ev.preventDefault(); fresh.current = false; }} onFocus={() => hold(i, true)} onBlur={let_}>{s.word}<i /></Link>;
        })}
      </nav>
      <div className="hw-stage">
        <Link ref={hit} href={HERO_THINGS[Math.max(sel, 0)].href} tabIndex={-1} aria-hidden className="hw-hit" onPointerEnter={() => hold(Math.max(sel, 0))} onPointerLeave={let_} />
        <div ref={says}>
          {HERO_THINGS.map((t, i) => <div key={t.project} className="hw-say" data-over="wide"><HeroPop thing={t} hold={() => hold(i)} leave={let_} /></div>)}
        </div>
      </div>
    </>
  );
}
