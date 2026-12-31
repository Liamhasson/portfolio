/**
 * What stands round the hero's sand (Liam, 2026-12-29: "the division of layers ... a real sense of depth ... very uneven yet
 * even", and out of the site's own motif: "these frames that are in the loading of a website, in the transitions";
 * docs/superpowers/specs/2026-12-29-hero-drawing-design.md). The loader's construction drawing stands in space round the
 * vortex and turns with it (three/sand/construction.ts); six skills round it, each an empty frame of the same drawing at
 * its own size and distance, sliding with the cursor as far as it is near. For the one the visitor is at, a tunnel grows out
 * of the vortex's opening until its end is that frame (Liam, 2026-12-29: "a 3D looking tunnel that the last frame is where
 * the element stays"), and its own thing comes through it and stays in the middle of the frame: the frame is what was
 * imagined, the thing what was built. Here: the skills, where everything sits at a screen size, and which
 * skill a cursor is at.
 */
export interface Skill { word: string; project: string; href: string }

/** Each with a real project behind it (films and music play in the Playground; the pendant turns on About). */
export const SKILLS: readonly Skill[] = [
  { word: "Apps", project: "Orbit", href: "/orbit" },
  { word: "Websites", project: "Cyvore", href: "/cyvore" },
  { word: "Brands", project: "Nordic Logic", href: "/nordic-logic" },
  { word: "Films", project: "After Heartbreaks", href: "/playground" },
  { word: "Music", project: "Marni Came", href: "/playground" },
  { word: "3D", project: "Brahma pendant", href: "/about" },
];

/** All six in one line, for screen readers and reduced motion. */
export const ALL_SKILLS = "Apps, websites, brands, films, music and 3D.";

/** What the hero shows: his product work alone (Liam, 2026-12-30: "removing the film, music, and 3D off of the hero"; all
 *  eight reviewers read the six as a generalist's list). The other three are only in ?hero=tunnel, the version before. */
export const HERO_SKILLS: readonly Skill[] = SKILLS.slice(0, 3);
export const HERO_LINE = "Apps, websites and brands.";

/** What the sand becomes, one after the other: the word it belongs to, the project it opens, and what came of it (`big`) with what
 *  it is (`small`), so there is a reason to open it (Liam, 2026-12-30: "I want to see value, not a joke. I want to see proof, not a
 *  riddle"; their wording), said by a pop-up that points at it (app/lab/sand/hero-pop.tsx). One of each word first, then the second ones. Every line has to be true, and found where it opens. */
export interface HeroThing { word: number; project: string; href: string; icon: string; big: string; small: string }
export const HERO_THINGS: readonly HeroThing[] = [
  // (counted from its own saved history: 13 days in November, 5 December, 20 to 25 December 2026)
  { word: 0, project: "Orbit", href: "/orbit", icon: "orbit", big: "From idea to working app in 20 days of work", small: "A test-prep app that helps you understand, not just memorize." },
  // (its CTO: "thanks to his work, we closed our funding round")
  { word: 1, project: "Cyvore", href: "/cyvore", icon: "cyvore", big: "Helped close a funding round", small: "Brand and web design for a cybersecurity startup." },
  { word: 2, project: "Nordic Logic", href: "/nordic-logic", icon: "nordic-logic", big: "Led design and development", small: "Brand, website and client dashboard." },
  // (the app's own scans, not what its new design caused: it isn't out yet. No study of its own: Cyvore's shows it)
  { word: 0, project: "Scan My SMS", href: "/cyvore#scan-my-sms", icon: "scan-my-sms", big: "200,000+ monthly scans", small: "Redesigning the app that catches scam texts." },
];

export const PACE = {
  /** Going round by itself: one skill every (ms), and how long after the visitor's last move it starts again. */
  step: 3600, rest: 6000,
  /** How long the cursor stays nearest a new one before it changes (ms), and how much nearer it must be (px). */
  dwell: 90, hold: 26,
  /** How near a skill, or the way to it from the vortex's middle, the cursor must come for its thing to come out, and to
   *  stay out (px). */
  near: 64, stay: 110,
} as const;

type P = [number, number];
/** A frame (px). */
export interface Box { x: number; y: number; w: number; h: number }
/**
 * A skill's place. `box`: its frame; `angle`: the way to it from the vortex's middle (degrees, 0 to the right, up
 * positive); `size`: its word's (px); `z`: its distance (cloud radii behind the vortex's middle; before it: negative);
 * `align`: the side its word hangs from.
 */
export interface Spot { box: Box; angle: number; size: number; z: number; align: "left" | "right" }
export interface Layout {
  mode: "labels" | "compact"; w: number; h: number; k: number; centre: P; radius: number; spots: Spot[]; frame: [number, number, number, number];
  /** The counter's place (px). */
  count: P;
}

/** What the page's own type takes up (px): the nav's bottom edge, the copy's top and bottom, the scroll cue's top. */
export interface Room { nav: number; copyTop: number; copyBottom: number; cueTop: number }

/** Each skill's place on a wide window, in SKILLS' order: no two on one row or column, at one size or one distance, yet
 *  each corner of the page has its share. `x`: where it hangs from (of the width), `y`: its frame's bottom edge (of the height). */
const PLACES = [
  { x: 0.168, y: 0.29, align: "left", size: 24, z: 0.7, wide: 176, tall: 104 },
  { x: 0.722, y: 0.25, align: "left", size: 30, z: -0.9, wide: 212, tall: 112 },
  { x: 0.049, y: 0.532, align: "left", size: 40, z: -2, wide: 258, tall: 142 },
  { x: 0.951, y: 0.585, align: "right", size: 44, z: -2.3, wide: 286, tall: 161 },
  { x: 0.713, y: 0.735, align: "left", size: 22, z: 0.9, wide: 164, tall: 112 },
  { x: 0.951, y: 0.806, align: "right", size: 30, z: -0.8, wide: 128, tall: 100 },
] as const;
/** Without labels: the part of the vortex each is touched at. */
const ANGLES_COMPACT = [132, 48, 180, 0, -132, -48];

/** The short way round from one angle to another (degrees, -180..180). */
export const turnTo = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;
const angleTo = (c: P, x: number, y: number) => (Math.atan2(c[1] - y, x - c[0]) * 180) / Math.PI;

export function layoutDrawing(w: number, h: number, room: Room): Layout {
  const wide = w >= 900 && w / h >= 1.15 && h >= 600;   // (hero-drawing.css hides the word under the line by the same rule)
  const k = wide ? Math.min(Math.max(Math.min(w / 1440, h / 900), 0.66), 1.6) : 1, m = w * 0.049;
  const centre: P = wide ? [w / 2, h / 2] : [w / 2, room.nav + (room.copyTop - room.nav) * 0.42];
  const radius = wide ? Math.min(h * 0.358, w * 0.29) : Math.min(w * 0.41, (room.copyTop - room.nav) * 0.42);
  // where the sand thins to nothing (NDC)
  const frame: Layout["frame"] = [(centre[0] / w) * 2 - 1, 1 - (centre[1] / h) * 2, (radius * 1.2 * 2) / w, (radius * 1.22 * 2) / h];
  // (without labels: one frame for all, under the vortex)
  const under: Box = { x: centre[0] - 88, y: Math.min(centre[1] + radius * 1.02, room.copyTop - 124), w: 176, h: 99 };
  const spots = PLACES.map((p, i): Spot => {
    if (!wide) {
      return { box: under, angle: ANGLES_COMPACT[i], size: 0, z: 0, align: Math.abs(ANGLES_COMPACT[i]) > 90 ? "left" : "right" };
    }
    const x0 = p.align === "left" ? p.x * w : p.x * w - p.wide * k, x1 = x0 + p.wide * k, left = (x0 + x1) / 2 < centre[0];
    // (never up on the nav; on the name's side, never down on it)
    const low = Math.max(p.y * h, room.nav + 28 + p.tall * k), y = left ? Math.min(low, room.copyTop - p.size * k * 1.2 - 44) : low;
    return { box: { x: x0, y: y - p.tall * k, w: x1 - x0, h: p.tall * k }, angle: angleTo(centre, (x0 + x1) / 2, y - (p.tall / 2) * k), size: p.size * k, z: p.z, align: p.align };
  });
  return { mode: wide ? "labels" : "compact", w, h, k, centre, radius, spots, frame, count: [m, room.nav + (wide ? 34 * k : 18)] };
}

/** The tunnel's far end, in the vortex's opening: how far along the way to the frame its middle is, and its size beside the frame's. */
export const TUNNEL = { from: 0.14, size: 0.5 } as const;
/** The tunnel's cross-section at `t`: 0 its far end, 1 the frame itself; both its middle and its size go in a straight line. */
export function within(c: P, own: Box, t: number): Box {
  const at = TUNNEL.from + (1 - TUNNEL.from) * t, s = TUNNEL.size + (1 - TUNNEL.size) * t, w = own.w * s, h = own.h * s;
  return { x: c[0] + (own.x + own.w / 2 - c[0]) * at - w / 2, y: c[1] + (own.y + own.h / 2 - c[1]) * at - h / 2, w, h };
}
/** How far behind the cloud's middle that is (its radii; before it: negative). */
export const depthAt = (t: number) => 0.3 - 1.3 * t;
/** A tunnel to draw: its far end, its near one so far (`to` 0..1 of the way), the frame it goes to, how strong it is, and
 *  the frames still following its near end. */
export interface Tunnel { far: Box; near: Box; own: Box; to: number; strength: number; turn?: P[]; rings: { box: Box; at: number; strength: number }[] }
/** A frame turned to face the cursor (`way`: -1..1 each way) and come a little nearer: how far each corner moves (px), and
 *  what the thing in it does. */
export const TURN = { deg: 15, grow: 0.09, lens: 700, before: 34 } as const;
export function turned(b: Box, way: P, on: number): { corners: P[]; rx: number; ry: number; grow: number; shift: P } {
  const rad = (TURN.deg * Math.PI) / 180, ry = way[0] * rad * on, rx = -way[1] * rad * on, g = 1 + TURN.grow * on;
  const corners = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]): P => {
    // (as CSS turns it: about y, then about x; toward the lens is positive)
    const x = (u * b.w * g) / 2, y = (v * b.h * g) / 2, x1 = x * Math.cos(ry), z1 = -x * Math.sin(ry), y2 = y * Math.cos(rx) - z1 * Math.sin(rx), z2 = y * Math.sin(rx) + z1 * Math.cos(rx), k = TURN.lens / (TURN.lens - z2);
    return [x1 * k - (u * b.w) / 2, y2 * k - (v * b.h) / 2];
  });
  return { corners, rx, ry, grow: g, shift: [Math.sin(ry) * TURN.before, -Math.sin(rx) * TURN.before] };
}
const smooth = (t: number) => { const k = Math.min(Math.max(t, 0), 1); return k * k * (3 - 2 * k); };
/** The tunnel to a frame, `open` 0..1 of the way through its making: its near end goes out from the vortex, a few frames
 *  after it, and all of them run together into the skill's own; its edges and that one frame are what stays. */
export function tunnelTo(c: P, own: Box, open: number): Tunnel | null {
  if (open <= 0) return null;
  const at = (late: number) => smooth(open * 1.36 - late), to = at(0);
  const rings = open >= 1 ? [] : [1, 2, 3].map((i) => ({ at: at(i * 0.12), i })).filter((o) => o.at > 0.01 && o.at < 0.995).map(({ at: t, i }) => ({ box: within(c, own, t), at: t, strength: 0.8 - i * 0.18 }));
  return { far: within(c, own, 0), near: within(c, own, to), own, to, strength: Math.min(open * 6, 1), rings };
}

/** How far something at a distance slides as the cursor leans the scene (`lean`: the vortex's front's, px): about the
 *  vortex's middle, as its own grains do (three/sand/parallax.ts). */
export const slide = (z: number) => -0.425 * z;

const toSegment = (x: number, y: number, a: P, b: P) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(Math.max(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0), 1);
  return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
};

/** How far the cursor is from a skill (px): from its frame and word, or from the way there out of the vortex. */
export function distanceTo(l: Pick<Layout, "centre" | "k">, s: Spot, x: number, y: number): number {
  const b = s.box, to = (x0: number, y0: number, w: number, h: number) => Math.hypot(Math.max(x0 - x, 0, x - x0 - w), Math.max(y0 - y, 0, y - y0 - h));
  // (its word hangs from one side of the frame: under the other there can be another skill's)
  const half = b.w * 0.56, box = Math.min(to(b.x, b.y, b.w, b.h), to(s.align === "left" ? b.x : b.x + b.w - half, b.y + b.h, half, s.size * 1.2 + 44));
  // (on its own frame or word it is this one, whichever way passes under it)
  return box === 0 ? -40 : Math.min(box, toSegment(x, y, l.centre, [b.x + b.w / 2, b.y + b.h / 2]));
}

/** The skill nearest the cursor; the current one holds on a little, and in the vortex's own middle it stays. */
export function nearestSkill(l: Layout, x: number, y: number, current: number): number {
  const off = Math.hypot(x - l.centre[0], y - l.centre[1]);
  if (current >= 0 && off < l.radius * 0.2) return current;
  let best = 0, least = Infinity;
  l.spots.forEach((s, i) => {
    const d = (l.mode === "compact" ? Math.abs(turnTo(s.angle, angleTo(l.centre, x, y))) * 4 : distanceTo(l, s, x, y)) - (i === current ? PACE.hold : 0);
    if (d < least) { least = d; best = i; }
  });
  return best;
}

/** Something still among the grains, for the scene to draw there (three/sand/emerge-pass.ts). Its middle and size in px;
 *  `cell`: the picture's column, row, columns, rows; `depth`: how far behind the cloud's middle (its radii; before it:
 *  negative); `covered` 0..1: how much the nearer grains still hide it; `live`: the picture changes. */
export interface Inside {
  id: number; source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement; cell: [number, number, number, number]; pixel: boolean; live: boolean;
  x: number; y: number; w: number; h: number; turn: number; flip: boolean; alpha: number; light: number; depth: number; covered: number;
}

/** What the page and the scene share, each frame. `core`: where the vortex's own middle is now (px; null: no scene that
 *  can draw things inside it); `inside`: what is among its grains; `drew`: which of them its last frame drew (a bit each).
 *  `tunnels`: on their way to a skill's frame, or whole; `drawn`: a scene is there to draw them, and `grow` 0..1: how far the drawing has
 *  drawn itself in; `lean`: how far the vortex's front leans with the cursor (px); `frame`: where the cloud stands and
 *  thins out; `radius`: the vortex's (px); `keep`: the words the lines pass behind (px); `aim`: the way the vortex is to
 *  face (degrees; null: its own rest), and `hover`: for the visitor, not going round by itself. */
export const drawing: {
  frame: Layout["frame"]; radius: number; keep: [number, number, number, number][]; aim: number | null; hover: boolean; tunnels: Tunnel[];
  /** (on trial, 2026-12-29: ?hover=sand, turn or both) */
  sand: boolean; drawn: boolean; grow: number; lean: P; core: P | null; inside: Inside[]; drew: number;
} = { frame: [0, 0, 9, 9], radius: 1, keep: [], aim: null, hover: false, tunnels: [], sand: false, drawn: false, grow: 1, lean: [0, 0], core: null, inside: [], drew: 0 };
