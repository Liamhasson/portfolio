// Boot: settings → Orbit → lab (only with ?lab) → feature modules (the class flow is one of them).
import { loadSettings } from './settings.js';
import { createOrbit } from './orbit.js';
import { installFeatures } from './features.js';
import { createState } from './state.js';

function safeLocalStorage() {
  try { return window.localStorage; } catch (e) { return null; }
}

const isLab = new URLSearchParams(location.search).has('lab');
const settings = loadSettings(safeLocalStorage(), isLab);
// her saved test, date, wrong answers and last class (js/state.js); flow.js reads it only through this.
// A flow-map link (?screen=, js/links.js) gets its own state in memory instead, so it never touches hers.
// Without ?screen=, links.js is never loaded and this is the same line as before.
const linkMod = new URLSearchParams(location.search).has('screen') ? await import('./links.js') : null;
const link = linkMod ? linkMod.parseLink(location.search) : null;
const state = link ? linkMod.linkState(link) : createState(safeLocalStorage());
const links = link ? linkMod.createLinks(link) : null;
let reduceMotion = false;
try { reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* old browser */ }

const orbit = createOrbit({
  canvas: document.getElementById('c'),
  lineEl: document.getElementById('line'),
  settings,
  reduceMotion,
});

let lab = null;
if (isLab) {
  window.orbit = orbit; // handy for poking at him from the browser console in the lab
  try {
    lab = (await import('./lab.js')).mountLab({ orbit, settings });
  } catch (e) {
    console.warn('Orbit: lab failed to load', e);
  }
}

// Loaded one by one so a broken feature (even a load-time error) can't blank the page.
await installFeatures([
  { name: 'motion', load: () => import('./motion.js') },
  { name: 'haptics', load: () => import('./haptics.js') },
  { name: 'gestures', load: () => import('./gestures.js') },
  // Round 2: the class flow. Last, so it can build on the others; if it fails, round 1 is untouched.
  { name: 'flow', load: () => import('./flow.js') },
], { orbit, settings, lab, reduceMotion, state, ...(links ? { links } : {}) });

if (links) links.run();

// Android's install prompt arrives early: kept for the "Install Orbit" buttons (flow.js)
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__orbitInstall = e; });

// Installable (22 Nov 2026): the service worker (sw.js) lets Orbit open from the Home Screen, even without
// a signal. Once installed, ask the browser to keep her progress; in a plain tab nothing is asked, so no
// browser ever shows a prompt for it. Neither step can break the app.
try {
  if ('serviceWorker' in navigator && !isLab) navigator.serviceWorker.register('sw.js').catch(() => {});
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (installed && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
} catch (e) { /* an old browser: Orbit works the same, it just can't be installed */ }
