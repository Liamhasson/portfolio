// Every tap answers back (Orbit's world, step 3, 27 Nov 2026): a control goes in at once when her finger
// lands, and springs back (the tap spring, js/springs.js) when it lifts. Each kind presses its own way,
// and the two that commit something (the main button, an answer) tick the phone (js/haptics.js) as the
// finger lifts (so a scroll that starts on a button never ticks).
//
//   const off = attachPress(el, 'primary', { tick, reduce, target });   off() stops it
// target: the part that squeezes (a tab's icon), when it isn't the control itself
import { SPRINGS, springFrames } from './springs.js';

export const PRESS = Object.freeze({
  primary: Object.freeze({ depth: 0.94, haptic: true }),    // the main button: deepest, a tick
  answer: Object.freeze({ depth: 0.965, haptic: true }),    // an answer: firm, a tick
  card: Object.freeze({ depth: 0.98, haptic: false }),      // a card: a soft give
  chip: Object.freeze({ depth: 0.95, haptic: false }),      // a small chip: quick
  tab: Object.freeze({ depth: 0.86, haptic: false }),       // a tab's icon: a small pop
});

const IN_MS = 70;

export function attachPress(el, kind, { tick = () => {}, reduce = false, target = el } = {}) {
  const p = PRESS[kind] || PRESS.card;
  let down = false, anim = null;
  const play = (frames, ms) => { if (anim && anim.cancel) anim.cancel(); anim = target.animate(frames, { duration: ms, fill: 'forwards', easing: 'linear' }); };
  function press() {
    down = true;
    if (!reduce) play([{ transform: 'scale(1)' }, { transform: `scale(${p.depth})` }], IN_MS);
  }
  // a real lift ticks (a press that became a scroll or slid off doesn't)
  function release(e) {
    if (!down) return;
    down = false;
    if (p.haptic && e && e.type === 'pointerup') tick();
    if (reduce) return;
    const f = springFrames(p.depth, 1, SPRINGS.tap);
    play(f.map(v => ({ transform: `scale(${Math.round(v * 10000) / 10000})` })), (f.length - 1) * 1000 / 60);
  }
  const ev = [['pointerdown', press], ['pointerup', release], ['pointercancel', release], ['pointerleave', release]];
  ev.forEach(([e, f]) => el.addEventListener(e, f));
  return () => ev.forEach(([e, f]) => el.removeEventListener(e, f));
}
