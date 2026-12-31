/**
 * What comes out of the hero's sand (Liam, 2026-12-29: "characters without background, walking in the site", only on
 * hover): each skill's own thing, cut out. Every one is born deep in the vortex's own middle and comes through the tunnel
 * that opens from there to the skill's frame (lib/hero-drawing.ts), growing as the tunnel does, to stop in the very middle
 * of the frame (Liam, 2026-12-29: "all the elements in the center of the last frame"): the middle of what is seen of it, not
 * of its picture. While it is among the grains the scene draws it there (three/sand/emerge-pass.ts); once out, the page
 * does. It stays as long as the visitor does.
 * Cyvore's cat walks in and sits down; the courier truck from Nordic Logic's site drives in and brakes; Orbit floats in,
 * alive; the After Heartbreaks clip comes playing (the one with a background: it is a film); the single rolls in as a
 * record while the marks along its frame move to the song; the brass pendant from the About page comes as its wire model,
 * turns to clay and then brass on the way, and goes on turning.
 * One at a time; it goes back in the way it came.
 */
import { TUNNEL, type Box, type Inside } from "@/lib/hero-drawing";
import { loadOrbitEngine, startOrbit } from "@/components/case-study/orbit/orbit-engine";

export type P = [number, number];

const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const smooth = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** The loudest 20 s of After Heartbreaks, 20 levels a second (public/case-studies/marni-came/audio). */
const SONG = "y3001z30yzw0xx0zxsuzzxsvz0yw0zxuuz1zzy4200y3020232311203z000312303z1xxvwzzyvvyyyutwwwtu0zxstuuuvxz1yvuvvwxyyyxwwvvuuuxzzxusstuqomlllkjjloqrpqtvywxxxwxvvuvrlkorpopqrnicXWWWVUUYglkedltyyyvwvywwkbSWgrvsstwwwwz231zy231zy12ztux0vqquvvxx011zzwuruvww121wuvvvuuvwwtsrsssv0yunoqqqqvz0z01xsrt00xromkmqt00wqpuw111321y01zxxy1zxtyxxvx12xqmnmlmoxzwontwyxz332yzywrpty0zy120ww142ywxx1zyzy0wyxvuttxy1uvvvxx3430vwtttpm";
const CODE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** How loud the song is at a moment (0..1), stretched over what it does in that part. */
export function songAt(s: number): number {
  const f = (((s * 20) % SONG.length) + SONG.length) % SONG.length, i = Math.floor(f);
  const v = (k: number) => CODE.indexOf(SONG[k % SONG.length]) / 63;
  return clamp((v(i) + (v(i + 1) - v(i)) * (f - i) - 0.55) / 0.4);
}

/** How high the song stands at a mark of its frame's floor (0..1): it runs from one end to the other. */
export const songMark = (d: number, time: number) => songAt(time - d / 700) * (0.45 + 0.55 * Math.abs(Math.sin(d * 0.21 - time * 7)));

/** How a thing makes its way out: slowly at first, deep in the sand, then fast, then settling (0..1 over 0..1). */
export const outward = (t: number) => 1 - Math.pow(1 - Math.pow(clamp(t), 2.1), 2.4);

/** How big a thing is on its way, `go` 0..1 from the vortex's middle to its frame: as the tunnel is there. */
export const sizeAt = (go: number) => TUNNEL.size + (1 - TUNNEL.size) * clamp((go - TUNNEL.from) / (1 - TUNNEL.from));

/** Where something is among the grains, from how far out it is (0: the middle, 1: clear of the sand). */
export function among(out: number): Pick<Inside, "depth" | "covered" | "light"> {
  const o = clamp(out);
  return { depth: 0.34 - 0.72 * o - 0.7 * o ** 5, covered: 1 - smooth((o - 0.8) / 0.2), light: 0.62 + 0.38 * smooth(o / 0.6) };
}

/** How a thing is now: how far along its way (`go`, 0..1), its size (px, as it is in its frame), its turn (rad), its
 *  picture's cell, `mid`: where the middle of what is seen of it is in its box (0..1), `y`: a little off the way (px), and
 *  `give`: a little squash as it lands (never its size: Orbit's canvas is made anew when that changes). */
interface Pose { go: number; w: number; h: number; mid?: P; y?: number; give?: number; turn?: number; flip?: boolean; cell?: Inside["cell"] }
/** Its way: from the vortex's middle to the middle of its frame (px), how long, which side it goes to, and how steeply. */
interface Way { from: P; to: P; long: number; dir: number; angle: number }
interface Actor {
  el: HTMLElement; load(): void;
  /** What the scene draws of it, once it can be drawn. `body`: how much of its box it fills (the cursor on it counts). */
  source(): Inside["source"] | null; pixel?: boolean; live?: boolean; body: P;
  pose(way: Way, frame: Box, age: number): Pose;
  dress?(p: Pose & { x: number; y: number }, age: number, out: number): string | void; stop?(): void;
}
/** `k`: the window beside the 1440 px one they were sized in; `core`: the vortex's middle (px), `ring`: the cloud's radius;
 *  `inside`: the scene can draw things among the grains. */
interface Room { k: number; compact: boolean; still: boolean; cursor: P | null; core: P | null; ring: number; inside: boolean; turn: { rx: number; ry: number; grow: number; shift: P } | null }

export function createActors(root: HTMLElement) {
  const room: Room = { k: 1, compact: false, still: false, cursor: null, core: null, ring: 342, inside: false, turn: null };
  const div = (cls: string) => { const e = document.createElement("div"); e.className = `hd-actor ${cls}`; e.style.visibility = "hidden"; root.append(e); return e; };
  const picture = (src: string) => { let i: HTMLImageElement | null = null; return { get: () => i, load(e: HTMLElement) { if (!i) { i = new Image(); i.src = src; e.style.backgroundImage = `url(${src})`; } } }; };
  const cells = (el: HTMLElement, p: Pose) => {
    const [c, r, cs, rs] = p.cell!;
    el.style.backgroundSize = `${p.w * cs}px ${p.h * rs}px`; el.style.backgroundPosition = `${-c * p.w}px ${-r * p.h}px`;
  };
  const go = (age: number, over: number) => (room.still ? 1 : outward(age / over));

  // the cat: leaps out of the sand, walks the rest of the way, sits down and blinks
  const cat: Actor = (() => {
    const el = div("hd-cat"), art = picture("/hero/cat.png"), OVER = 2.1;
    return {
      el, load: () => art.load(el), source: art.get, pixel: true, body: [1, 1],
      pose(way, _, age) {
        const px = room.compact ? 2 : Math.max(Math.round(3 * room.k), 2), g = go(age, OVER), flip = way.dir < 0;
        let row = 0, f = Math.floor(age * 11) % 8;
        if (g < 0.3) { row = 1; f = Math.min(Math.floor(g * 16), 4); }
        else if (g > 0.985) { const s = age % 3.4; row = 2; f = Math.floor(age * 3) % 4; if (s > 3.2) { row = 4; f = 1; } }
        return { go: g, w: 34 * px, h: 27 * px, mid: [0.525, 0.515], flip, cell: [f, row, 8, 5] };
      },
    };
  })();

  // the truck: drives out of the vortex and brakes
  const truck: Actor = (() => {
    const el = div("hd-truck"), art = picture("/hero/truck.webp"), OVER = 2.3;
    return {
      el, load: () => art.load(el), source: art.get, body: [0.9, 0.7],
      pose(way, _, age) {
        const w = room.compact ? 122 : 190 * room.k, g = go(age, OVER);
        const f = Math.floor((g * way.long) / (w * 0.012)) % 12;   // (a quarter turn of the wheels over the twelve pictures)
        const brake = room.still ? 0 : Math.exp(-Math.pow((age - OVER * 0.92) / 0.28, 2)) * 0.028, shake = g < 0.99 ? Math.sin(age * 34) * 0.5 : 0;
        // (nose up or down the way it drives, level in its frame. It is drawn driving left, and never mirrored: it has a name on it)
        const slope = room.compact ? 0 : way.dir * clamp(way.angle, -0.5, 0.5) * 0.7 * (1 - smooth((g - 0.7) / 0.3));
        return { go: g, w, h: w * (300 / 420), mid: [0.475, 0.493], y: shake, turn: slope - brake, cell: [f, 0, 12, 1] };
      },
    };
  })();

  // Orbit, the app's own: floats out of the vortex, his eyes on the cursor
  const orbit: Actor = (() => {
    const el = div("hd-orbit"), canvas = document.createElement("canvas"), size = () => (room.compact ? 190 : Math.round(310 * room.k));
    el.append(canvas);
    let live: ReturnType<typeof startOrbit> | null = null, asked = false, mood = "";
    return {
      el, source: () => (live ? canvas : null), live: true, body: [0.42, 0.42],
      load() {
        if (asked) return; asked = true;
        el.style.width = el.style.height = `${size()}px`;   // (his canvas takes its size as he starts)
        loadOrbitEngine().then((e) => { if (el.isConnected) { live = startOrbit(e, { canvas, reduceMotion: room.still }); live.orbit.setMood("calm"); } }).catch(() => { asked = false; });
      },
      pose(_, __, age) {
        // (he lands with a little give)
        const give = room.still || age < 1.45 ? 0 : Math.sin((age - 1.45) * 13) * Math.exp(-(age - 1.45) * 5) * 0.09;
        return { go: go(age, 1.8), w: size(), h: size(), give };
      },
      dress(p, age) {
        if (!live) return;
        const want = age > 1.8 && age < 3.3 && !room.still ? "proud" : "calm";
        if (want !== mood) { mood = want; live.orbit.setMood(want); }
        live.orbit.pose.look = room.cursor ? { x: room.cursor[0] - p.x + p.w / 2, y: room.cursor[1] - p.y + p.h / 2 } : null;
      },
      stop() { live?.stop(); },
    };
  })();

  // the film: comes out of the vortex, playing, and fills its frame, turning a little with the cursor
  const film: Actor = (() => {
    const el = div("hd-film"), v = document.createElement("video"), poster = new Image();
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "none", poster: "/hero/after-heartbreaks.jpg" });
    v.setAttribute("muted", ""); v.setAttribute("aria-hidden", "true"); el.append(v);
    return {
      el, load() { if (!v.src) { v.src = "/hero/after-heartbreaks.mp4"; v.preload = "auto"; poster.src = "/hero/after-heartbreaks.jpg"; } },
      source: () => (v.readyState >= 2 ? v : poster), live: true, body: [1, 1],
      pose(_, frame, age) {
        if (!room.still && v.paused) v.play().catch(() => {});
        const w = frame.w - 10;
        return { go: go(age, 1.8), w, h: (w * 9) / 16 };
      },
      dress(p, age, out) {
        const lean = room.cursor && !room.still && !room.turn ? clamp((room.cursor[0] - p.x) / 500, -1, 1) * 7 * smooth((age - 1.7) / 0.6) * out : 0;
        return lean ? ` perspective(1200px) rotateY(${lean.toFixed(2)}deg)` : "";
      },
      stop: () => { v.pause(); v.currentTime = 0; },
    };
  })();

  // the single: rolls out of the vortex and goes on turning while the marks along its frame move to the song
  const record: Actor = (() => {
    const el = div("hd-record"), disc = document.createElement("i"), art = picture("/hero/record.webp"); el.append(disc);
    return {
      el, load: () => art.load(disc), source: art.get, body: [1, 1],
      pose(way, _, age) {
        const d = room.compact ? 66 : 82 * room.k, g = go(age, 2.1);
        return { go: g, w: d, h: d, y: room.still ? 0 : -songAt(age) * 3 * smooth(age - 1.6), turn: way.dir * (((g - 1) * way.long) / (d / 2) + (room.still ? 0 : Math.max(age - 1.6, 0) * 1.6)) };
      },
      // (the disc turns; the light on it stays put, and comes on as it leaves the sand)
      dress(p, _, out) { disc.style.transform = `rotate(${p.turn!.toFixed(3)}rad)`; el.style.setProperty("--shine", smooth((out - 0.97) / 0.03).toFixed(2)); p.turn = 0; },
    };
  })();

  // the pendant: its wire model, then clay, then brass (24 pictures), and once round itself (120), over and over
  const pendant: Actor = (() => {
    const el = div("hd-pendant"), art = picture("/hero/pendant.webp");
    return {
      el, load: () => art.load(el), source: art.get, body: [0.95, 1],
      pose(_, frame, age) {
        const h = frame.h * 0.9, n = Math.floor(age * 15), f = room.still ? 24 : n < 24 ? n : 24 + ((n - 24) % 120);
        return { go: go(age, 1.9), w: h * (208 / 512), h, mid: [0.5, 0.51], cell: [f % 12, Math.floor(f / 12), 12, 12] };
      },
    };
  })();

  const all: Actor[] = [orbit, cat, truck, film, record, pendant];   // SKILLS' order
  /** `home` 0..1: how far it has gone back in. */
  const state = all.map(() => ({ age: 0, home: 1 }));
  const inside: Inside[] = [], boxes: ([number, number, number, number] | null)[] = all.map(() => null);
  return {
    room,
    /** What is among the grains now, for the scene to draw. */
    inside,
    load(i: number) { all[i].load(); },
    /** Each frame: `on`, the one that is out (-1: none), every skill's frame, and which of them the scene drew last (a bit
     *  each). Returns how far the song's marks move. */
    frame(on: number, frames: (Box | null)[], dt: number, drew = 0): number {
      inside.length = 0;
      let song = 0;
      all.forEach((a, i) => {
        const s = state[i], b = frames[i], want = i === on && !!b;
        if (want) { a.load(); if (s.home >= 1) { s.age = 0; s.home = 0; } }
        else if (s.home >= 1) return;
        s.age += dt;
        s.home = want ? Math.max(s.home - dt / 0.35, 0) : Math.min(s.home + dt / (room.still ? 0.2 : 0.6), 1);
        if (s.home >= 1 || !b) { s.home = 1; a.el.style.visibility = "hidden"; if (a !== orbit) a.stop?.(); return; }
        const to: P = [b.x + b.w / 2, b.y + b.h / 2], from = room.core ?? to, dx = to[0] - from[0], dy = to[1] - from[1], long = Math.hypot(dx, dy);
        const pose = a.pose({ from, to, long, dir: Math.sign(dx) || 1, angle: Math.atan2(dy, Math.abs(dx) || 1e-6) }, b, s.age);
        const far = room.still ? 1 : pose.go * (1 - smooth(s.home) ** 1.15);
        const out = room.still ? 1 : clamp((far * long) / Math.max(Math.min(room.ring * 0.95, long * 0.86), 1)), g = among(out);
        const size = room.still ? 1 : sizeAt(far) * (0.24 + 0.76 * smooth(s.age / 0.6));
        // (the middle of what is seen of it is what goes down the middle of the tunnel)
        const [mx, my] = pose.mid ?? [0.5, 0.5], at = mix(from, to, far);
        const p = { ...pose, x: at[0] + (pose.flip ? mx - 0.5 : 0.5 - mx) * pose.w * size, y: at[1] + (0.5 - my) * pose.h * size + (pose.y ?? 0) };
        const alpha = room.still ? 1 - s.home : clamp(s.age / 0.14) * clamp((1 - s.home) / 0.12), source = a.source();
        if (i === 4) song = out * (1 - s.home);
        const turn = p.turn ?? 0, give = p.give ?? 0, within = room.inside && out < 1 && !!source;
        if (within) inside.push({ id: i, source: source!, cell: p.cell ?? [0, 0, 1, 1], pixel: !!a.pixel, live: !!a.live, x: p.x, y: p.y, w: p.w * size * (1 + give), h: p.h * size * (1 - give), turn, flip: !!p.flip, alpha, light: g.light, depth: g.depth, covered: g.covered });
        boxes[i] = [at[0], at[1], (p.w * a.body[0] * size) / 2, (p.h * a.body[1] * size) / 2];
        const more = a.dress?.(p, s.age, out) ?? "";
        a.el.style.visibility = "";
        // (the page's own shows until the scene has really drawn it, and again as soon as it is out)
        a.el.style.opacity = within && (drew & (1 << i) || s.age < 0.1) ? "0" : String(alpha);
        a.el.style.width = `${p.w}px`; a.el.style.height = `${p.h}px`; if (p.cell) cells(a.el, p);
        const v = want ? room.turn : null, big = size * (v?.grow ?? 1), [sx, sy] = v?.shift ?? [0, 0];
        a.el.style.transform = `translate3d(${(p.x + sx - p.w / 2).toFixed(2)}px,${(p.y + sy - p.h / 2).toFixed(2)}px,0)${v ? ` perspective(700px) rotateX(${v.rx.toFixed(4)}rad) rotateY(${v.ry.toFixed(4)}rad)` : ""} scale(${(big * (1 + give)).toFixed(3)},${(big * (1 - give)).toFixed(3)})${p.turn ? ` rotate(${p.turn.toFixed(4)}rad)` : ""}${more}${p.flip ? " scaleX(-1)" : ""}`;
      });
      return song;
    },
    time: () => state[4].age,
    /** The cursor is on the one that is out. */
    over(on: number, x: number, y: number): boolean {
      const b = boxes[on];
      return !!b && state[on].home < 1 && Math.abs(x - b[0]) <= b[2] && Math.abs(y - b[1]) <= b[3];
    },
    destroy() { orbit.stop?.(); all.forEach((a) => a.el.remove()); },
  };
}
