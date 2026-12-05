// The Ring lab page (ring.html, Orbit's world step 2, 27 Nov 2026): the five tabs as panels on an arc
// around her (js/ring-player.js). Tap a tab: the ring turns round her, the panel lands flat, Orbit hops.
// The panels hold today's content as stand-ins. The lab strip (fps, Slow ×4, Reduced) is for review only.
import { createOrbit } from './orbit.js';
import { DEFAULTS } from './settings.js';
import { spotFor, visibleRect, restDown } from './place.js';
import { createRing } from './ring-player.js';
import { createFpsMeter } from './fps.js';

let reduce = false;
try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* old browser */ }

const $ = id => document.getElementById(id);
const panels = [...document.querySelectorAll('.panel')];
const settings = { ...DEFAULTS, cycle: false, interactive: false, eyes: true };
const orbit = createOrbit({ canvas: $('c'), lineEl: null, settings, reduceMotion: reduce });

// ---------- his spot: the top band of the panel in front, his line just under him ----------
const LINE_H = 52;
// every panel has the same box; offset* ignore transforms, so it's the box she sees at rest even while
// the Ring is turned (getBoundingClientRect would measure a panel mid-turn)
const box = () => { const p = panels[0]; return { left: p.offsetLeft, right: p.offsetLeft + p.offsetWidth, top: p.offsetTop, bottom: p.offsetTop + p.offsetHeight }; };
function spot() {
  const r = box(), v = visibleRect({ w: innerWidth, h: innerHeight, vv: window.visualViewport || null });
  const vis = { left: Math.max(v.left, r.left), right: Math.min(v.right, r.right), top: Math.max(v.top, r.top) + 6, bottom: Math.min(v.bottom, r.bottom) };
  return spotFor({ screen: 'learn', w: innerWidth, h: innerHeight, vis, lineH: LINE_H, mood: 'calm' });
}
const unit = () => Math.min(innerWidth, innerHeight);
const place = () => { const s = spot(); return { x: s.x, y: s.y, scale: s.s / unit() }; };
function layout() {
  const s = spot(), top = box().top;
  // the line sits just under him, inside each panel (it travels with its panel)
  const pad = Math.round(s.y + restDown('calm') * s.s + 6 - top);
  for (const p of panels) p.querySelector('[data-top]').style.paddingTop = `${pad}px`;
}

// ---------- the tabs ----------
const TABS = [
  ['Today', '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>'],
  ['Path', '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>'],
  ['Learn', '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z"/>'],
  ['Practice', '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>'],
  ['Notes', '<rect x="6" y="3" width="13" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/>'],
];
const tabEls = TABS.map(([name, icon], i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'tab'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false');
  b.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg><span>${name}</span>`;
  b.addEventListener('click', () => { select(i); ring.go(i); });
  $('tabs').append(b);
  return b;
});
const select = i => tabEls.forEach((b, j) => b.setAttribute('aria-selected', j === i ? 'true' : 'false'));

// ---------- the ring ----------
let slow = 1, ring = null;
function makeRing() {
  const start = ring ? ring.target : 0;
  if (ring) ring.destroy();                                // the old one stops before the new one starts
  ring = createRing({ panels, stage: $('stage'), orbit, spotOf: place, reduce, slow, start, onArrive: i => select(i) });
  orbit.setPlace(place());
  window.ringLab = { get ring() { return ring; } };
}
layout();
makeRing();
select(0);
addEventListener('resize', () => { layout(); ring.relayout(); orbit.setPlace(place()); });

// ---------- the lab strip ----------
const toggle = (id, on) => $(id).setAttribute('aria-pressed', on ? 'true' : 'false');
$('slow').addEventListener('click', () => { slow = slow === 1 ? 4 : 1; toggle('slow', slow > 1); makeRing(); });
$('rm').addEventListener('click', () => { reduce = !reduce; toggle('rm', reduce); makeRing(); });
toggle('rm', reduce);
// the phone's own reduced-motion setting, changed while the page is open
try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { reduce = e.matches; toggle('rm', reduce); makeRing(); }); } catch { /* old browser */ }
const fps = createFpsMeter(), fpsEl = $('fps');
let shown = 0;
(function tick(now) { fps.tick(now); if (now - shown > 500) { shown = now; fpsEl.textContent = `${fps.stats().fps} fps`; } requestAnimationFrame(tick); })(performance.now());
