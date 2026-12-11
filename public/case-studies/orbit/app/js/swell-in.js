// The swell into a class, in the app (Liam, 27 Nov 2026). Tap Start on Today's Up next card: Start
// presses in, the card spreads like water from her finger until it fills the screen
// (js/dive-player.js), Today bends ahead of its edge (js/swell-wave.js, the distortion wave) and Orbit
// makes his one jump (js/moves.js) to his place in the class. The moment the card fills the screen,
// the class starts under it: the card has turned into the page's own colour, so the board just lets
// go. The question writes itself, Orbit settles into his spot (js/place.js put: a glide, never a
// snap), then his line and the answers rise in. The card has no picture (Liam: a picture that isn't
// there once you're in makes no sense).
// Tuned in the lab (dive.html) first; on for everyone since Liam's OK (27 Nov 2026).
//
//   const swell = createSwellIn({ ui, panel, orbit, from, to, land, push, reduce });
//   swell.warm(cardEl)      her finger is down on Start: the picture of Today is taken now
//   swell.play(up, cardEl, src)   up: Today's Up next ({ go }); src: where she tapped ({x, y}, or null:
//                                  Start's middle); resolves when the class has arrived
//
// orbit: { setPlace } (flow.js holds him there while the dive plays); from / to: his spot on Today and
// in the class, { x, y, scale }; land(): the class has started, flow.js takes Orbit back from where the
// jump left him (called again at the end, so it must do nothing the second time); push(): what is
// shoved if there is no wave.
import { createDive } from './dive-player.js';
import { createSwellWave } from './swell-wave.js';
import { buzzOnce } from './haptics.js';

const PAGE_RGB = [0x0d, 0x10, 0x20];   // --bg: what the class starts on
const LEAVE_MS = 380;                  // Today's own exit (styles.css .panel) is over by then: until then it stays hidden
const ARRIVE_MS = 700;                 // the answers have risen in by then
const SVG = 'http://www.w3.org/2000/svg';

export function createSwellIn({ ui, panel, orbit, from, to, land, push = () => [], reduce = false, doc = document, makeWave = createSwellWave }) {
  const make = (tag, cls) => { const e = doc.createElement(tag); e.className = cls; e.setAttribute('aria-hidden', 'true'); return e; };
  const waveCanvas = make('canvas', 'swell-wave'), board = make('section', 'swell-board');
  // the card's orange outline, drawn along the water's edge
  const outline = doc.createElementNS(SVG, 'svg'), edge = doc.createElementNS(SVG, 'path');
  outline.setAttribute('class', 'swell-edge'); outline.setAttribute('aria-hidden', 'true'); outline.append(edge);
  doc.body.append(waveCanvas, board);
  let card = null, busy = false;
  // the card itself becomes the board: it is never in the picture that bends beside it
  const wave = reduce ? null : makeWave({ canvas: waveCanvas, root: ui, hide: () => (card ? [card] : []) });
  // the picture can't show Today scrolled (snap.js copies it from the top): scrolled, it shoves instead
  const flat = () => !(panel.scrollTop > 0);
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function play(up, cardEl, src = null) {
    if (busy) return;
    busy = true; card = cardEl;
    const root = doc.documentElement;
    // the board's parts: a copy of the card's words (they lift and fade) and its outline
    const words = cardEl.cloneNode(true);
    words.classList.add('words');
    for (const n of [words, ...words.querySelectorAll('[id]')]) n.removeAttribute('id');
    words.querySelectorAll('button').forEach(b => { b.tabIndex = -1; });
    board.replaceChildren(words, outline);
    const dive = createDive({
      panel, board, orbit, reduce, words, edge, push: push().filter(el => el && el !== cardEl),
      wave: wave && flat() ? wave : null, boardRGB: PAGE_RGB, onFull: () => buzzOnce(),
    });
    root.classList.add('swelling');
    try {
      await dive.play('in', { cardEl, src, from, to });
      // full: the class starts under the card, which is now the page's own colour, so it just lets go
      root.classList.add('arriving');
      up.go();
      land();
      board.style.background = 'transparent';   // the class shows; Today stays hidden while it leaves
      await wait(LEAVE_MS);
      dive.reset();                       // the board goes, Today's panel is itself again (the class hid it)
      await wait(ARRIVE_MS - LEAVE_MS);
    } finally {
      land();                             // (again, harmlessly) so Orbit is never left held
      dive.reset();                       // (again) so a class that failed to start never leaves a blank board
      dive.destroy();
      root.classList.remove('swelling', 'arriving');
      board.replaceChildren(); board.style.background = '';
      card = null; busy = false;
    }
  }

  // her finger is on Start: take the picture of Today now, so it is ready before the card starts to swell
  function warm(cardEl) {
    if (!wave || busy || !flat()) return;
    card = cardEl;
    wave.prepare();
  }

  return { play, warm, get busy() { return busy; } };
}
