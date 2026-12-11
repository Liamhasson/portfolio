// The cutouts lab page (cutouts.html, 28 Nov 2026): a Practice question that tripped her up before, Orbit
// above it with his new spheres and eyes. Pick the right answer (You got it), or tap any of the eight moments
// (js/cutouts.js). Try another way hands over to Show me, the class's own drawing. A tap anywhere while it plays skips it. Slow ×4 and Reduced motion are for review.
import { createOrbit } from './orbit.js';
import { DEFAULTS } from './settings.js';
import { CUTOUTS } from './cutouts.js';
import { createCutoutStage } from './cutout-stage.js';
import { createCutoutRules } from './cutout-rules.js';
import { buzzOnce } from './haptics.js';
import { SAMPLE_MOCK } from './mock-sample.js';
import { drawSketch, sketchDuration } from './pencil.js';
import { HISTORY_ART_V2 } from './lessons/history-art-v2.js';

const $ = id => document.getElementById(id);
let reduce = false;
try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* old browser */ }
const settings = { ...DEFAULTS, cycle: false, interactive: false, eyes: true, field: true, timeScale: 1 };
const orbit = createOrbit({ canvas: $('c'), lineEl: $('line'), settings, reduceMotion: false });
const LINE = 'This one tripped you up before.';
orbit.setLine(LINE);

// ---------- the page: the question ----------
const Q = SAMPLE_MOCK.questions[0];
$('q').textContent = Q.text;
const answers = Q.choices.map(c => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'answer'; b.textContent = c.label;
  b.addEventListener('click', () => {
    if (cutouts.playing) return;
    answers.forEach((x, i) => { x.dataset.state = Q.choices[i].right ? 'right' : 'no'; });
    if (c.right) play('fixed'); else orbit.setLine('Not that one. Try again.', 1600);
  });
  $('answers').append(b);
  return b;
});
function resetCard() { answers.forEach(x => { delete x.dataset.state; }); orbit.setLine(LINE); }

// ---------- where he stands, and the middle he comes to ----------
let spot = null, middle = null;
function layout() {
  const w = innerWidth, h = innerHeight, top = Math.round(Math.min(h * 0.38, 330));
  $('top').style.setProperty('--top', `${top}px`);
  spot = { x: w / 2, y: top * 0.46, scale: Math.min(0.5, (top * 0.6) / Math.min(w, h)) };
  // big in the middle: his head about 15% of the screen's short side (orbit.js: R = 0.11 × side × scale)
  middle = { x: w / 2, y: h * 0.4, scale: 0.15 / 0.11 };
  if (!cutouts || !cutouts.playing) orbit.setPlace(spot);
}

// ---------- the cutout: the shared stage (js/cutout-stage.js): the wave over the page, the dim, the line, the skip ----------
let cutouts = null;
function build() {
  cutouts = createCutoutStage({
    orbit, root: $('page'), reduce, spotOf: () => spot, middleOf: () => middle,
    slow: () => (settings.timeScale < 1 ? 4 : 1),
    buzz: () => { try { buzzOnce(); } catch { /* no haptics here */ } },
  });
}
let surprise = false;
function play(name) {
  cutouts.play(name, surprise && CUTOUTS[name].surprise ? { version: 'surprise' } : {}).then(done => { if (!done) return; resetCard(); if (name === 'another') showMe(); });
}

// ---------- after Try another way: "Show me", the class's own drawing of the fact (a stand-in until step 5) ----------
const ART = HISTORY_ART_V2.rome_lands;
let drawRun = 0;
function showMe() {
  $('sheet').hidden = false; $('note').hidden = true; document.querySelector('.card:not(.sheet)').hidden = true;
  const cv = $('sketch'), w = cv.clientWidth || 320, k = w / ART.w, h = Math.round(ART.h * k), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = `${h}px`;
  const ctx = cv.getContext('2d'), me = ++drawRun, t0 = performance.now(), dur = sketchDuration(ART) * 1000;
  const step = now => {
    if (me !== drawRun) return;
    const p = reduce ? 1 : Math.min(1, (now - t0) / dur);   // reduced motion: the drawing, already drawn
    ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); ctx.clearRect(0, 0, ART.w, ART.h); drawSketch(ctx, ART, p);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  orbit.setLine('Here it is, drawn out.');
}
function hideShowMe() { drawRun++; $('sheet').hidden = true; document.querySelector('.card:not(.sheet)').hidden = false; resetCard(); }
$('read').addEventListener('click', () => { $('note').hidden = !$('note').hidden; });
$('back').addEventListener('click', hideShowMe);

const MOMENTS = [['fixed', 'You got it'], ['three', 'Three in a row'], ['five', 'Five in a row'], ['ten', 'Ten in a row'],
  ['done', 'Class done'], ['track', 'Back on track'], ['pass', 'Past the pass mark'], ['another', 'Try another way']];
for (const [name, label] of MOMENTS) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = name === 'fixed' ? 'play first' : 'play'; b.textContent = label;
  b.addEventListener('click', () => { if (cutouts.playing) return; if (!$('sheet').hidden) hideShowMe(); play(name); });
  $('moments').append(b);
}
$('again').addEventListener('click', () => { if (!$('sheet').hidden) hideShowMe(); else resetCard(); });

const toggle = (id, on) => $(id).setAttribute('aria-pressed', on ? 'true' : 'false');
$('surprise').addEventListener('click', () => { surprise = !surprise; toggle('surprise', surprise); });

// ---------- a sitting: the rules decide (js/cutout-rules.js), in memory only, so the lab starts fresh ----------
const NAMES = { fixed: 'You got it', three: 'Three in a row', five: 'Five in a row', ten: 'Ten in a row', done: 'Class done', track: 'Back on track', pass: 'Past the pass mark', another: 'Try another way' };
let rules = createCutoutRules({ storage: null }), answered = 0, run = 1;
const log = text => { $('log').textContent = text; };
document.querySelectorAll('[data-sit]').forEach(b => b.addEventListener('click', () => {
  if (cutouts.playing) return;
  const kind = b.dataset.sit;
  if (kind === 'new') { rules = createCutoutRules({ storage: null }); answered = 0; run = 1; log('A new sitting.'); return; }
  let pick = null, what = '';
  if (kind === 'done') { pick = rules.classEnd({ solid: true }); run++; what = 'Class finished'; }
  else if (kind === 'miss') {
    answered++; rules.answer({ right: false }); pick = rules.retryMiss(); what = `Answer ${answered}, missed twice`;
    if (!pick) { log(`${what}: too soon after the last one, so straight to Show me.`); showMe(); return; }
  } else {
    answered++; pick = rules.answer({ right: kind !== 'wrong', putRight: kind === 'putRight', run: `lab-${run}` });
    what = `Answer ${answered}${kind === 'wrong' ? ', wrong' : kind === 'putRight' ? ', put right' : ''}`;
  }
  const streak = rules.state.streak;
  const why = rules.reason === 'cool-down' ? 'too soon after the last one' : rules.reason === 'stronger' ? 'a stronger one just played' : `${streak} in a row`;
  log(pick ? `${what}: ${NAMES[pick]}.` : `${what}: nothing (${why}). Keeps them rare.`);
  if (pick) { if (!$('sheet').hidden) hideShowMe(); play(pick); }
}));
$('slow').addEventListener('click', () => { settings.timeScale = settings.timeScale === 1 ? 0.25 : 1; toggle('slow', settings.timeScale < 1); });
$('reduce').addEventListener('click', () => { if (cutouts.playing) return; reduce = !reduce; toggle('reduce', reduce); cutouts.setReduce(reduce); });
toggle('reduce', reduce);

build();
layout();
addEventListener('resize', layout);
globalThis.cutoutsLab = { orbit, get cutouts() { return cutouts; } };   // for checking the lab in a browser
