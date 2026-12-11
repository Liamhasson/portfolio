// The mock lab page (mock.html, Lab 2, 27 Nov 2026): the mock's intro card turns over like a sheet of
// paper into a real-format exam sheet (js/flip-player.js), and Finish turns it back over to the result.
// The sample: 10 Life in the UK questions (js/mock-sample.js), marked by js/mock.js. Orbit steps back to a
// far corner, small and quiet, while she answers, and comes forward to react to the questions, never to
// her. The lab strip (Replay, Slow ×4, Reduced motion) is for review only.
import { createOrbit } from './orbit.js';
import { DEFAULTS } from './settings.js';
import { spotFor, visibleRect, restDown, fit, footprint } from './place.js';
import { createFlip } from './flip-player.js';
import { SAMPLE_MOCK } from './mock-sample.js';
import { markOf, resultOf } from './mock.js';

let reduce = false;
try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* old browser */ }

const $ = id => document.getElementById(id);
const root = document.documentElement, lineEl = $('line');
const settings = { ...DEFAULTS, cycle: false, interactive: false };
const orbit = createOrbit({ canvas: $('c'), lineEl, settings, reduceMotion: reduce });

const SAY = {
  intro: "Take your time. I'll keep quiet while you work.",
  again: 'Same sheet, just these. Take your time.',
  all: 'Every question landed. Nothing to look at again.',
  some: 'Okay, those fought back. Round two?',
  time: "Time's up. Here's what to look at again.",
  still: "Still tricky, those. They'll come back in Practice.",
};

// ---------- Orbit's spots: the mock screen's top band, and a far corner while she answers ----------
const LINE_H = 52;
const vis = () => visibleRect({ w: innerWidth, h: innerHeight, vv: window.visualViewport || null });
const unit = () => Math.min(innerWidth, innerHeight);
const asPlace = sp => ({ x: sp.x, y: sp.y, scale: sp.s / unit() });
const homeSpot = () => asPlace(spotFor({ screen: 'test', w: innerWidth, h: innerHeight, vis: vis(), lineH: LINE_H, mood: 'calm' }));
function cornerSpot() {
  const v = vis(), sp = spotFor({ screen: 'test', w: innerWidth, h: innerHeight, vis: v, lineH: LINE_H, mood: 'think' });
  const room = { left: v.left + 8, right: v.right - 8, top: v.top + 6, bottom: v.top + 96 };
  return asPlace(fit({ x: room.right - 30, y: room.top + 30, s: sp.s * 0.45 }, room, footprint(['think'])));
}
function layout() {
  const sp = spotFor({ screen: 'test', w: innerWidth, h: innerHeight, vis: vis(), lineH: LINE_H, mood: 'calm' });
  const top = sp.y + restDown('calm') * sp.s + 6;
  lineEl.style.top = `${Math.round(top)}px`;
  for (const id of ['introInner', 'resultInner']) { const e = $(id); if (e) e.style.paddingTop = `${Math.round(top + LINE_H + 10)}px`; }
  if (!flip.active) orbit.setPlace(where === 'exam' ? cornerSpot() : homeSpot());
}

// ---------- the flip ----------
let slow = 1, flip = null, where = 'intro';          // where: 'intro' | 'exam' | 'result'
function makeFlip() {
  if (flip) flip.reset();
  flip = createFlip({ stage: $('stage'), sheet: $('sheet'), front: $('sheet').children[0], back: $('sheet').children[1], orbit, reduce, slow, start: where === 'exam' ? 'sheet' : 'front' });
}
makeFlip();
// a copy of a screen goes onto a face of the turning sheet, laid out exactly as on the screen; the real
// screen shows when the flip ends (moving the real one in and out left it unpainted in Chromium)
function into(page, el) {
  const copy = el.cloneNode(true);
  copy.hidden = false; copy.removeAttribute('id'); copy.setAttribute('aria-hidden', 'true');
  copy.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  copy.querySelectorAll('button, input').forEach(n => { n.tabIndex = -1; });
  page.replaceChildren(copy);
}
const clearFaces = () => { $('frontPage').replaceChildren(); $('backPage').replaceChildren(); };

// ---------- the run ----------
const run = { qs: [], picks: [], i: 0, timed: false, endsAt: Infinity, clock: 0, all: true };
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// the real test keeps TRUE before FALSE; every other format's options are mixed each time
const mixed = q => ({ ...q, choices: q.kind === 'truefalse' ? q.choices : shuffle(q.choices) });
let pending = SAMPLE_MOCK.questions;                  // what the next Start asks: the sample, or round two's
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const secondsFor = n => Math.round(SAMPLE_MOCK.seconds * n / SAMPLE_MOCK.questions.length);

// the intro card's words: the sample, or round two's questions
function introWords() {
  const all = pending === SAMPLE_MOCK.questions, n = pending.length;
  $('cardEyebrow').textContent = all ? 'Mock test' : 'Round two';
  $('cardTitle').textContent = all ? SAMPLE_MOCK.test : `${n} ${n === 1 ? 'question' : 'questions'} to look at again`;
  $('cardMeta').textContent = all ? `${n} questions · 75% to pass` : 'The same format, just these';
  $('timeLabel').textContent = `Time it like the real test (${Math.max(1, Math.round(secondsFor(n) / 60))} min)`;
  return all;
}
function showIntro() {
  const all = introWords();
  $('intro').hidden = false; $('exam').hidden = true; $('result').hidden = true;
  where = 'intro';
  orbit.setMood('calm');
  orbit.setLine(all ? SAY.intro : SAY.again);
  lineEl.style.opacity = '';
  root.classList.remove('on-exam');
  layout();
}

function drawExam() {
  const q = run.qs[run.i], picks = run.picks[run.i] || [], need = q.kind === 'two' ? 2 : 1, last = run.i === run.qs.length - 1;
  const time = run.timed ? Object.assign(document.createElement('span'), { className: 'time', textContent: fmt(Math.max(0, Math.ceil((run.endsAt - Date.now()) / 1000))) }) : null;
  if (time) time.setAttribute('role', 'timer');
  const top = document.createElement('div'); top.className = 'exam-top';
  top.innerHTML = `<span>Question <b>${run.i + 1}</b> of ${run.qs.length}</span>`;
  if (time) top.append(time);
  const body = document.createElement('div'); body.className = 'exam-body';
  const text = Object.assign(document.createElement('p'), { className: 'exam-q', textContent: q.text });
  body.append(text);
  if (q.statement) body.append(Object.assign(document.createElement('p'), { className: 'exam-statement', textContent: q.statement }));
  const opts = document.createElement('div'); opts.className = `opts${q.kind === 'two' ? ' two' : ''}`;
  opts.setAttribute('role', 'group');
  opts.setAttribute('aria-label', [`Question ${run.i + 1} of ${run.qs.length}.`, q.text, q.statement].filter(Boolean).join(' '));   // a screen reader hears the statement too
  const next = Object.assign(document.createElement('button'), { type: 'button', className: 'next', textContent: last ? 'Finish' : 'Next' });
  const sync = () => {
    for (const b of opts.children) b.setAttribute('aria-pressed', String((run.picks[run.i] || []).includes(b.dataset.id)));
    next.disabled = (run.picks[run.i] || []).length !== need;
  };
  for (const c of q.choices) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'opt' });
    b.dataset.id = c.id;
    b.innerHTML = '<span class="mark" aria-hidden="true"></span>';
    b.append(document.createTextNode(c.label));
    b.addEventListener('click', () => {
      const p = run.picks[run.i] || [];
      if (need === 1) run.picks[run.i] = [c.id];
      else if (p.includes(c.id)) run.picks[run.i] = p.filter(id => id !== c.id);
      else run.picks[run.i] = [...p, c.id].slice(-2);           // a third pick lets go of the first
      sync();
    });
    opts.append(b);
  }
  body.append(opts);
  const foot = document.createElement('div'); foot.className = 'exam-foot';
  const stop = Object.assign(document.createElement('button'), { type: 'button', className: 'stop', textContent: 'Stop' });
  stop.addEventListener('click', () => turnBack('stop'));
  next.addEventListener('click', () => {
    if (next.disabled) return;
    if (last) turnBack('finish');
    else { run.i++; drawExam(); focusFirst(); }
  });
  foot.append(stop, next);
  $('exam').replaceChildren(top, body, foot);
  $('exam').scrollTop = 0;
  sync();
}
const focusFirst = () => { const b = $('exam').querySelector('.opt'); if (b) b.focus({ preventScroll: true }); };

function tick() {
  const left = Math.max(0, Math.ceil((run.endsAt - Date.now()) / 1000)), t = $('exam').querySelector('.time');
  if (t) t.textContent = fmt(left);
  if (left <= 0) turnBack('time');
}
const stopClock = () => { clearInterval(run.clock); run.clock = 0; };

async function start() {
  if (flip.active || where !== 'intro') return;
  Object.assign(run, { qs: pending.map(mixed), picks: [], i: 0, timed: $('timeIt').checked, all: pending === SAMPLE_MOCK.questions });
  run.endsAt = run.timed ? Date.now() + secondsFor(run.qs.length) * 1000 : Infinity;   // shown full on the sheet
  drawExam();
  // the card's front, where it is, on the sheet's front; the exam sheet on its back
  const card = $('card'), r = card.getBoundingClientRect(), ghost = card.cloneNode(true);
  ghost.removeAttribute('id'); ghost.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  ghost.querySelectorAll('input, button').forEach(n => { n.tabIndex = -1; });
  Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  $('frontPage').replaceChildren(ghost);
  into($('backPage'), $('exam'));
  if (!reduce) card.style.visibility = 'hidden';            // the sheet is the card now (reduced motion: it fades in over it)
  lineEl.style.opacity = '0';
  orbit.setMood('think');                                   // quiet while she works
  where = 'exam';
  root.classList.add('on-exam');
  await flip.play('over', { card: { x: r.left, y: r.top, w: r.width, h: r.height }, from: homeSpot, to: cornerSpot });
  $('exam').hidden = false; $('intro').hidden = true; card.style.visibility = '';
  clearFaces();
  orbit.setPlace(cornerSpot());
  if (run.timed) { run.endsAt = Date.now() + secondsFor(run.qs.length) * 1000; tick(); run.clock = setInterval(tick, 250); }   // her time starts once the sheet is down
  focusFirst();
}

// Finish, Stop or time up: the sheet turns back over; its front is the result (or, after Stop, the
// intro card again, with nothing kept)
async function turnBack(why) {
  if (flip.active || where !== 'exam') return;
  stopClock();
  const res = resultOf({ ...SAMPLE_MOCK, questions: run.qs }, run.picks);
  const face = why === 'stop' ? $('intro') : $('result');
  if (why !== 'stop') drawResult(res);
  else introWords();                                         // its words, ready on the sheet's front
  into($('backPage'), $('exam'));
  into($('frontPage'), face);
  if (!reduce) $('exam').hidden = true;                      // the sheet turning is all there is now (reduced motion: the other side fades in over it)
  lineEl.style.opacity = '0';
  where = why === 'stop' ? 'intro' : 'result';
  await flip.play('back', { from: cornerSpot, to: homeSpot });
  $('exam').hidden = true; face.hidden = false;
  clearFaces();
  root.classList.remove('on-exam');
  orbit.setPlace(homeSpot());
  if (why === 'stop') { showIntro(); $('start').focus({ preventScroll: true }); return; }
  const none = !res.missed.length;
  orbit.setMood(none ? 'proud' : 'calm');
  // "Round two?" is asked once: after round two, the questions still tricky go to Practice
  orbit.setLine(why === 'time' ? SAY.time : none ? SAY.all : run.all ? SAY.some : SAY.still);
  lineEl.style.opacity = '';
  layout();
  const score = $('result').querySelector('.score'); if (score) score.focus({ preventScroll: true });   // the score is what she hears next
}

function drawResult(res) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const inner = el('div', 'inner'); inner.id = 'resultInner';
  const score = el('div', 'score'); score.tabIndex = -1;
  const not = res.unanswered.length;
  score.append(el('strong', null, `${res.got} of ${res.total}.`),
    el('span', null, `${not ? `${not} not answered. ` : ''}The real test's pass mark is 75%.`));
  inner.append(score);
  if (res.missed.length) {
    const again = el('div', 'again'), ul = el('ul');
    again.append(el('h3', null, 'Look at these again'), ul);
    for (const i of res.missed) {
      const q = run.qs[i], p = run.picks[i] || [], label = id => (q.choices.find(c => c.id === id) || {}).label;
      const li = el('li');
      li.append(el('p', 'q', q.text));
      if (q.statement) li.append(el('p', 'st', q.statement));
      li.append(el('p', 'yours', p.length ? `You picked: ${p.map(label).join(' and ')}` : 'Not answered'));
      const ans = el('p', 'ans', 'Answer: '); ans.append(el('strong', null, q.choices.filter(c => c.right).map(c => c.label).join(' and ')));
      li.append(ans);
      ul.append(li);
    }
    inner.append(again);
  }
  const row = el('div', 'row');
  if (res.missed.length && run.all) {
    const two = el('button', 'btn primary', 'Round two'); two.type = 'button';
    two.addEventListener('click', () => { pending = res.missed.map(i => SAMPLE_MOCK.questions.find(q => q.id === run.qs[i].id)); showIntro(); });
    row.append(two);
  }
  const done = el('button', res.missed.length && run.all ? 'btn quiet' : 'btn primary', 'Done'); done.type = 'button';
  done.addEventListener('click', () => { pending = SAMPLE_MOCK.questions; showIntro(); });
  row.append(done);
  inner.append(row);
  $('result').replaceChildren(inner);
  $('result').scrollTop = 0;
  // where things sit: under Orbit's line, as on the intro
  layout();
}

$('start').addEventListener('click', start);
$('timeIt').addEventListener('change', () => { run.timed = $('timeIt').checked; });

// ---------- the lab strip ----------
const toggle = (id, on) => $(id).setAttribute('aria-pressed', on ? 'true' : 'false');
function replay() {
  stopClock();
  flip.reset();
  clearFaces();
  $('card').style.visibility = '';
  pending = SAMPLE_MOCK.questions;
  showIntro();
}
$('replay').addEventListener('click', replay);
$('slow').addEventListener('click', () => { slow = slow === 1 ? 4 : 1; toggle('slow', slow > 1); makeFlip(); });
$('rm').addEventListener('click', () => { reduce = !reduce; toggle('rm', reduce); makeFlip(); });
toggle('rm', reduce);

addEventListener('resize', layout);
if (window.visualViewport) visualViewport.addEventListener('resize', layout);
showIntro();
window.mockLab = { get where() { return where; }, get flipping() { return flip.active; }, run };
