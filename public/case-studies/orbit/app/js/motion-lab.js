// The motion bank lab page (motion.html, Orbit's world step 3, 27 Nov 2026): presses (js/press.js),
// Orbit noticing taps, and his reaction bank (js/reactions.js). Answering plays the real thing: a right
// answer, then two and three in a row, or a wrong one. The Moments grid plays any moment and shows which
// variation came up. The lab strip (Slow ×4) is for review only; reduced motion follows the phone's setting.
import { createOrbit } from './orbit.js';
import { DEFAULTS } from './settings.js';
import { spotFor, visibleRect, restDown } from './place.js';
import { attachPress } from './press.js';
import { createReactor, MOMENTS } from './reactions.js';
import { buzzOnce } from './haptics.js';

let reduce = false;
try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* old browser */ }
const $ = id => document.getElementById(id);
const settings = { ...DEFAULTS, cycle: false, interactive: false, eyes: true };
const orbit = createOrbit({ canvas: $('c'), lineEl: null, settings, reduceMotion: reduce });
const tick = () => buzzOnce();
let slow = 1;

// ---------- his spot: the top band, his line under him ----------
const LINE_H = 52;
function spot() {
  const v = visibleRect({ w: innerWidth, h: innerHeight, vv: window.visualViewport || null });
  const s = spotFor({ screen: 'learn', w: innerWidth, h: innerHeight, vis: v, lineH: LINE_H, mood: 'calm' });
  return { x: s.x, y: s.y, scale: s.s / Math.min(innerWidth, innerHeight), s: s.s };
}
function layout() {
  const s = spot();
  $('main').style.paddingTop = `${Math.round(s.y + restDown('calm') * s.s + 6)}px`;
  if (!reactor.playing) orbit.setPlace(s);
}
// the page scrolls under him: he stays in his band (fixed canvas)
const reactor = createReactor({ orbit, spotOf: () => spot(), reduce, slow: () => slow });

// ---------- he notices where your finger lands ----------
let noticeTimer = 0;
document.addEventListener('pointerdown', e => {
  if (reactor.playing || !orbit.pose) return;
  orbit.pose.look = { x: e.clientX, y: e.clientY };
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { if (!reactor.playing) orbit.pose.look = null; }, 650);
}, { passive: true });

// ---------- the question: right, two and three in a row, or wrong ----------
const ANSWERS = [['Emperor Claudius', true], ['Julius Caesar', false], ['King Alfred', false], ['William, Duke of Normandy', false]];
let streak = 0, answered = false;
const LINES = {
  right: 'Yes, Claudius.', two: 'Two in a row.', three: 'Three in a row. On a roll.',
  wrong: 'Close, but that was 55 BC. Claudius came in AD 43.',
};
function drawAnswers() {
  answered = false;
  const box = $('answers');
  box.replaceChildren();
  const order = [...ANSWERS].sort(() => Math.random() - 0.5);
  for (const [label, right] of order) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'answer'; b.textContent = label;
    attachPress(b, 'answer', { tick, reduce });
    b.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      // the right one shows, whatever she picked
      box.querySelectorAll('.answer').forEach(x => x.classList.add(ANSWERS.find(a => a[0] === x.textContent)[1] ? 'ok' : 'no'));
      if (right) { streak++; const m = streak >= 3 ? 'three' : streak === 2 ? 'two' : 'right'; show(m, reactor.play(m)); orbit.setLine(LINES[m]); }
      else { streak = 0; show('wrong', reactor.play('wrong')); orbit.setLine(LINES.wrong); }
      $('line').textContent = orbit.line;
    });
    box.append(b);
  }
}
$('next').addEventListener('click', () => { drawAnswers(); $('line').textContent = 'Same question, shuffled.'; });
attachPress($('next'), 'primary', { tick, reduce });

// ---------- the moments ----------
const NAMES = { right: 'Right', wrong: 'Wrong', two: 'Two in a row', three: 'Three in a row', start: 'Start a class', done: 'Class done', back: 'Back after a break', idle: 'Idle' };
const show = (m, r) => { $('played').textContent = r ? `${NAMES[m]}: ${r.id}` : ''; };
for (const m of MOMENTS) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'moment'; b.textContent = NAMES[m];
  attachPress(b, 'card', { tick, reduce });
  b.addEventListener('click', () => show(m, reactor.play(m)));
  $('moments').append(b);
}
attachPress($('card'), 'card', { tick, reduce });
document.querySelectorAll('.chip').forEach(c => attachPress(c, 'chip', { tick, reduce }));

// ---------- the tabs ----------
const TABS = [
  ['Today', '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>'],
  ['Path', '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>'],
  ['Learn', '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z"/>'],
  ['Practice', '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>'],
  ['Notes', '<rect x="6" y="3" width="13" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/>'],
];
TABS.forEach(([name, icon], i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'tab'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === 2 ? 'true' : 'false');
  b.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg><span>${name}</span>`;
  attachPress(b, 'tab', { tick, reduce, target: b.querySelector('svg') });
  b.addEventListener('click', () => $('tabs').querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t === b ? 'true' : 'false')));
  $('tabs').append(b);
});

// ---------- the lab strip ----------
const toggle = (id, on) => $(id).setAttribute('aria-pressed', on ? 'true' : 'false');
$('slow').addEventListener('click', () => { slow = slow === 1 ? 4 : 1; toggle('slow', slow > 1); });

drawAnswers();
layout();
addEventListener('resize', layout);
