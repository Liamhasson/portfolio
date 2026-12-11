// The distortion wave on the swell into a class: Orbit's one signature motif (js/wavegl.js, as on a
// right answer), given here as a taste (Liam, 27 Nov 2026). A picture of Today (js/snap.js) is bent on
// a canvas that sits between Today and the board, so only what the swelling card presses into bends,
// blurs and splits into colour; the card then covers it. The front's shape and strength: js/dive.js
// skinAt. js/dive-player.js decides, per dive, whether the picture was ready in time.
//
//   const wave = createSwellWave({ canvas, root, hide });   // null without WebGL: the dive shoves instead
//   wave.prepare()   take the picture (about 40 ms once the fonts are in); resolves true when ready
//   wave.render(d, view, t, tune) / wave.stop()   tune: js/dive.js SWELL, or the lab's try
import { snap, embedFonts } from './snap.js';
import { createWaveGL, waveStyle } from './wavegl.js';
import { skinAt } from './dive.js';

// the wave of two right answers in a row, its colour kept close to the edge it rides
const STYLE = { ...waveStyle(2), lead: 30 };

export function createSwellWave({ canvas, root, hide = () => [] }) {
  let gl = null;
  try { gl = createWaveGL(canvas); } catch { gl = null; }
  if (!gl) return null;
  embedFonts();                                     // once, early: then a picture takes ~40 ms
  let ready = false, run = 0, pending = null, at = 0;
  canvas.style.opacity = '0';
  function size() {
    const dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    return { w, h, dpr };
  }
  return {
    // one picture per tap: a picture already on its way (taken as her finger came down) is used
    prepare() {
      if (pending && performance.now() - at < 1000) return pending;
      at = performance.now();
      return (pending = take());
    },
    get ready() { return ready; },
    render(d, view, t, tune) {
      if (!ready) return;
      canvas.style.opacity = '1';
      gl.render(skinAt(d, view, t, tune), STYLE);
    },
    stop() { run++; ready = false; pending = null; gl.clear(); canvas.style.opacity = '0'; },
  };
  async function take() {
    const mine = ++run;
    ready = false;
    const { w, h, dpr } = size();
    try {
      const pic = await snap(root, { w, h, scale: dpr, hide: hide() });
      if (mine !== run) return false;               // stopped while the picture was being taken
      gl.setPicture(pic, w, h, STYLE.blur);
      ready = true;
    } catch (e) { console.warn('swell wave: no picture', e); }
    return ready;
  }
}
