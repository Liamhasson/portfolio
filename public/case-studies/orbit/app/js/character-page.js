// The live character page (character.html): Orbit on his own, every mood one tap away.
// Spec §6.1. Nothing from the app's flow or state is loaded here.
import { createOrbit, MOODS } from './orbit.js';
import { installFeatures } from './features.js';
import { DEFAULTS } from './settings.js';
import { fit, footprint, visibleRect } from './place.js';
import { createMoveRunner } from './move-runner.js';
import { EVERYDAY, STRUGGLE, MOVES, PROUD_STYLES, IDLE_AFTER_MS, nextProudStyle, idlePick, isEmbedded } from './character.js';

let reduce = false;
try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* old browser */ }
const embedded = isEmbedded(window);

const canvas = document.getElementById('c');
const lineEl = document.getElementById('line');
const dock = document.querySelector('.moods');

// Inside the case study's frame there is no "Turn on motion": the button is taken out before motion
// installs, so motion finds nothing to show. The visitor gets "Open full screen" instead.
if (embedded) {
  document.documentElement.classList.add('embedded');   // a finger on the embed still scrolls the portfolio
  document.getElementById('motionBtn').remove();
  document.getElementById('full').hidden = false;
}

const settings = { ...DEFAULTS, cycle: false, interactive: !reduce, eyes: true };
const orbit = createOrbit({ canvas, lineEl, settings, reduceMotion: reduce });

// ---------- the pills ----------
let proudStyle = 'halo';
const styleLabel = s => (PROUD_STYLES.find(([id]) => id === s) || PROUD_STYLES[0])[1];
const buttons = new Map();

function pill(mood, label) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pill'; b.dataset.mood = mood; b.dataset.label = label;
  b.textContent = label; b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => { touched(); pick(mood); });
  buttons.set(mood, b);
  return b;
}
for (const [m, l] of EVERYDAY) document.getElementById('everyday').appendChild(pill(m, l));
for (const [m, l] of STRUGGLE) document.getElementById('struggle').appendChild(pill(m, l));

function pick(mood) {
  if (mood === 'proud') {
    // Proud again: the next way he celebrates (Halo, Burst, Stadium wave)
    if (orbit.mood === 'proud') proudStyle = nextProudStyle(proudStyle);
    orbit.setProudStyle(proudStyle);
    refit();
  } else {
    orbit.setMood(mood);
  }
  light(orbit.mood);
}

function light(mood) {
  for (const [m, b] of buttons) {
    const on = m === mood;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = m === 'proud' && on ? `${b.dataset.label} · ${styleLabel(proudStyle)}` : b.dataset.label;
  }
  if (MOODS.includes(mood)) last = mood;
}
orbit.on('mood', ({ mood }) => { light(mood); refit(); });
// low down, a new mood (or Proud's burst) can need a little more room: he glides to his spot for it,
// as in the app
function refit() {
  if (!spots.down) return;
  measure();
  runner.refit();
}

// ---------- where he stands ----------
// The area above his line, which sits right above the pills. His size comes from every mood's
// footprint at once (Proud's burst included), so he never grows or shrinks when the mood changes.
const FP = footprint(MOODS, 'burst');
const GAP = 8, MAX_S = 440;
const spots = { home: null, down: null };
// the Moves row's player (js/move-runner.js): it reads his spots every frame
const runner = createMoveRunner({
  show: p => orbit.setPlace(p), spotOf: w => spots[w], unit: () => Math.min(innerWidth, innerHeight), reduce,
});
function measure() {
  const w = innerWidth, h = innerHeight;
  const dockTop = dock.getBoundingClientRect().top;
  lineEl.style.bottom = `${Math.round(h - dockTop + GAP)}px`;
  const lineTop = lineEl.getBoundingClientRect().top;
  const vis = visibleRect({ w, h, vv: window.visualViewport || null });
  const rect = { left: vis.left + 12, right: vis.right - 12, top: vis.top + (embedded ? 52 : 56), bottom: Math.min(vis.bottom, lineTop - GAP) };
  const home = fit({ x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2, s: MAX_S }, rect, FP);
  // his low spot for the moves (like his place in a class): his own size, at the bottom of his room,
  // fitted to the mood he is in (as the app's spots are), so it shifts a little when his mood changes
  const down = fit({ x: home.x, y: rect.bottom, s: home.s }, rect, footprint([orbit.mood], proudStyle));
  const unit = Math.min(w, h), asPlace = p => ({ x: p.x, y: p.y, scale: p.s / unit });
  spots.home = asPlace(home); spots.down = asPlace(down);
}
function place() { measure(); runner.settle(); }
addEventListener('resize', place);
if (window.visualViewport) visualViewport.addEventListener('resize', place);
if (typeof ResizeObserver === 'function') new ResizeObserver(place).observe(dock);
place();

// ---------- idle ----------
// Left alone at Calm, he plays one mood by himself, then comes back. A mood the visitor picked stays.
let last = 'calm', idleTimer = 0, backTimer = 0;
function touched() {
  clearTimeout(idleTimer); clearTimeout(backTimer);
  idleTimer = setTimeout(idle, IDLE_AFTER_MS);
}
function idle() {
  if (orbit.mood !== 'calm') return;            // the visitor's own pick stays until they touch again
  const m = idlePick(last);
  pick(m);
  backTimer = setTimeout(() => { if (orbit.mood === m) pick('calm'); touched(); }, 3000);
}
addEventListener('pointerdown', touched, { passive: true });
addEventListener('keydown', touched);

pick('calm');
touched();

// ---------- moves: how he travels in the app (js/moves.js), played here ----------
const moveRow = document.getElementById('moves');
for (const [id, label] of MOVES) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pill move'; b.dataset.move = id; b.textContent = label; b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => { touched(); play(id, b); });
  moveRow.appendChild(b);
}
async function play(id, button) {
  for (const b of moveRow.querySelectorAll('.move')) b.setAttribute('aria-pressed', b === button ? 'true' : 'false');
  if (await runner.play(id)) button.setAttribute('aria-pressed', 'false');   // false: a newer move took over
}

// ---------- touch, tilt and shake ----------
if (!reduce) {
  await installFeatures([
    { name: 'motion', load: () => import('./motion.js') },
    { name: 'haptics', load: () => import('./haptics.js') },
    { name: 'gestures', load: () => import('./gestures.js') },
  ], { orbit, settings, lab: null, reduceMotion: reduce });
}
