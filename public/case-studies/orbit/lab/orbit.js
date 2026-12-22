// The case study's Orbit lab: the app's own engine (../app, a snapshot that is never edited) on a page of its own.
// Unlike the app's character page he waits for a tap (Liam, 23 Dec 2026: by himself he read as a video), he stands
// larger, and a button's words never change, so the buttons never move.
import { createOrbit, MOODS } from '../app/js/orbit.js';
import { installFeatures } from '../app/js/features.js';
import { DEFAULTS } from '../app/js/settings.js';
import { fit, footprint } from '../app/js/place.js';
import { createMoveRunner } from '../app/js/move-runner.js';
import { EVERYDAY, STRUGGLE, MOVES, nextProudStyle, isEmbedded } from '../app/js/character.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const lineEl = $('line'), dock = document.querySelector('.dock');
if (isEmbedded(window)) { document.documentElement.classList.add('embedded'); $('full').hidden = false; }

const settings = { ...DEFAULTS, cycle: false, interactive: !reduce, eyes: true };
const orbit = createOrbit({ canvas: $('c'), lineEl, settings, reduceMotion: reduce });

// ---------- the buttons ----------
const button = (row, label, data, onTap) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pill'; b.textContent = label; b.setAttribute('aria-pressed', 'false');
  Object.assign(b.dataset, data);
  b.addEventListener('click', () => onTap(b));
  $(row).appendChild(b);
  return b;
};
const moods = new Map();
for (const [row, list] of [['everyday', EVERYDAY], ['struggle', STRUGGLE]]) for (const [m, label] of list) moods.set(m, button(row, label, { mood: m }, () => pick(m)));
const moves = MOVES.map(([id, label]) => button('moves', label, { move: id }, async (b) => {
  for (const o of moves) o.setAttribute('aria-pressed', String(o === b));
  if (await runner.play(id)) b.setAttribute('aria-pressed', 'false');   // false: a newer move took over
}));

let proud = 'halo';
function pick(mood) {
  if (mood === 'proud') {
    if (orbit.mood === 'proud') proud = nextProudStyle(proud);   // again: the next way he celebrates
    orbit.setProudStyle(proud);
  } else orbit.setMood(mood);
  light(orbit.mood);
}
const light = (mood) => { for (const [m, b] of moods) b.setAttribute('aria-pressed', String(m === mood)); };
orbit.on('mood', ({ mood }) => { light(mood); if (spots.down) { measure(); runner.refit(); } });

// ---------- where he stands: the room above his line, as large as his highest jump allows ----------
const REACH = { l: 0.49, r: 0.49, u: 0.40, d: 0.28 }, TOP = 16, GAP = 8, MAX = 620;
const spots = { home: null, down: null };
const runner = createMoveRunner({ show: (p) => orbit.setPlace(p), spotOf: (w) => spots[w], unit: () => Math.min(innerWidth, innerHeight), reduce });
function measure() {
  const w = innerWidth, h = innerHeight, unit = Math.min(w, h);
  lineEl.style.bottom = `${Math.round(h - dock.getBoundingClientRect().top + GAP)}px`;
  const rect = { left: 0, right: w, top: TOP, bottom: lineEl.getBoundingClientRect().top - GAP };
  const home = fit({ x: w / 2, y: (rect.top + rect.bottom) / 2, s: MAX }, rect, REACH);
  const down = fit({ x: home.x, y: rect.bottom, s: home.s * 0.8 }, rect, footprint([MOODS.includes(orbit.mood) ? orbit.mood : 'calm'], proud));
  const as = (p) => ({ x: p.x, y: p.y, scale: p.s / unit });
  spots.home = as(home); spots.down = as(down);
}
const place = () => { measure(); runner.settle(); };
addEventListener('resize', place);
new ResizeObserver(place).observe(dock);
place();
pick('calm');

// ---------- touch, tilt and shake ----------
if (!reduce) {
  await installFeatures([
    { name: 'motion', load: () => import('../app/js/motion.js') },
    { name: 'haptics', load: () => import('../app/js/haptics.js') },
    { name: 'gestures', load: () => import('../app/js/gestures.js') },
  ], { orbit, settings, lab: null, reduceMotion: reduce });
}
