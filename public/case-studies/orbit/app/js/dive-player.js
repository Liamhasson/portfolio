// Plays the dive (spec §6.2, swell version) on a page: tap Start and the Up next card spreads like
// water from where her finger is until it fills the screen, and becomes the class board; Back plays it
// in reverse. js/dive.js has the maths.
//
//   const dive = createDive({ panel, board, orbit, reduce, words, edge, push, onFull });
//   await dive.play('in',  { card, cardEl, src, from, to });   // the card fills the screen → 'in'
//   await dive.play('out', { card, cardEl, src, from, to });   // the board shrinks into it  → 'out'
//   dive.state     'today' | 'in' | 'board' | 'out'
//   dive.reset()   everything back as it was (for a caller that leaves the board some other way)
//
// card: the card's rect (or pass cardEl and it is measured, and measured again on a resize). src: where
// she tapped, {x, y} (or a function); without it, the middle of the card's button (Start).
// from / to: Orbit's spots {x, y, scale}, or functions that return one.
// The board sits above Today, clipped to the water's edge, in the card's colour at first.
// Optional parts, all on the board: words, a copy of the card's words (they fade first); edge, an SVG
// path that draws the card's orange outline along the water's edge (it fades before the walls). push: elements on Today that get shoved out of the card's way. onFull: called
// once when the card reaches every wall on the way in (the page buzzes the phone). boardRGB: the colour the
// card turns into ([r, g, b]; the app's page colour, so the class can start under it with no seam).
// wave: the distortion wave on the card's edge (js/swell-wave.js), or null. On the way in, if its
// picture of Today is ready when the card starts to swell, Today bends ahead of the edge instead of
// being shoved (shoving under a still picture would leave ghosts); otherwise it shoves, as without it.
// The way out always shoves things home. Start presses in while Orbit hops, its button goes first,
// and the words lift as they fade; what is shoved dims as it goes. Each swell is a little different
// (random: its unevenness). tune: the swell's timing and wave front (js/dive.js SWELL; the lab tries others).
// A tap anywhere while a dive runs (or play again, either way) hurries it to its end: one dive at a
// time. play resolves with the direction that finished; a play toward where it already is resolves
// at once ('today' or 'board') and moves nothing. start: 'board' for a player made again there.
import { swellAt, pushFor, ringPath, dimFor, CARD_RADIUS, PUSH_FROM, SWELL } from './dive.js';
import { jumpAt } from './moves.js';

const FADE_MS = 150;                     // reduced motion: a crossfade, nothing moves
const CARD_RGB = [0x15, 0x1a, 0x30], TILE_RGB = [0x0f, 0x13, 0x28];   // --panel, and the lab's board
const clamp01 = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const val = v => (typeof v === 'function' ? v() : v);
const box = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
const px = n => `${Math.round(n * 100) / 100}px`;
const blend = (a, b, t) => a.map((c, i) => lerp(c, b[i], t));
const rgb = c => `rgb(${c.map(Math.round).join(', ')})`;
const view = () => ({ w: innerWidth, h: innerHeight });

export function createDive({ panel, board, orbit, reduce = false, slow = 1, words = null, edge = null, push = [], onFull = null, wave = null, boardRGB = TILE_RGB, start = 'today', random = Math.random, tune = SWELL }) {
  const cardAt = e => blend(CARD_RGB, boardRGB, e);           // the card turning into the board (the app's: its page colour)
  let state = start === 'board' ? 'board' : 'today', run = null;
  const button = words && words.querySelector ? words.querySelector('button') : null;

  // measured with the shoves lifted, so it is where things really are
  function unmoved(fn) {
    const moved = push, keep = moved.map(el => el.style.transform);
    moved.forEach(el => { el.style.transform = 'none'; });
    try { return fn(); } finally { moved.forEach((el, i) => { el.style.transform = keep[i]; }); }
  }
  // where the water starts: her tap, or the middle of the card's Start button
  function source(opts) {
    if (opts.src) return val(opts.src);
    const b = opts.cardEl && opts.cardEl.querySelector ? opts.cardEl.querySelector('button') : null;
    if (!b) return null;
    const r = box(b);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }
  function measure(opts, prev) {
    return unmoved(() => ({
      card: opts.cardEl ? box(opts.cardEl) : (prev ? prev.card : opts.card),
      src: source(opts),
      push: push.map(box),
      from: val(opts.from), to: val(opts.to),
    }));
  }

  // Orbit makes his one jump (js/moves.js) from his spot on Today to his spot on the board while the
  // card swells: up, toward us, and down to his own size as the board arrives
  const orbitAt = (u, m) => jumpAt(u, m.from, m.to, Math.min(innerWidth, innerHeight));

  const place = (el, r) => { el.style.left = px(r.x); el.style.top = px(r.y); el.style.width = px(r.w); el.style.height = px(r.h); };

  function apply(u, m, r) {
    const v = view(), d = swellAt(u, m.card, v, m.src, r.seed, tune), w = d.win, c = m.card;
    board.style.visibility = 'visible';
    // still the card exactly (Start pressing in), then the water's edge
    const path = ringPath(d.ring);
    board.style.clipPath = d.e === 0 ? `inset(${px(c.y)} ${px(v.w - c.x - c.w)} ${px(v.h - c.y - c.h)} ${px(c.x)} round ${px(CARD_RADIUS)})` : `path('${path}')`;
    board.style.backgroundColor = rgb(cardAt(d.e));
    if (words) { place(words, m.card); words.style.opacity = String(d.words); words.style.transform = d.rise ? `translateY(${px(d.rise)})` : ''; }
    if (button) { const sc = d.press * (1 - 0.12 * (1 - d.button)); button.style.opacity = String(d.button); button.style.transform = sc < 1 ? `scale(${sc.toFixed(4)})` : ''; }   // pressed in, then it shrinks away
    if (edge) { edge.setAttribute('d', path); edge.style.opacity = String(d.edge); }
    // bend or shove: decided once, as the card starts to swell, and kept to the end of this dive
    if (!r.mode && u >= PUSH_FROM) r.mode = r.dir === 'in' && wave && wave.ready ? 'wave' : 'push';
    if (r.mode === 'wave') wave.render(d, v, r.t, tune);
    else push.forEach((el, i) => { const dy = pushFor(m.push[i], m.card, w); el.style.transform = dy ? `translateY(${px(dy)})` : ''; el.style.opacity = d.e > 0 ? String(dimFor(d.e)) : ''; });
    orbit.setPlace(orbitAt(u, m));
    if (r.dir === 'in' && d.full && !r.full) { r.full = true; if (onFull) onFull(); }
  }
  function fade(k, dir) {
    // the board is on top: it fades in over Today, or out to show Today again
    board.style.visibility = 'visible';
    board.style.opacity = String(dir === 'in' ? k : 1 - k);
  }

  function parts(visibility) { for (const el of [words, edge]) if (el) el.style.visibility = visibility; }
  function clear() {
    for (const k of ['clipPath', 'opacity', 'backgroundColor']) board.style[k] = '';
    push.forEach(el => { el.style.transform = ''; el.style.opacity = ''; });
    if (words) words.style.transform = '';
    if (button) { button.style.opacity = ''; button.style.transform = ''; }
    if (wave) wave.stop();
    parts('hidden');
  }
  function land(dir, opts) {
    clear();
    if (dir === 'in') { panel.style.visibility = 'hidden'; board.style.visibility = 'visible'; orbit.setPlace(val(opts.to)); state = 'board'; }
    else { panel.style.visibility = ''; board.style.visibility = 'hidden'; orbit.setPlace(val(opts.from)); state = 'today'; }
  }

  // a tap hurries the dive; its click must not land on what is there a frame later (the class's buttons)
  let swallowUntil = 0;
  function swallow(e) {
    document.removeEventListener('click', swallow, true);
    if (performance.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); }
  }
  const onTap = () => {
    if (!run) return;
    hurry();
    swallowUntil = performance.now() + 600;
    document.addEventListener('click', swallow, true);
  };
  function onResize() { if (run) run.sized = false; }
  addEventListener('resize', onResize);

  function play(dir, opts) {
    if (run) { hurry(); return run.promise; }
    if (dir === 'in' ? state === 'board' : state === 'today') return Promise.resolve(state);
    const r = run = { dir, opts, sized: true, hurry: false, full: false, t0: null, t: 0, mode: null, raf: 0, seed: random(), keep: push.map(el => el.style.transition) };
    state = dir;
    r.promise = new Promise(resolve => { r.resolve = resolve; });
    document.addEventListener('pointerdown', onTap, true);
    push.forEach(el => { el.style.transition = 'none'; });   // their own transitions would fight each frame
    if (dir === 'out') panel.style.visibility = '';
    r.m = measure(opts);
    if (wave && !reduce && dir === 'in') wave.prepare();          // a picture of Today, while Orbit hops
    const dur = reduce ? FADE_MS * slow : (dir === 'in' ? tune.inMs : tune.outMs) * slow;
    if (!reduce) parts('visible');
    const at = k => (reduce ? fade(k, dir) : apply(dir === 'in' ? k : 1 - k, r.m, r));
    if (reduce) orbit.setPlace(val(dir === 'in' ? opts.to : opts.from));   // otherwise the jump is the arc itself
    at(0);                                               // this frame already shows the card, never the whole board
    const frame = now => {
      if (r.t0 === null) r.t0 = now;
      r.t = (now - r.t0) / 1000;
      if (!r.sized) { r.sized = true; r.m = measure(opts, r.m); }   // turned or resized: end right for the new size
      const k = r.hurry ? 1 : clamp01((now - r.t0) / dur);
      if (k >= 1) { if (!reduce && dir === 'in') at(1); end(r); return; }
      at(k);
      r.raf = requestAnimationFrame(frame);
    };
    r.raf = requestAnimationFrame(frame);
    return r.promise;
  }

  function end(r) {
    if (run !== r) return;
    cancelAnimationFrame(r.raf);
    document.removeEventListener('pointerdown', onTap, true);
    land(r.dir, r.opts);
    push.forEach((el, i) => { el.style.transition = r.keep[i]; });
    run = null;
    r.resolve(r.dir);
  }

  function hurry() { if (run) run.hurry = true; }

  function reset() {
    if (run) end(run);
    for (const k of ['transform', 'transformOrigin', 'visibility', 'opacity']) panel.style[k] = '';
    clear();
    board.style.visibility = 'hidden';
    state = 'today';
  }

  return {
    play, hurry, reset,
    get active() { return !!run; },
    get state() { return state; },
    // stops listening; a dive still running lands at its end first, so no loop is left behind
    destroy() { if (run) end(run); removeEventListener('resize', onResize); },
  };
}
