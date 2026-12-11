// Plays the mock's flip (Lab 2) on a page: the intro card turns over like a sheet of paper into the
// exam sheet ('over'), and at Finish the sheet turns back over to its front, the result ('back').
// js/flip.js has the maths.
//
//   const flip = createFlip({ stage, sheet, front, back, orbit, reduce, slow });
//   await flip.play('over', { card | cardEl, from, to });   // 'front' → 'sheet'
//   await flip.play('back', { from, to });                  // 'sheet' → 'front'
//   flip.state   'front' | 'over' | 'sheet' | 'back';  flip.reset() back to 'front' at once
//
// stage: a fixed, full-screen layer with perspective (hidden at rest); sheet: the box that turns, in the
// stage; front / back: its two faces (backface-visibility hidden; the back turned 180°). Each face's
// first child is its page, laid out at the full screen: the player keeps it where it will be on the
// screen, so when the flip ends the real screen is exactly what was showing. The page fills the faces
// before a flip and shows the real screen after it. from / to: Orbit's spots {x, y, scale} (or
// functions): he steps back as it turns over, and comes forward as it turns back.
// A tap hurries a flip to its end (and its click lands on nothing). Reduced motion: nothing turns; the
// other side fades in.
import { overAt, backAt, awayAt, FLIP_MS } from './flip.js';

const FADE_MS = 150;
const val = v => (typeof v === 'function' ? v() : v);
const r2 = n => Math.round(n * 100) / 100;
const clamp01 = x => Math.max(0, Math.min(1, x));

export function createFlip({ stage, sheet, front, back, orbit, reduce = false, slow = 1, start = 'front' }) {
  let state = start === 'sheet' ? 'sheet' : 'front', run = null;
  const view = () => ({ w: innerWidth, h: innerHeight });
  const pages = () => [front, back].map(f => f && f.firstElementChild).filter(Boolean);

  function draw(d) {
    const v = view(), X = r2(d.rect.x), Y = r2(d.rect.y);
    sheet.style.left = `${X}px`; sheet.style.top = `${Y}px`;
    sheet.style.width = `${r2(d.rect.w)}px`; sheet.style.height = `${r2(d.rect.h)}px`;
    sheet.style.borderRadius = `${r2(d.radius)}px`;
    sheet.style.transform = `translateZ(${r2(d.lift)}px) rotateY(${r2(d.angle)}deg)`;
    // only the face toward her is drawn (backface-visibility alone isn't enough in every WebKit)
    if (front) front.style.visibility = d.front ? 'visible' : 'hidden';
    if (back) back.style.visibility = d.front ? 'hidden' : 'visible';
    for (const p of pages()) { p.style.transform = `translate(${-X}px, ${-Y}px)`; p.style.width = `${v.w}px`; p.style.height = `${v.h}px`; }
  }

  // a tap hurries the flip; its click must not land on what is there a frame later
  let swallowUntil = 0;
  function swallow(e) { document.removeEventListener('click', swallow, true); if (performance.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); } }
  function onTap() {
    if (!run) return;
    run.hurry = true;
    swallowUntil = performance.now() + 600;
    document.addEventListener('click', swallow, true);
  }

  function play(dir, opts = {}) {
    if (run) { run.hurry = true; return run.promise; }
    if (dir === 'over' ? state !== 'front' : state !== 'sheet') return Promise.resolve(state);
    const card = opts.cardEl ? (b => ({ x: b.left, y: b.top, w: b.width, h: b.height }))(opts.cardEl.getBoundingClientRect()) : opts.card;
    const from = val(opts.from), to = val(opts.to);
    const r = run = { dir, hurry: false, t0: null, raf: 0 };
    state = dir;
    r.promise = new Promise(res => { r.resolve = res; });
    document.addEventListener('pointerdown', onTap, true);
    stage.style.visibility = 'visible';
    const at = dir === 'over' ? u => overAt(u, card, view()) : u => backAt(u, view());
    const dur = (reduce ? FADE_MS : FLIP_MS) * slow;
    const frame = k => {
      if (reduce) { draw(at(1)); stage.style.opacity = String(k); }
      else { draw(at(k)); if (orbit && from && to) orbit.setPlace(awayAt(k, from, to)); }
    };
    if (reduce && orbit && to) orbit.setPlace(to);            // he is simply there
    frame(0);                                                  // this frame is already the card
    const tick = now => {
      if (run !== r) return;
      if (r.t0 === null) r.t0 = now;
      const k = r.hurry ? 1 : clamp01((now - r.t0) / dur);
      frame(k);
      if (k >= 1) return end(r);
      r.raf = requestAnimationFrame(tick);
    };
    r.raf = requestAnimationFrame(tick);
    return r.promise;
  }

  // the stage goes; the faces go with it (a face still marked 'visible' would show through the hidden stage)
  function hide() {
    stage.style.visibility = 'hidden'; stage.style.opacity = '';
    for (const f of [front, back]) if (f) f.style.visibility = '';
  }
  function end(r) {
    if (run !== r) return;
    cancelAnimationFrame(r.raf);
    document.removeEventListener('pointerdown', onTap, true);
    hide();
    run = null;
    state = r.dir === 'over' ? 'sheet' : 'front';
    r.resolve(r.dir);
  }

  function reset() {
    if (run) { const r = run; cancelAnimationFrame(r.raf); document.removeEventListener('pointerdown', onTap, true); run = null; r.resolve(r.dir); }
    hide();
    state = 'front';
  }

  return { play, reset, get state() { return state; }, get active() { return !!run; } };
}
