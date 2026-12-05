// The stage the cutouts play on (js/cutouts.js), shared by the lab (cutouts.html) and the app (js/flow.js):
// the wave over a picture of the page, the dim, the big line under him, and the skip (a tap anywhere or any
// key; that tap does nothing else).
//
//   const stage = createCutoutStage({ orbit, spotOf, middleOf, setPlace, root, hide, layers, reduce, slow, buzz });
//   stage.play('three')  → resolves true when it's over (false if another took over or it was stopped)
//   stage.skip()         → he goes back from where he is
//   stage.stop()         → over at once (she left the screen)
//
// While one plays (and he travels: not with reduced motion) the page has html.cutting, and two numbers on
// :root for its own CSS: --cut-dim (0..1, how dimmed the page is) and --cut-page (how much of the real
// page under Orbit's own layer should show: 0 while the wave's picture of it is up, else 1 - 0.7 × dim).
// With reduced motion he stays put and the line is held under him: the page has html.cut-held instead, so
// its CSS can hide his own line there (one line at a time).
import { createCutouts, CUTOUTS } from './cutouts.js';
import { createWaveGL, waveStyle } from './wavegl.js';
import { snap, embedFonts } from './snap.js';

const DIM = 0.7;
const IGNORED_KEYS = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta']);

// A tap anywhere while one plays skips it, and that tap does nothing else; any key but a modifier or Tab
// skips too. A tap inside `ignore` (the lab's switches) is let through. Returns a way to stop listening.
export function skipTaps(events, { playing, skip, ignore = '.lab', now = () => globalThis.performance.now() }) {
  // a skip's click comes right after its tap; a stale flag (a long press with no click) never eats a later one
  let skipped = false, at = 0;
  const down = e => {
    skipped = false;
    if (!playing() || e.button !== 0 || (e.target && e.target.closest && e.target.closest(ignore))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    skip();
    skipped = true; at = now();
  };
  const cancel = () => { skipped = false; };
  const click = e => { const mine = skipped && now() - at < 1000; skipped = false; if (mine) { e.stopImmediatePropagation(); e.preventDefault(); } };
  const key = e => { if (!playing() || IGNORED_KEYS.has(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); skip(); };
  const on = [['pointerdown', down], ['pointercancel', cancel], ['click', click], ['keydown', key]];
  for (const [t, f] of on) events.addEventListener(t, f, { capture: true });
  return () => { for (const [t, f] of on) events.removeEventListener(t, f, { capture: true }); };
}

// The wave: a picture of the page (snap.js), rippled out from him on its own canvas.
// delay: ms to wait before the picture, so the page has settled (the app's answer bubbles swap in ~140 ms).
// A new start() while a picture is up keeps it on screen until the new one is ready (a takeover, a new screen).
function makeWave({ canvas, root, hide, background, view, delay = 0 }) {
  let gl = null;
  try { gl = createWaveGL(canvas); } catch { gl = null; }
  if (!gl) return null;
  embedFonts();                                   // once, early: then a picture takes ~40 ms
  const st = waveStyle(3);
  let ready = false, run = 0, fade = null;
  const wave = {
    get ready() { return ready; },
    async start() {
      const me = ++run;
      if (fade) { fade.cancel(); fade = null; }
      if (delay) await new Promise(r => setTimeout(r, delay));
      if (me !== run) return false;
      const { w, h } = view(), dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      let pic;
      try { pic = await snap(root, { w, h, scale: dpr, hide: hide(), background }); } catch { return false; }
      if (me !== run) return false;
      const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; }
      gl.setPicture(pic, w, h, st.blur);
      ready = true; canvas.style.opacity = '1';
      return true;
    },
    render(S, style) { if (ready) gl.render(S, style || st); },
    stop() {
      run++; ready = false;
      if (canvas.style.opacity === '0') return;
      const f = fade = canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out' });
      f.onfinish = () => { if (fade === f) { fade = null; gl.clear(); } };
      canvas.style.opacity = '0';
    },
  };
  return wave;
}

export function createCutoutStage({ orbit, spotOf, middleOf, setPlace = null, doc = globalThis.document, events = globalThis,
  root = doc && doc.body, hide = [], background = '#0d1020', layers = { wave: 5, scrim: 6, line: 8 }, ignore = '.lab',
  reduce = false, slow = () => 1, buzz = () => {}, wave: useWave = true, snapDelay = 0,
  raf = cb => requestAnimationFrame(cb), caf = id => cancelAnimationFrame(id),
  view = () => ({ w: innerWidth, h: innerHeight }) }) {
  const fixed = z => `position:fixed; z-index:${z}; pointer-events:none;`;
  const canvas = doc.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = `${fixed(layers.wave)} left:0; top:0; opacity:0`;
  const scrim = doc.createElement('div');
  scrim.setAttribute('aria-hidden', 'true');
  scrim.style.cssText = `${fixed(layers.scrim)} inset:0; background:${background}; opacity:0`;
  const lineEl = doc.createElement('p');
  lineEl.className = 'cut';
  lineEl.setAttribute('aria-live', 'polite');
  lineEl.style.cssText = `${fixed(layers.line)} left:16px; right:16px; margin:0 auto; text-align:center; opacity:0`;
  for (const n of [canvas, scrim, lineEl]) doc.body.appendChild(n);
  const rootStyle = doc.documentElement.style;

  const wave = useWave ? makeWave({ canvas, root, background, view, delay: snapDelay, hide: () => [canvas, scrim, lineEl, orbit.canvas, ...hide].filter(Boolean) }) : null;
  // His face while one plays is the cutout's. If the app sets his mood meanwhile (the end screen comes in under
  // it), the cutout's face is put back at once and he lands on the app's mood when it ends, not on the one
  // from before her answer.
  let own = false, cutFace = null, landOn = null;
  const face = m => { own = true; try { orbit.setFace(m); } finally { own = false; } };
  const ownFace = m => {
    if (cutouts && cutouts.playing) cutFace = m;
    else if (landOn) { m = landOn; landOn = null; cutFace = null; }     // the end: the app's latest mood
    face(m);
  };
  if (orbit.on) orbit.on('mood', ({ mood }) => {
    if (own || !cutouts || !cutouts.playing) return;
    landOn = mood;
    if (cutFace) face(cutFace);
  });
  // the stage places him through setPlace (the app: its own override), everything else goes to Orbit
  const driven = new Proxy(orbit, { get: (o, k) => (k === 'setPlace' && setPlace ? setPlace : k === 'setFace' ? ownFace : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
  let dimNow = 0;
  const paint = () => {
    rootStyle.setProperty('--cut-dim', String(dimNow));
    rootStyle.setProperty('--cut-page', String(wave && wave.ready ? 0 : 1 - DIM * dimNow));
  };
  const onDim = d => { dimNow = d; scrim.style.opacity = String(DIM * d); paint(); };
  paint();

  let cutouts = null, isReduced = reduce;
  function build() {
    cutouts = createCutouts({ orbit: driven, spotOf, middleOf, lineEl, wave: isReduced ? null : wave, reduce: isReduced, slow, buzz, onDim, raf, caf, view,
      unit: () => { const { w, h } = view(); return Math.min(w, h); } });
  }
  build();

  // under him while he's big in the middle (his head and the ring round it); under his spot with reduced motion
  function placeLine(name) {
    const { w, h } = view(), spot = spotOf(), mid = middleOf();
    const R = isReduced ? (orbit.geometry ? orbit.geometry().R : 0.11 * Math.min(w, h) * spot.scale) : 0.15 * Math.min(w, h) * (CUTOUTS[name].size || 1);
    lineEl.style.top = `${Math.round(isReduced ? spot.y + R * 2.4 : mid.y + R * 2.1)}px`;
  }
  const settle = () => { if (!cutouts.playing) { doc.documentElement.classList.remove('cutting'); doc.documentElement.classList.remove('cut-held'); onDim(0); } };
  function play(name, opts = {}) {
    if (!CUTOUTS[name]) return Promise.resolve(false);
    if (!cutouts.playing) { landOn = null; cutFace = null; }
    placeLine(name);
    doc.documentElement.classList.add(isReduced ? 'cut-held' : 'cutting');
    return cutouts.play(name, opts).then(ok => { settle(); return ok; });
  }
  const skip = () => cutouts.skip();
  function stop() { if (cutouts.playing) cutouts.stop(); settle(); }
  // the page under it changed (a new screen came in): a new picture for the wave, the old one up meanwhile
  function refresh() { if (wave && cutouts.playing && !isReduced) wave.start(); }
  skipTaps(events, { playing: () => !!cutouts.playing, skip, ignore });

  return {
    play, skip, stop, refresh,
    setReduce(v) { if (cutouts.playing) cutouts.stop(); isReduced = !!v; build(); settle(); },
    get playing() { return cutouts.playing; },
    get lastVersion() { return cutouts.lastVersion; },
    get lineEl() { return lineEl; },
  };
}
