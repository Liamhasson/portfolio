// The spheres lab page (spheres.html, 27 Nov 2026): Orbit's spheres with one action per mood (js/field.js,
// drawn by js/orbit.js when settings.field is on). Tap a mood; Before shows today's spheres; Slow ×4 is
// for review. Reduced motion follows the phone's setting.
import { createOrbit } from './orbit.js';
import { DEFAULTS } from './settings.js';

let reduce = false;
try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* old browser */ }
const $ = id => document.getElementById(id);
const settings = { ...DEFAULTS, cycle: false, interactive: false, eyes: true, field: true, timeScale: 1 };
const orbit = createOrbit({ canvas: $('c'), lineEl: $('line'), settings, reduceMotion: reduce });

// his place: the middle of the stage, big enough to see each sphere; his line under his spheres.
// Laid out again only when the width changes (iOS fires resize as its toolbar shows and hides).
let laidW = 0;
function layout() {
  if (innerWidth === laidW) return;
  laidW = innerWidth;
  const w = innerWidth, h = innerHeight, stage = Math.round(Math.min(h * 0.56, w * 1.25));
  $('stage').style.setProperty('--stage', `${stage}px`);
  const scale = Math.min(0.78, (stage * 0.62) / Math.min(w, h));
  const s = Math.min(w, h) * scale, R = s * 0.11, y = stage * 0.42;
  orbit.setPlace({ x: w / 2, y, scale });
  const top = y + R * 3.3;
  $('line').style.top = `${Math.round(top)}px`;
  orbit.setFloor(top);
}

const MOODS = [
  ['calm', 'Waiting'], ['search', 'Searching'], ['stuck', 'Another way'], ['explain', 'Explaining'],
  ['think', 'She’s thinking'], ['focus', 'Slow down'], ['wrong', 'Wrong answer'], ['combo', 'Showing off'],
  ['recovered', 'Back on track'], ['proud:halo', 'Proud: halo'], ['proud:burst', 'Proud: burst'], ['proud:wave', 'Proud: wave'],
  ['shelter', 'Quick win first'], ['sleep', 'Asleep'],
];
const SAYS = {
  calm: 'Three rings, each its own speed.', search: 'A sweep across everything he knows.', stuck: 'Twisted apart, then solved.',
  explain: 'A constellation wires itself.', think: 'Down to three, slow and close.', focus: 'Pulled in tight.',
  wrong: 'They stop short, then carry on.', combo: 'Fast enough to blur.', recovered: 'Burst into many, back to a few.',
  proud: 'His celebration, in spheres.', shelter: 'A ring wrapped round him.', sleep: 'Slow, low and faint.',
};
const buttons = [];
for (const [key, name] of MOODS) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'mood'; b.textContent = name; b.setAttribute('aria-pressed', key === 'calm' ? 'true' : 'false');
  b.addEventListener('click', () => {
    const [mood, style] = key.split(':');
    if (orbit.mood === mood && (!style || style === orbit.proudStyle)) return;   // already playing: let it run
    if (style) orbit.setProudStyle(style);
    orbit.setMood(mood);
    buttons.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    $('played').textContent = SAYS[mood];
  });
  buttons.push(b); $('moods').append(b);
}

const toggle = (id, on) => $(id).setAttribute('aria-pressed', on ? 'true' : 'false');
$('before').addEventListener('click', () => { settings.field = !settings.field; toggle('before', !settings.field); });
$('slow').addEventListener('click', () => { settings.timeScale = settings.timeScale === 1 ? 0.25 : 1; toggle('slow', settings.timeScale < 1); });

$('played').textContent = SAYS.calm;
layout();
addEventListener('resize', layout);
