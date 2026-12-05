// The mock's flip (Lab 2, spec §6.3, 27 Nov 2026): tap Start and the mock's intro card turns over like
// a sheet of paper, lifting toward her as it turns, and grows to fill the screen; its back is the exam
// sheet. At Finish the sheet turns back over (on the same way round, like a paper turned over) and its
// front shows the result. Pure maths, tested in node; js/flip-player.js drives the page.
//
// Safari stops drawing a plane that rests edge-on, so it is only ever edge-on in passing: the turn is
// fastest there. Nothing is stretched: the sheet's box grows, its faces keep their own layout.
export const FLIP_MS = 800;
export const CARD_RADIUS = 20;      // the intro card's corners
const LIFT = 56;                    // px it comes toward her mid-turn
const ARC = 0.22;                   // Orbit's step back bows this much of its length off the straight line

const clamp01 = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// the box grows a little ahead of the turn, so it is mostly grown by the time the back shows
const easeGrow = t => 1 - Math.pow(1 - t, 2.2) * (1 - 0.3 * t) / 1;

// u: 0..1 through the turn over. card: the card's rect {x, y, w, h}; view: {w, h}; CSS px.
// rect: the sheet's box; angle: degrees about its vertical axis (0 face up, 180 turned over); front:
// true while its front faces us; radius: its corners; lift: px toward her.
export function overAt(u, card, view) {
  const k = clamp01(u), t = easeInOut(k), g = k === 1 ? 1 : clamp01(easeGrow(k));
  const rect = k === 0 ? { ...card } : k === 1 ? { x: 0, y: 0, w: view.w, h: view.h } : {
    x: lerp(card.x, 0, g), y: lerp(card.y, 0, g), w: lerp(card.w, view.w, g), h: lerp(card.h, view.h, g),
  };
  const angle = 180 * t;
  return { rect, angle, front: angle < 90, radius: CARD_RADIUS * (1 - g), lift: k === 0 || k === 1 ? 0 : LIFT * Math.sin(Math.PI * k) };
}

// u: 0..1 through the turn back over, at full size: 180° on to 360°, the front again from 270°.
export function backAt(u, view) {
  const k = clamp01(u), angle = 180 + 180 * easeInOut(k);
  return { rect: { x: 0, y: 0, w: view.w, h: view.h }, angle, front: angle > 270, radius: 0, lift: k === 0 || k === 1 ? 0 : LIFT * Math.sin(Math.PI * k) };
}

// Orbit stepping back to his corner while the sheet turns (or forward again): a round path, eased,
// his size following the distance (smaller going away, bigger coming back). from / to: {x, y, scale}.
export function awayAt(u, from, to) {
  const k = clamp01(u);
  if (k === 0) return { ...from };
  if (k === 1) return { ...to };
  const t = easeInOut(k), dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy) || 1;
  const bow = ARC * len * Math.sin(Math.PI * t);            // off to one side, then back on the line
  return { x: lerp(from.x, to.x, t) + (-dy / len) * bow, y: lerp(from.y, to.y, t) + (dx / len) * bow, scale: lerp(from.scale, to.scale, t) };
}
