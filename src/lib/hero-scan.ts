import { KIND, cutter, evenFill, type Breathe, type Raster, type Thing } from "./hero-things";

/**
 * Scan My SMS in the hero's sand: what it does, told on a black phone (Liam, 2026-12-30: "let's be in the lock screen. We receive a
 * message, we press on it, and then we see the message has a link ... it turns red and it gets blocked"). The phone is cut out as the
 * cat is; its screen is a small canvas its grains read their colour and their height from, so what stands on the screen stands out of
 * it. The scan is the one of the website built for it: a front of small blocks (three/sand/ways.ts).
 */
export const PHONE = {
  /** The phone, and its screen on it (cells). */ w: 112, h: 220, inset: 7, sw: 98, sh: 206,
  /** The message, opened: left, top, width, height (cells on the screen). */ message: [8, 56, 80, 72],
  /** The answer's badge: its middle and half its size (units: half the phone's height). */ badge: [0.42, -0.26, 0.15],
} as const;
/** When (s since it landed): the message comes, is pressed, opens, is scanned, is blocked; then from the start. */
export const FLOW = { comes: 0.6, press: 1.55, opens: 1.92, scan: [2.5, 3.6], blocked: 3.65, fades: 8.9, round: 9.4, stay: 8.5 } as const;

const clamp = (v: number) => Math.min(Math.max(v, 0), 1), ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); }, out = (v: number) => 1 - (1 - clamp(v)) ** 3;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Where the scan's front is, across the screen (cells): 0 before it, far past the edge after it. */
export const front = (t: number) => mix(PHONE.message[0] - 4, PHONE.message[0] + PHONE.message[2] + 26, clamp((t - FLOW.scan[0]) / (FLOW.scan[1] - FLOW.scan[0])));

const PAPER = [230, 236, 246], DIM = [132, 143, 168], WORDS = "#4a5a80", LINK = "#2c5ba6", RED = "#e0483e", S = 3;

/** Draws the screen as it is `age` seconds in: its colours, and beside them its heights. */
export function screen(): NonNullable<Thing["screen"]> {
  const { sw, sh, message: M } = PHONE, canvas = document.createElement("canvas"); canvas.width = sw * 2 * S; canvas.height = sh * S;
  const x = canvas.getContext("2d", { alpha: false })!;
  let last = NaN;
  const twice = (height: number, alpha: number, shape: (fill: (c: string | CanvasGradient) => void) => void) => {
    if (alpha <= 0) return;
    for (const side of [0, 1]) {
      x.setTransform(S, 0, 0, S, side * sw * S, 0); x.save(); x.beginPath(); x.rect(0, 0, sw, sh); x.clip(); x.globalAlpha = alpha;
      shape((c) => { x.fillStyle = side ? `rgb(${[0, 0, 0].fill(Math.round(height * 255))})` : c; }); x.restore();
    }
  };
  const box = (c: string, height: number, alpha: number, l: number, t: number, w: number, h: number, r: number) => twice(height, alpha, (fill) => { fill(c); x.beginPath(); x.roundRect(l, t, w, h, r); x.fill(); });

  const draw = (age: number) => {
    const t = age <= 0 ? 0 : age % FLOW.round;
    if (t === last || (t > FLOW.blocked + 0.5 && t < FLOW.fades && last > FLOW.blocked + 0.5 && last < FLOW.fades)) return false;   // (nothing moves)
    last = t;
    // the lock screen: the time, the light and the camera
    twice(0, 1, (fill) => { const g = x.createLinearGradient(0, 0, sw * 0.5, sh); g.addColorStop(0, "#33589f"); g.addColorStop(0.55, "#1c3266"); g.addColorStop(1, "#0d1633"); fill(g); x.fillRect(0, 0, sw, sh); });
    box("#c9d6f2", 0.25, 1, 35, 27, 28, 3.4, 1.7);
    twice(0.4, 1, (fill) => { fill("#f3f6fc"); x.font = `600 34px ${getComputedStyle(document.body).fontFamily}`; x.textAlign = "center"; x.fillText("9:41", sw / 2, 64); });
    for (const cx of [20, 78]) twice(0.2, 1, (fill) => { fill("#0c1838"); x.beginPath(); x.arc(cx, 186, 9, 0, 7); x.fill(); fill("#c9d6f2"); x.beginPath(); x.arc(cx, 186, 3, 0, 7); x.fill(); });

    // the message: it comes up, gives under the press, and grows into what it says
    const come = out((t - FLOW.comes) / 0.5), open = ease((t - FLOW.opens) / 0.55), press = Math.sin(Math.PI * clamp((t - FLOW.press) / 0.46));
    const block = ease((t - FLOW.blocked) / 0.4), dip = 1 - 0.09 * press;
    if (open > 0) {
      box("#0a1022", 0, ease(open * 1.6), 0, 0, sw, sh, 0);
      twice(0.25, open, (fill) => { fill("#7c8fbd"); x.beginPath(); x.arc(sw / 2, 32, 7.5, 0, 7); x.fill(); }); box("#7c8fbd", 0.2, open, 33, 43, 32, 3.4, 1.7);
      box("#1b2746", 0.15, open, 8, 184, 82, 13, 6.5);
    }
    if (come > 0) {
      const w = mix(88, M[2], open) * dip, h = mix(38, M[3], open) * dip, cx = mix(sw / 2, M[0] + M[2] / 2, open), cy = mix(mix(sh + 26, 122, come), M[1] + M[3] / 2, open), l = cx - w / 2, top = cy - h / 2;
      const up = mix(0.75, 0.6, open) * (1 - 0.7 * press), paper = `rgb(${PAPER.map((c, i) => Math.round(mix(c, DIM[i], block * 0.75)))})`;
      box(paper, up, 1, l, top, w, h, 9);
      if (press > 0) twice(up, 0.85 * press, (fill) => { x.beginPath(); x.roundRect(l, top, w, h, 9); x.clip(); fill("#7395d2"); x.beginPath(); x.arc(cx + 10, cy + 2, 6 + 50 * ease((t - FLOW.press) / 0.4), 0, 7); x.fill(); });
      const as = 1 - ease(open * 1.9), is = ease(open * 2 - 0.65);
      if (as > 0) {   // (as it came)
        box("#34b85a", up + 0.15, as, l + 6, cy - 10, 20, 20, 5.5); box("#ffffff", up + 0.2, as, l + 10, cy - 5.5, 12, 8.5, 4);
        box(WORDS, up, as, l + 33, cy - 9, 30, 5, 2.5); box("#8494b8", up, as, l + 33, cy + 3, 46, 5, 2.5);
      }
      if (is > 0) {   // (what it says, and its link)
        box(WORDS, up, is, l + 9, top + 12, 60, 5.5, 2.7); box(WORDS, up, is, l + 9, top + 24, 44, 5.5, 2.7);
        const L = [l + 9, top + 44, 58, 9] as const; box(LINK, up, is, ...L, 4);
        const f = front(t); if (f > L[0]) twice(up + 0.12 * block, is, (fill) => { x.beginPath(); x.rect(0, 0, f, sh); x.clip(); fill(RED); x.beginPath(); x.roundRect(...L, 4); x.fill(); });
      }
    }
    // (and back to the start: the screen goes to sleep)
    if (t > FLOW.fades) box("#05070d", 0, ease((t - FLOW.fades) / (FLOW.round - FLOW.fades)), 0, 0, sw, sh, 0);
    else if (age > FLOW.round && t < 0.3) box("#05070d", 0, 1 - ease(t / 0.3), 0, 0, sw, sh, 0);
    box("#05060a", 0, 1, 34, 6, 30, 8, 4);
    return true;
  };
  draw(0);
  return { canvas, draw };
}

function drawn(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void): Raster {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true })!; draw(x);
  return { w, h, data: x.getImageData(0, 0, w, h).data };
}

/** Its body is part 0, its screen part 4, the badge part 3. */
export async function phone(breathe: Breathe): Promise<Thing> {
  const { w, h, inset: I, sw, sh, badge } = PHONE, H = h / 2, deep = 7;
  const body = cutter(drawn(w, h, (x) => {   // (black, its polished edge catching the light)
    for (const [c, o] of [["#42454e", 0], ["#08090c", 1.6]] as const) { x.fillStyle = c; x.beginPath(); x.roundRect(o, o, w - o * 2, h - o * 2, 20 - o); x.fill(); }
  }), deep);
  const mark = cutter(drawn(48, 48, (x) => { x.fillStyle = RED; x.beginPath(); x.roundRect(0, 0, 48, 48, 8); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 7; x.lineCap = "round"; x.beginPath(); x.moveTo(15, 15); x.lineTo(33, 33); x.moveTo(33, 15); x.lineTo(15, 33); x.stroke(); }), 7);
  // (it never turns its back: no grain is spent on it)
  const facing = (cut: typeof body) => { let c = cut(); while (c.n[2] < 0) c = cut(); return c; };
  const glass = (px: number, py: number) => { const a = px * H + w / 2 - I, b = H - py * H - I, r = 14, ox = Math.max(r - a, a - (sw - r), 0), oy = Math.max(r - b, b - (sh - r), 0); return a > 0 && b > 0 && a < sw && b < sh && Math.hypot(ox, oy) < r; };
  const made = await evenFill(breathe, (i, put) => {
    if (i % 10 === 0) { const { p, n, rgb } = facing(mark); return put(badge[0] + p[0] * badge[2], badge[1] + p[1] * badge[2], deep / H + 0.1 + (p[2] + 7 / 24) * badge[2], 3, rgb, n); }
    const { p, n, rgb } = facing(body); put(...p, n[2] > 0 && glass(p[0], p[1]) ? 4 : 0, n[2] ? rgb : [40, 42, 49], n);
  });
  return { ...made, kind: KIND.phone, w: 0.72, h: 1.05, stay: FLOW.stay, screen: screen() };
}
