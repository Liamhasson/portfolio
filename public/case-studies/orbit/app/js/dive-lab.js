// The dive lab page (dive.html): a copy of Today's first-class card, the class board behind it, and
// js/dive-player.js between them: the card spreads like water from Start and becomes the board. The lab strip (Try, Replay, Slow ×4, Reduced motion) is for review only.
import { createOrbit } from './orbit.js';
import { DEFAULTS } from './settings.js';
import { spotFor, visibleRect, restDown } from './place.js';
import { drawSketch } from './pencil.js';
import { movesAt } from './lineboard.js';
import { HISTORY_ART_V2 } from './lessons/history-art-v2.js';
import { createDive } from './dive-player.js';
import { buzzOnce } from './haptics.js';
import { createSwellWave } from './swell-wave.js';
import { SWELL, SWELL_BEFORE } from './dive.js';

// ---------- the swell's timing: the app's, and the one before (Liam, 5 Dec 2026) ----------
// Now: the app's (js/dive.js SWELL: 1100 ms, gentle in and out; Liam's pick, B of the lab's tries).
// Before: 700 ms with a quick surge ("goes too fast"). ?try=before picks it on load; Try switches.
const TRIES = { now: SWELL, before: SWELL_BEFORE };
const ORDER = Object.keys(TRIES);
let tryKey = new URLSearchParams(location.search).get('try') || 'now';
if (!TRIES[tryKey]) tryKey = 'now';

let reduce = false;
try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* old browser */ }

const $ = id => document.getElementById(id);
const panel = $('today'), board = $('board'), lineEl = $('line'), inner = $('inner');
const settings = { ...DEFAULTS, cycle: false, interactive: false };   // the lab's Old spheres switch turns settings.follow off
const orbit = createOrbit({ canvas: $('c'), lineEl, settings, reduceMotion: reduce });

// ---------- the class's first sketch (the stand-in class), drawn the way flow.js sketchCanvas draws it ----------
const SPEC = HISTORY_ART_V2.rome_lands, PAD = 14, INK = { ink: '#dfe2ee', accent: '#ff8a4c' };
function drawArt(c, cssW) {
  const dpr = Math.min(2, devicePixelRatio || 1), k = cssW / (SPEC.w + PAD * 2);
  c.width = Math.round((SPEC.w + PAD * 2) * k * dpr); c.height = Math.round((SPEC.h + PAD * 2) * k * dpr);
  const g = c.getContext('2d');
  g.setTransform(k * dpr, 0, 0, k * dpr, PAD * k * dpr, PAD * k * dpr);
  drawSketch(g, SPEC, 1, INK);
  const mv = movesAt(SPEC, 0);
  if (mv) drawSketch(g, mv, 1, INK);
}
const BIG_W = Math.min(innerWidth * 0.92, 560);
drawArt($('bigArt'), BIG_W);
$('bigArt').style.borderRadius = `${BIG_W / 8}px`;

// ---------- the card's words, copied onto the board: they fade while the card swells ----------
const words = $('card').cloneNode(true);
words.removeAttribute('id'); words.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
words.classList.add('words'); words.setAttribute('aria-hidden', 'true');
words.querySelectorAll('button').forEach(b => { b.tabIndex = -1; });
board.insertBefore(words, $('edge').parentNode);

// ---------- Orbit's two spots: Today's top band, and low on the board ----------
const LINE_H = 52;
const env = screen => {
  const w = innerWidth, h = innerHeight;
  return { screen, w, h, vis: visibleRect({ w, h, vv: window.visualViewport || null }), lineH: LINE_H, mood: 'calm' };
};
const asPlace = sp => ({ x: sp.x, y: sp.y, scale: sp.s / Math.min(innerWidth, innerHeight) });
const fromSpot = () => asPlace(spotFor(env('personal')));
const toSpot = () => asPlace(spotFor(env('board')));

const onBoard = () => dive.state === 'board';
function layout() {
  const sp = spotFor(env('personal'));
  const lineTop = sp.y + restDown('calm') * sp.s + 6;
  lineEl.style.top = `${Math.round(lineTop)}px`;
  inner.style.paddingTop = `${Math.round(lineTop + LINE_H + 10)}px`;
  if (!dive.active) orbit.setPlace(onBoard() ? toSpot() : fromSpot());
}

// ---------- the dive ----------
let slow = 1, dive = null, waveOn = true;
// the distortion wave on the card's edge (Liam, 27 Nov): Today bends ahead of it. Off: it shoves, as before.
const wave = createSwellWave({ canvas: $('wave'), root: panel, hide: () => [$('card')] });   // the card itself is the board now: never bent beside it
function makeDive() {
  if (dive) dive.destroy();                       // a dive still running lands at its end first
  dive = createDive({
    panel, board, orbit, reduce, slow, words, edge: $('edge'),
    push: [document.querySelector('.today-top')],          // the test chip is shoved up and away
    onFull: () => buzzOnce(),                              // a light tap when the card reaches the walls
    wave: waveOn ? wave : null,
    start: dive ? dive.state : 'today',
    tune: TRIES[tryKey],
  });
  window.diveLab = { get try() { return tryKey; }, get wave() { return wave; }, go: (dir, src) => go(dir, src), get active() { return dive.active; }, get onBoard() { return onBoard(); }, get dive() { return dive; } };
}
makeDive();
addEventListener('resize', layout);
layout();
orbit.setLine('Your first class is ready.');

const opts = src => ({ cardEl: $('card'), src, from: fromSpot, to: toSpot });
async function go(dir, src = null) {
  // a tap during a dive is caught by the player and hurries it; here only a dive from rest starts
  if (dive.active) return;
  lineEl.style.opacity = '0';
  if (dir === 'out') board.classList.remove('arrived');
  await dive.play(dir, opts(src));
  if (onBoard()) board.classList.add('arrived');
  else lineEl.style.opacity = '';
}
// the water spreads from where her finger touched the card (a keyboard's click: from Start)
$('card').addEventListener('click', e => go('in', e.detail > 0 ? { x: e.clientX, y: e.clientY } : null));
$('back').addEventListener('click', () => go('out'));

// ---------- the lab strip ----------
$('replay').addEventListener('click', async () => {
  if (dive.active) return;
  if (onBoard()) await go('out');
  await go('in');
});
const toggle = (id, on) => $(id).setAttribute('aria-pressed', on ? 'true' : 'false');
$('slow').addEventListener('click', () => { slow = slow === 1 ? 4 : 1; toggle('slow', slow > 1); makeDive(); });
$('rm').addEventListener('click', () => { reduce = !reduce; toggle('rm', reduce); makeDive(); });
// before / after: the spheres glued to him, as in the app before the Orbit lab
$('old').addEventListener('click', () => { settings.follow = !settings.follow; toggle('old', !settings.follow); });
$('wv').addEventListener('click', () => { waveOn = !waveOn; toggle('wv', waveOn); makeDive(); });
const showTry = () => { $('try').textContent = `Try: ${tryKey === 'now' ? 'Now' : 'Before'} · ${TRIES[tryKey].inMs} ms`; };
$('try').addEventListener('click', () => { tryKey = ORDER[(ORDER.indexOf(tryKey) + 1) % ORDER.length]; showTry(); makeDive(); });
showTry();
if (!wave) $('wv').hidden = true;                    // no WebGL here: it always shoves
toggle('rm', reduce);
