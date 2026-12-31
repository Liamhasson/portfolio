"use client";

/**
 * The project index as a live page section: the same layout as the laptop screen (docs/prototypes/work-index.html,
 * captured into the screen's texture by blender/lookdev/capture_index.mjs), sized in container units so it lays out
 * exactly like the screen at any size. As the camera pushes into the screen it is laid over the screen's quad (a
 * perspective transform), crossfades in where the two coincide, then:
 *   - landscape: settles into the view (16:10, contained) and takes the pointer;
 *   - portrait (phones): the screen's black panel grows to fill the phone, the 16:10 layout gives way, and the phone
 *     list surfaces row by row (the same rise as the screen's wake reveal), so the screen becomes the section. The list
 *     is part of the page: pinned (sticky) through the story, then scrolled by the browser itself past the story's end.
 *     (It was a fixed layer the page's scroll was copied into each frame, with a spacer re-measured from the screen's
 *     height: on iPhones it trailed the finger, and the toolbar's collapse resized the page under it, which jumped it
 *     back up and kept the pull to About from filling. Liam, 2026-10-13.)
 */
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { matrix3d, type Pt } from "@/three/sand/homography";
import { holdLoop, loopVideo } from "@/three/sand/card-loops";
import { NextPagePull } from "@/components/shell/next-page-pull";
import { setNavGlass } from "@/lib/nav-glass";

/** The projects (copy and tags from the approved plan and the current portfolio). Each opens its case study and plays a
 *  loop of the product in use (Nordic Logic live since 2026-10-13: its hero film landing on the portal). */
// Each line says whose it is, then the thinking in it (Liam, 2026-12-30, all six approved); every one is told in its study. The laptop's screen
// is a picture of these cards: change docs/prototypes/work-index.html with them and retake it (blender/lookdev/capture_index.mjs).
const CARDS: { n: string; name: string; tags: string[]; line?: string; href?: string; video?: string; poster?: string }[] = [
  // his own live app first, then the client with the hardest call; the course project and the band last (Liam, 2026-12-30).
  // Orbit's card plays Today, the app's first screen and the SAT maths class (Liam, 2026-12-23; scripts/capture/orbit-card.mjs)
  { n: "01", name: "Orbit", tags: ["Mobile app", "Product design"], line: "My own education app, live. It asks questions back and tries different ways until you understand, not just memorize.", href: "/orbit", video: "/work/orbit-app", poster: "/work/orbit-app.jpg" },
  { n: "02", name: "Cyvore", tags: ["Web design", "Brand"], line: "A cybersecurity startup. Two stakeholders wanted different sites. I found the middle ground, then designed and built it.", href: "/cyvore", video: "/work/cyvore-new", poster: "/work/cyvore-new.jpg" },
  { n: "03", name: "Eventread", tags: ["SaaS web app", "Designer-builder"], line: "My own tool for concert bookers, live. See what else is on that night before you book the date.", href: "/eventread", video: "/work/eventread", poster: "/work/eventread.jpg" },
  { n: "04", name: "Nordic Logic", tags: ["B2B website", "Design system"], line: "A carrier audit startup. The main claim in the brief didn’t hold up, so the site only says what it can prove.", href: "/nordic-logic", video: "/work/nordic-logic-home", poster: "/work/nordic-logic-home.jpg" },
  { n: "05", name: "Pulse", tags: ["Fitness app", "User research"], line: "Course project. Testing changed the design. In round two, all six finished every task.", href: "/pulse", video: "/work/pulse", poster: "/work/pulse.jpg" },
  { n: "06", name: "Marni Came", tags: ["Brand identity", "Art direction"], line: "My band. Reach up 74.5% in three months.", href: "/marni-came", video: "/work/marni-came-lido", poster: "/work/marni-came-lido.jpg" },
  // (six studies close the grid on a full row by themselves: the Coming soon card, there for that, left on 2026-12-19)
];

export interface WorkIndexHandle {
  /** Lay the 16:10 index over a quad on the screen (CSS px: top-left, top-right, bottom-right, bottom-left). */
  place(quad: [Pt, Pt, Pt, Pt]): void;
  /** How present the 16:10 index is (0..1). */
  show(opacity: number): void;
  /** The black panel behind it, as a rect (CSS px), or null for none. */
  panel(rect: { x: number; y: number; w: number; h: number } | null, opacity?: number): void;
  /** Phones: how far the list has surfaced (0..1, rows in turn). */
  list(progress: number): void;
  /** Which layer takes the pointer: none, the 16:10 index, or the phone list. */
  interactive(which: "none" | "wide" | "list"): void;
  /** The box the 16:10 index lays out in (CSS px). */
  size(): { w: number; h: number };
  /** How far the settled 16:10 index's content runs past the view, in CSS px on screen (0: it all fits, or not settled).
   *  The page grows by this much: the scroll that brought the viewer in carries on through the projects (Liam,
   *  2026-10-10). */
  overflow(): number;
  /** Phones: the list's own length (CSS px), which it lays out in the page itself from the story's end on, so the page
   *  needs no spacer. null where the 16:10 index is used. */
  flow(): number | null;
  /** Scroll the settled 16:10 index's content by `px` CSS px on screen (the phone list scrolls with the page). */
  scroll(px: number): void;
}

const CSS = `
.wi { --bg:#0a0a0b; --ink:#f4f1ee; --dim:rgba(244,241,238,.54); --rule:rgba(244,241,238,.14);
  position:fixed; left:0; top:0; transform-origin:0 0; background:var(--bg); color:var(--ink); font-family:var(--font-sans);
  overflow:hidden; container-type:inline-size; will-change:transform,opacity; line-height:normal; }
.wi .page { position:absolute; inset:0; overflow:hidden; }
/* the fixed name (nav-name.tsx) ends about 92px down at 1440: the title sits clear below it */
.wi .top { padding:calc(clamp(12px,3.6vw,48px) + 56px) 3.6cqw 0; }
.wi .title { font-size:4.8cqw; font-weight:400; line-height:.98; letter-spacing:-.02em; margin:0; }
.wi .grid { display:grid; grid-template-columns:1fr 1fr; gap:3.2cqw 2.4cqw; padding:3.4cqw 3.6cqw 0; margin:0; list-style:none; }
.wi .card, .wl .card { display:block; color:inherit; text-decoration:none; }
.wi .media, .wl .media { position:relative; aspect-ratio:16/10; overflow:hidden; background:#151517; }
.wi .media { border-radius:.8cqw; }
.wl .media { border-radius:10px; }
.wi .media canvas, .wi .media img, .wl .media canvas, .wl .media img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; transition:transform .9s cubic-bezier(.22,1,.36,1); }
.wi .card:hover .media canvas, .wi .card:hover .media img, .wi .card:focus-visible .media canvas, .wi .card:focus-visible .media img { transform:scale(1.035); }
.wi .card:focus-visible, .wl .card:focus-visible { outline:1px solid var(--ink); outline-offset:6px; border-radius:4px; }
.wi .tag, .wl .tag { position:absolute; left:1.2cqw; top:1.2cqw; font:500 .85cqw/1 var(--font-mono); letter-spacing:.08em; text-transform:uppercase; color:var(--ink); background:rgba(10,10,11,.72); border-radius:999px; padding:.55cqw .9cqw; }
.wi .meta { display:flex; gap:.9cqw; margin-top:1.3cqw; font:400 .85cqw/1.2 var(--font-mono); letter-spacing:.08em; text-transform:uppercase; color:var(--dim); }
.wi .meta .n, .wl .meta .n { color:var(--ink); }
.wi .name { font-size:2.15cqw; font-weight:400; letter-spacing:-.01em; margin:.7cqw 0 0; }
/* the proof: between the name (full) and the tags (.42), so it reads without calling (Liam, 2026-12-30) */
.wi .line { font-size:1.3cqw; line-height:1.35; color:rgba(244,241,238,.62); margin:.5cqw 0 0; max-width:36cqw; }
.wi-panel { position:fixed; left:0; top:0; background:#0a0a0b; pointer-events:none; transform-origin:0 0; }
.wl { --ink:#f4f1ee; --dim:rgba(244,241,238,.54); --rule:rgba(244,241,238,.14);
  position:fixed; inset:0; color:var(--ink); font-family:var(--font-sans); line-height:normal;
  padding:clamp(88px,22vw,120px) 4.9vw 32px; overflow:hidden; }
.wl .title { font-size:clamp(34px,10vw,44px); font-weight:400; line-height:1; letter-spacing:-.02em; margin:0 0 24px; }
.wl .grid { display:grid; gap:32px; margin:0; padding:0; list-style:none; }
.wl .tag { left:10px; top:10px; font-size:12px; padding:6px 9px; }
.wl .meta { display:flex; gap:8px; margin-top:12px; font:400 12px/1.2 var(--font-mono); letter-spacing:.08em; text-transform:uppercase; color:var(--dim); }
.wl .name { font-size:22px; font-weight:400; margin:6px 0 0; }
.wl .line { font-size:15px; line-height:1.35; color:rgba(244,241,238,.62); margin:4px 0 0; text-wrap:balance; }
.np-index { font-size: 1.15cqw; margin: 0 4cqw; }
.np-index-list { font-size: 15px; margin: 0 20px; }
.wl.wl-static { position:relative; inset:auto; overflow:visible; min-height:100vh; }
.wl-track { position:absolute; left:0; top:0; width:100%; pointer-events:none; }
.wl.wl-live { position:sticky; inset:0 auto auto; overflow:visible; min-height:100vh; }
@media (min-aspect-ratio: 1/1) { .wl-track { display:none; } }
@media (min-width: 768px) { .wl.wl-static .grid { grid-template-columns:1fr 1fr; gap:48px 4vw; } .wl.wl-static .np-index-list { margin:0; } }
`;

function Media({ c, playing }: { c: (typeof CARDS)[number]; playing: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const who = useId();
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !c.video || !playing) return;
    // the loop is the laptop screen's own video (card-loops.ts), drawn here frame by frame: the handover shows one
    // picture, and no <video> plays in the page (two or more drop Chrome to 30 fps)
    const src = `${c.video}.mp4`;
    const v = loopVideo(src);
    const g = cv.getContext("2d");
    let alive = true;
    let raf = 0;
    const draw = () => {
      if (!g || v.readyState < 2) return;
      if (cv.width !== v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; }
      g.drawImage(v, 0, 0);
    };
    const rvfc = "requestVideoFrameCallback" in v;
    const tick = () => {
      if (!alive) return;
      draw();
      if (rvfc) v.requestVideoFrameCallback(tick); else raf = requestAnimationFrame(tick);
    };
    holdLoop(src, who, true);
    tick();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      holdLoop(src, who, false);
    };
  }, [playing, c.video, who]);
  return (
    <div className="media">
      {/* eslint-disable-next-line @next/next/no-img-element -- a still inside a transformed layer (no layout shift) */}
      {c.poster && <img src={c.poster} alt="" />}
      {c.video && <canvas ref={ref} aria-hidden />}
    </div>
  );
}

function Cards({ playing, itemRef }: { playing: boolean; itemRef?: (el: HTMLElement | null, i: number) => void }) {
  return (
    <>
      <ol className="grid">
        {CARDS.map((c, i) => {
          const inner = (
            <>
              <Media c={c} playing={playing} />
              <div className="meta"><span className="n">{c.n}</span>{c.tags.flatMap((t, k) => (k ? [<span key={`d${k}`}>·</span>, <span key={t}>{t}</span>] : [<span key={t}>{t}</span>]))}</div>
              <h3 className="name">{c.name}</h3>
              {c.line && <p className="line">{c.line}</p>}
            </>
          );
          return (
            <li key={c.n} ref={itemRef ? (el) => itemRef(el, i) : undefined}>
              {c.href ? <Link href={c.href} className="card">{inner}</Link> : <div className="card" aria-label={`${c.name}, in progress`}>{inner}</div>}
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** `end`: where the story ends and the projects begin, in vh from the page's top (its #projects anchor). */
export function WorkIndex({ bind, end }: { bind: (h: WorkIndexHandle) => void; end: number }) {
  const box = useRef<HTMLDivElement>(null);
  const panelEl = useRef<HTMLDivElement>(null);
  const listEl = useRef<HTMLDivElement>(null);
  const listItems = useRef<(HTMLElement | null)[]>([]);
  const [playing, setPlaying] = useState({ wide: false, list: false });
  useEffect(() => {
    const sz = () => ({ w: window.innerWidth, h: window.innerWidth / 1.6 });
    // the settled 16:10 index's scale on screen (contained in the view)
    const restScale = () => Math.min(window.innerWidth / sz().w, window.innerHeight / sz().h);
    let mode: "none" | "wide" | "list" = "none";
    // (before it settles: the layout it will take, so the page is already long enough when the viewer gets there)
    const layout = () => (mode !== "none" ? mode : window.innerWidth / window.innerHeight < 1 ? "list" : "wide");
    const apply = () => {
      const el = box.current;
      if (!el) return;
      el.style.width = `${sz().w}px`;
      el.style.height = `${sz().h}px`;
    };
    apply();
    window.addEventListener("resize", apply);
    bind({
      place(quad) {
        if (box.current) box.current.style.transform = matrix3d(sz().w, sz().h, quad);
      },
      show(opacity) {
        const el = box.current;
        if (!el) return;
        el.style.opacity = String(opacity);
        el.style.visibility = opacity > 0.001 ? "visible" : "hidden";
        const on = opacity > 0.001;
        setPlaying((p) => (p.wide === on ? p : { ...p, wide: on }));
      },
      panel(rect, opacity = 1) {
        const el = panelEl.current;
        if (!el) return;
        el.style.visibility = rect && opacity > 0.001 ? "visible" : "hidden";
        el.style.opacity = String(opacity);
        if (rect) el.style.transform = `translate(${rect.x}px,${rect.y}px) scale(${rect.w / window.innerWidth},${rect.h / window.innerHeight})`;
      },
      list(progress) {
        const el = listEl.current;
        if (!el) return;
        el.style.visibility = progress > 0.001 ? "visible" : "hidden";
        const on = progress > 0.001;
        setPlaying((p) => (p.list === on ? p : { ...p, list: on }));
        // the title, then each card, rising from 16px below, unblurring (the screen's wake reveal, on scroll)
        const items = [el.querySelector<HTMLElement>(".title"), ...listItems.current];
        items.forEach((it, i) => {
          if (!it) return;
          const k0 = Math.min(Math.max((progress * 1.6 - i * 0.12) / 0.6, 0), 1);
          const k = 1 - Math.pow(1 - k0, 3);
          it.style.opacity = String(k);
          it.style.transform = k < 1 ? `translateY(${(1 - k) * 16}px)` : "";
          it.style.filter = k < 1 ? `blur(${(1 - k) * 6}px)` : "";
        });
      },
      interactive(which) {
        mode = which;
        setNavGlass("projects", which !== "none");   // (the cards are the page now: they scroll under the nav)
        if (box.current) box.current.style.pointerEvents = which === "wide" ? "auto" : "none";
        if (listEl.current) listEl.current.style.pointerEvents = which === "list" ? "auto" : "none";
      },
      size: sz,
      overflow() {
        const page = box.current?.querySelector<HTMLElement>(".page");
        if (layout() === "wide" && page) return Math.max(page.scrollHeight - page.clientHeight, 0) * restScale();
        return 0;
      },
      flow() {
        return layout() === "list" && listEl.current ? listEl.current.offsetHeight : null;
      },
      scroll(px) {
        const page = box.current?.querySelector<HTMLElement>(".page");
        if (page) page.scrollTop = mode === "wide" ? px / restScale() : 0;
      },
    });
    return () => { window.removeEventListener("resize", apply); setNavGlass("projects", false); };
  }, [bind]);

  return (
    <>
      <style>{CSS}</style>
      <div ref={panelEl} className="wi-panel z-[5] h-screen w-screen" style={{ visibility: "hidden" }} aria-hidden />
      <section ref={box} className="wi z-[6]" style={{ opacity: 0, visibility: "hidden", pointerEvents: "none" }} aria-label="Selected work">
        <div className="page">
          <div className="top">
            <h2 className="title">Selected work</h2>
          </div>
          <Cards playing={playing.wide} />
          {/* past the last project, About peeks in: the pull to its page (spec 2026-10-12-about-contact-design.md §2; its
              line "Keep scrolling", Liam 2026-10-12) */}
          <NextPagePull href="/about" label="About" line="Keep scrolling" className="np-index" active={playing.wide} />
        </div>
      </section>
      {/* phones: the list pinned at the top through the story, then scrolling on with the page from its end (the track's
          length is the story's plus the list's: the page's length, whatever the toolbar does to the screen's height) */}
      <div className="wl-track">
        <section ref={listEl} className="wl wl-live z-[7]" style={{ visibility: "hidden", pointerEvents: "none" }} aria-label="Selected work">
          <h2 className="title" style={{ opacity: 0 }}>Selected work</h2>
          <Cards playing={playing.list} itemRef={(el, i) => { listItems.current[i] = el; if (el && !el.style.opacity) el.style.opacity = "0"; }} />
          <NextPagePull href="/about" label="About" line="Keep scrolling" className="np-index np-index-list" active={playing.list} />
        </section>
        <div aria-hidden style={{ height: `${end}vh` }} />
      </div>
    </>
  );
}

/** Without WebGL (or after a scene error) the story has no index to fly into: the same cards as a plain page, still with
 *  the pull on to About (pre-launch audit, 2026-10-12). The stills don't play. */
export function WorkList() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return;
    // the nav's glass while the list is under it (a thin line near the top of the view)
    const seen = new IntersectionObserver((e) => setNavGlass("projects", e[e.length - 1].isIntersecting), { rootMargin: "-8% 0px -90% 0px" });
    seen.observe(ref.current);
    return () => { seen.disconnect(); setNavGlass("projects", false); };
  }, []);
  return (
    <>
      <style>{CSS}</style>
      <section ref={ref} className="wl wl-static" aria-label="Selected work">
        <h2 className="title">Selected work</h2>
        <Cards playing={false} />
        <NextPagePull href="/about" label="About" line="Keep scrolling" className="np-index np-index-list" />
      </section>
    </>
  );
}
