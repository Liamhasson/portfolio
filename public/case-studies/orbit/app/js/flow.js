// The class flow (SPEC-CLASS §3): home, the board opening, the class, "Again?", the document
// sheet and the mock test. This file is the page side: it builds the UI, measures the screen and
// wires the pure parts together.
//
//   js/klass.js   what happens next in the class (which beat, which question, his mood and line)
//   js/board.js   the sheet with the sketches and the drifting view
//   js/place.js   where Orbit stands, always inside what is visible
//
// Installed as a feature (js/main.js), so if anything in here fails, Orbit is still round 1.
//
// Whose touch is it? Orbit's canvas lies over the whole screen and takes every touch that doesn't
// land on a control. During a class, one listener in front of it decides at touch-down: on or
// near Orbit, it is his and passes through untouched (tap, charge, stroke, grab: all of round 1).
// On the empty board, it is the board's and never reaches him: a drag looks back, a tap finishes
// the sketch being drawn. On every other screen all touches are his, as in round 1.
import { TREE } from './lessons/tree.js';
import { UK_HISTORY } from './lessons/uk-history.js';
import { createState } from './state.js';
import { TESTS, testById, CLASSES, KINDS, kindById, classesFor, areasFor, areaById, roadFor, LEVELS, levelLabel, orderFromLevels } from './lessons/catalog.js';
import { addDays, daysUntil } from './exams.js';
import { findWords, wordsFor, UK_WORDS, keepMath } from './words.js';
import { movesAt } from './lineboard.js';
import { pathPlan } from './path.js';
import { milestoneOf } from './milestone.js';
import { createCutoutStage } from './cutout-stage.js';
import { createCutoutRules } from './cutout-rules.js';
import { createMoments } from './cutout-moments.js';
import { buzzOnce } from './haptics.js';
import { ART } from './lessons/tree-art.js';
import { HISTORY_ART } from './lessons/history-art.js';
import { HISTORY_ART_V2 } from './lessons/history-art-v2.js';
import { SAT_SYSTEMS } from './lessons/sat-systems.js';
import { SAT_SLOPE } from './lessons/sat-slope.js';
import { SAT_ART } from './lessons/sat-art.js';
import { SAT_TRANSITIONS } from './lessons/sat-transitions.js';
import { TRANSITIONS_ART } from './lessons/transitions-art.js';
import { UK_GOVERNMENT } from './lessons/uk-government.js';
import { GOV_ART } from './lessons/gov-art.js';
import { UK_GOVERNMENT_ASK } from './lessons/uk-government-ask.js';
import { reviewLesson, allQuestions } from './lessons/review.js';
import { QUESTIONS, skillById, skillOf, seedFor, wordFor, tone, RIGHT, WRONG, PUT_RIGHT, SET, pickNext, preview, checkList, checkPassed } from './skills.js';
import { route } from './lessons/router.js';
import { drawTick } from './feel.js';
import { createLean, leanTarget, leanSpot } from './moves.js';
import * as pencil from './pencil.js';
import { LINES } from './orbit.js';
import { createKlass, matchChoice, aboutTopic, isMoveOn, routeTo, mockTest } from './klass.js';
import { createBoard, fontsReady } from './board.js';
import { createLineBoard } from './lineboard.js';
import { HISTORY_JOINS } from './lessons/history-line.js';
import { createStage, lineTop, boardRegion, isOnOrbit, spotFor } from './place.js';
import { createSwellIn } from './swell-in.js';
import { watchSize } from './size.js';
import { createGaze } from './gaze.js';
import { inEdgeZone, T as TOUCH } from './gestures.js';

// Copy rule (Liam, 19 Nov 2026, the Knowie persona): grade the question, never her. "Still tricky",
// "got you", "got it"; never "your mistakes" or "solid/shaky". After a run he asks once ("Round two?"),
// Done is as easy, and he never asks twice.
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const numWord = n => WORDS[n] || String(n);
// his cheeky lines take turns (house rule: never the same one twice in a row); this visit only
const turns = {};
const vary = (key, list) => list[(turns[key] = ((turns[key] ?? -1) + 1) % list.length)];
// Answers come in a new order each time a question is shown (usability round, 26 Nov 2026: the right
// one sat second in every history question, so people learnt the place, not the fact). The order holds
// for a question's retry, so a struck pick stays where she saw it. "Not sure" stays last.
const orders = new Map();
function mixed(key, choices) {
  let ids = orders.get(key);
  const now = choices.map(c => c.id);
  if (!ids || ids.length !== now.length || !now.every(id => ids.includes(id))) {
    const move = now.filter(id => id !== 'unsure');
    for (let i = move.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [move[i], move[j]] = [move[j], move[i]]; }
    ids = now.includes('unsure') ? [...move, 'unsure'] : move;
    orders.set(key, ids);
  }
  return ids.map(id => choices.find(c => c.id === id));
}
const reshuffle = prefix => { for (const k of [...orders.keys()]) if (k.startsWith(prefix)) orders.delete(k); };

const SAY = {
  pickTest: 'Pick your test. You can change it later.',
  askDate: "When is it? Skip it if you don't know yet.",
  changeDate: "Dates move. Let's set the new one.",
  notReady: "Not this one yet. I'm still learning it myself.",
  topicSoon: "I'm still drawing this one.",
  homeUnknown: "I'm better at drawing than chatting. Pick a class in Learn.",
  homeLater: "I haven't drawn that part yet. This class runs from AD 43 to 1215.",
  homeLaterGov: "I haven't drawn that part yet. This class runs from the rulebook to devolution.",
  homeEmpty: 'Type a topic, like Romans or Magna Carta.',
  reviewNone: 'Nothing tricky left there. Want to try the mock test?',
  // she typed where a tap is needed: the buttons nudge, and he says it about himself (never reads out the manual)
  taps: ["I'm better with taps.", 'Taps work better on me.'],
  homeFirst: 'Your first class is ready.',
  homeLeft: 'A few questions left from the class, whenever you like.',
  homeNone: "That's every class so far. A quick practice keeps it fresh.",
  homePassed: "Your date's gone by. If it moved, tell me the new one.",
  doc: "Here's where it says so.",
  testAll: ["All of them. Fine, you don't need me for this one.", "All of them, first go. I'll still come to the test."],
  testLook: 'Okay, those fought back. Round two?',
  testTime: "Time's up. Here's what to look at again.",
  overview: 'Everything so far. Pick a sketch.',
  overviewLine: 'The whole line. Pick a moment.',
  askTarget: 'A target helps me pick what to work on.',
  notes: 'The whole class on a few cards. Good the night before.',
  stillTricky: "Still tricky, that one. It's in Practice whenever you want it.",
  stillTrickyMany: "Still tricky, those. They're in Practice whenever you want them.",
};
const TOP_BAR = 64;       // room the leave button (48 px, §11: big and easy to see) takes at the top
const MOVE_PX = 8;        // a board touch that moves further than this is a drag, not a tap
const ICON = {
  close: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  send: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  right: '<svg class="right" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  overview: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>',
  tick: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  miss: '<svg class="miss" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids) if (kid != null) n.append(typeof kid === 'string' ? keepMath(kid) : kid);   // equations never break
  return n;
}
// a panel scrolled down gets the deeper top fade (styles.css .panel.scrolled)
if (typeof document !== 'undefined') document.addEventListener('scroll', e => {
  const t = e.target;
  if (t && t.classList && t.classList.contains('panel')) t.classList.toggle('scrolled', t.scrollTop > 4);
}, { capture: true, passive: true });
// replaceChildren() turns null into the text "null", so empty slots are dropped first (bug B2)
export const kept = kids => kids.filter(k => k != null && k !== false);

// Show or hide a panel with its fade (.show), safe against fast changes (task 4 round 4b). A show queues a
// double requestAnimationFrame to add .show; a hide removes .show and queues a timer that sets hidden.
// Each call cancels what the other left pending (its frame or its timer), so a hide within two frames of a
// show never ends with .show added, and a show during a fade-out is never hidden by the old timer.
// raf/caf/setT/clearT are injectable for tests (tests/panels.test.js).
export function panelShower({ delay = 300, raf = f => requestAnimationFrame(f), caf = id => cancelAnimationFrame(id),
  setT = (f, ms) => setTimeout(f, ms), clearT = id => clearTimeout(id) } = {}) {
  const pending = new WeakMap();                    // panel -> { frame, timer }
  return function showPanel(panel, on) {
    const p = pending.get(panel) || {};
    if (p.frame != null) { caf(p.frame); p.frame = null; }
    if (p.timer != null) { clearT(p.timer); p.timer = null; }
    pending.set(panel, p);
    panel.inert = !on;                              // out of the tab order and the accessibility tree at once
    if (on) {
      panel.hidden = false;
      panel.scrollTop = 0;
      p.frame = raf(() => { p.frame = raf(() => { p.frame = null; panel.classList.add('show'); }); });
    } else if (!panel.hidden) {
      panel.classList.remove('show');
      p.timer = setT(() => { p.timer = null; panel.hidden = true; }, delay);
    }
  };
}
const put = (node, ...kids) => node.replaceChildren(...kept(kids));

export function install({ orbit, settings, lab = null, reduceMotion = false, state = null, links = null }) {
  const canvas = orbit && orbit.canvas;
  const boardCanvas = document.getElementById('board'), lineEl = document.getElementById('line');
  if (!canvas || !boardCanvas || !lineEl || typeof orbit.setPlace !== 'function') throw new Error('the page is missing a piece the class needs');
  const stage = canvas.parentElement, root = document.documentElement;
  const lesson = TREE;
  const status = (k, v) => { if (lab) lab.setStatus(k, v); };

  // ====================== the page ======================
  const leave = el('button', { type: 'button', class: 'leave', 'aria-label': 'Leave the class', hidden: true, html: ICON.close, onclick: () => onLeave() });
  // the whole board: zoom out to see every sketch, tap one to go to it; tap again to come back
  const overviewBtn = el('button', { type: 'button', class: 'overview-btn', 'aria-label': 'See the whole board', 'aria-pressed': 'false', hidden: true, html: ICON.overview, onclick: () => toggleOverview() });
  const bubbles = el('div', { class: 'bubbles', role: 'group', 'aria-label': 'Ways to answer' });
  const input = el('input', { id: 'ask', type: 'text', name: 'ask', autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'send', placeholder: 'Message Orbit' });
  const bar = el('form', { class: 'bar', novalidate: true, onsubmit: e => { e.preventDefault(); onSubmit(); } },
    el('label', { class: 'sr-only', for: 'ask' }, 'Message Orbit'), input,
    el('button', { type: 'submit', class: 'send', 'aria-label': 'Send', html: ICON.send }));
  const dock = el('div', { class: 'dock' }, bubbles, bar);
  // The nav bar (Liam, 18 Nov 2026, option B): five tabs, an icon and a label each. Orbit isn't a chat,
  // so the chat input is gone; it only comes back for the history class's typed guess.
  const TAB_ICON = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
    path: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
    learn: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z"/>',
    practice: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
    notes: '<rect x="6" y="3" width="13" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/>',
  };
  const TAB_NAME = { home: 'Today', path: 'Path', learn: 'Learn', practice: 'Practice', notes: 'Notes' };
  const TABS = Object.keys(TAB_NAME);
  const tabBtn = {};
  const tabs = el('nav', { class: 'tabs', 'aria-label': 'Main', hidden: true },
    ...TABS.map(k => (tabBtn[k] = el('button', { type: 'button', class: 'tab', onclick: () => openTab(k) },
      el('span', { 'aria-hidden': 'true', html: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TAB_ICON[k]}</svg>` }),
      el('span', {}, TAB_NAME[k])))));
  const endInner = el('div', { class: 'panel-inner' });
  const endPanel = el('section', { class: 'panel end', 'aria-label': 'After the class', hidden: true }, endInner);
  const testInner = el('div', { class: 'panel-inner' });
  const testPanel = el('section', { class: 'panel test', 'aria-label': 'Mock test', hidden: true }, testInner);
  const sheetTitle = el('h2', { id: 'sheetTitle' }), sheetMeta = el('p');
  const sheetClose = el('button', { type: 'button', class: 'sheet-close', 'aria-label': 'Close', html: ICON.close, onclick: () => closeSheet() });
  const sheetBody = el('div', { class: 'sheet-body', tabindex: '0' });
  const sheet = el('section', { class: 'sheet', role: 'dialog', 'aria-labelledby': 'sheetTitle', hidden: true },
    el('div', { class: 'sheet-head' }, el('div', {}, sheetTitle, sheetMeta), sheetClose), sheetBody);
  const probe = el('div', { 'aria-hidden': 'true', style: 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)' });
  // round 2: the first-run picker, the coming-soon screens and the personal home. All three are
  // panels: the scroll layer under Orbit's band (round-2 fix 9), so no card ever passes under him.
  const homeInner = el('div', { class: 'panel-inner' });
  const homePanel = el('section', { class: 'panel home', 'aria-label': 'Home', hidden: true }, homeInner);
  const pickInner = el('div', { class: 'panel-inner' });
  const pickPanel = el('section', { class: 'panel pick', 'aria-label': 'Pick your test', hidden: true }, pickInner);
  const soonInner = el('div', { class: 'panel-inner' });
  const soonPanel = el('section', { class: 'panel soon', 'aria-label': 'Coming soon', hidden: true }, soonInner);
  // a finished class as cards to skim (Liam, 18 Nov 2026): one per moment, the sketch and one line
  const notesInner = el('div', { class: 'panel-inner' });
  const notesPanel = el('section', { class: 'panel notes', 'aria-label': 'Notes cards', hidden: true }, notesInner);
  // the tabs' own pages (Today is homePanel)
  const tabPanel = {}, tabInner = {};
  for (const k of ['path', 'learn', 'practice', 'notes']) {
    tabInner[k] = el('div', { class: 'panel-inner' });
    tabPanel[k] = el('section', { class: `panel tab-${k}`, 'aria-label': TAB_NAME[k], hidden: true }, tabInner[k]);
  }
  // D29: play gestures are for the lab only. Learners keep the tap reaction (settings.interactive).
  if (!lab) {
    for (const k of ['tilt', 'shake', 'haptics', 'longPress', 'flick', 'stroke']) settings[k] = false;
    const mb = document.getElementById('motionBtn');
    if (mb) mb.remove();                            // "Turn on motion" asked for tilt, which is off
  }
  // The end screen and the mock test serve the history class (learners reach them: Liam, 18 Nov 2026);
  // the notes sheet is still the tree class's, lab only.
  const ui = el('div', { class: 'ui', id: 'ui' }, leave, overviewBtn, homePanel, ...Object.values(tabPanel), pickPanel, soonPanel, notesPanel, endPanel, testPanel, tabs, dock, ...(lab ? [sheet] : []), probe);
  document.body.append(ui);
  root.classList.add('flow-on');
  const motionBtn = document.getElementById('motionBtn');
  const labPanel = lab ? document.getElementById('labPanel') : null;
  // iPhone and iPad: the keyboard covers the page instead of resizing it, and is reported late, so
  // the bar starts lifting the moment the input is focused. Elsewhere (Android, desktop) the browser
  // resizes the page itself and there's nothing to guess.
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // ====================== state ======================
  let screen = 'home';
  // Go deeper is offered after the class unless the lab's switch is off, or she has already done it
  // (read at that moment). forceOffer: the lab jumped to the offer itself, so it shows even with the switch off.
  let wentDeeper = false;                // she has been through Go deeper this visit (the mock test asks about it)
  let forceOffer = false;
  const newKlass = () => createKlass(lesson, { offer: () => forceOffer || (settings.offerDeeper !== false && !wentDeeper) });
  let klass = newKlass(), step = null, nextReady = false;
  // which class is on the board: null (the tree, lab only), 'history' (lessons/uk-history.js) or
  // 'review' (Try them, lessons/review.js). The history class and the review save answers.
  let mode = null, running = null;       // running: the lesson object klass is running
  let guess = null;                      // her typed guess: { text, id } (never graded)
  let missed = 0;                        // first answers that were wrong, this run (for the last line)
  let missedIds = [], classMissed = 0, taught = false;   // the history class's end: what to put right; strong enough to teach?
  let runner = null;                     // after the class: "Round two on those" or "Teach Orbit" ({ answer, next })
  let fixTried = false;                  // she took round two after this class: the card isn't pushed again
  let reviewKind = null;                 // the practice run's kind ('again': round two, never offered twice)
  let pendingStep = null;                // the step that waits for her guess to be written on the board
  let sheetDoc = null, sheetOpener = null, sheetPrevLine = '';   // sheetDoc: the document open in the sheet
  let auto = null;                       // the lab's "play it with 3 mistakes"
  let clock = 0, lastNow = 0;            // the frame clock (ms)
  let runId = 0;                         // goes up whenever the class is started or left, so late callbacks know
  const timers = [];
  const after = (ms, fn) => { const t = { at: clock + ms, fn }; timers.push(t); return () => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); }; };

  // ====================== the board ======================
  // Two boards on the same canvas: the flat sheet (the tree class) and the line camera (the history class
  // and its review: one line through time, into depth). `board` is whichever the class on screen uses;
  // both always know the size, the region and the floor, so either can take over at once.
  const sheetBoard = createBoard({ canvas: boardCanvas, pencil, art: { ...ART, ...HISTORY_ART, ...SAT_ART, ...TRANSITIONS_ART, ...GOV_ART }, reduce: reduceMotion, onDone: id => onDrawn(id) });
  // the history class draws round 2 of its sketches (clearer on their own, with a moving part each)
  const lineBoard = createLineBoard({ canvas: boardCanvas, host: ui, pencil, art: HISTORY_ART_V2, joins: HISTORY_JOINS, reduce: reduceMotion, onDone: id => onDrawn(id) });
  let boardOn = sheetBoard, lastSize = null;
  const BOTH = new Set(['setSize', 'setRegion', 'setFloor']);
  const board = new Proxy({}, {
    get(_, k) {
      if (BOTH.has(k)) return v => { sheetBoard[k](v); lineBoard[k](v); };
      const v = boardOn[k];
      return typeof v === 'function' ? v.bind(boardOn) : v;
    },
    set(_, k, v) { boardOn[k] = v; return true; },
  });
  function useBoard(kind) {
    const next = kind === 'line' ? lineBoard : sheetBoard;
    if (next === boardOn) return;
    boardOn.clear();
    boardOn = next;
    if (lastSize) next.setSize(lastSize);                     // redrawn on its next frame
  }
  watchSize(boardCanvas, sz => { lastSize = sz; board.setSize(sz); });
  const fonts = fontsReady(document.fonts, pencil.FONT);

  // ====================== where Orbit stands ======================
  // All the deciding is in js/place.js (createStage). Here: measure the page, hand the numbers
  // over, and put the answers on screen.
  const stageOf = createStage();
  const M = { screen: 'home', W: 0, H: 0, vv: null, safe: { top: 0, right: 0, bottom: 0, left: 0 }, topBar: 0, dockH: 0, labH: 0,
    sheetH: 0, sheetOpen: false, expectKb: false, lineW: 0, lineH: 0, mood: 'calm', moods: ['calm'], proudStyle: 'halo', from: null };
  const spot = { x: 0, y: 0, scale: 1 };
  let diving = null;                                       // where the swell into a class has him (js/swell-in.js)
  let cutting = null;                                      // where a cutout has him (js/cutout-stage.js), while one plays
  let cw = 0, ch = 0;                                      // Orbit's canvas
  // ---------- the cutouts (Liam, 29 Nov 2026: in place of the milestone wave; docs/superpowers/plans/2026-11-29-cutouts-into-the-app.md) ----------
  // Rare, short moments at real milestones. The rules (js/cutout-rules.js) decide; a sitting lives in
  // sessionStorage, so a reload keeps it. While one plays it places him (cutting), from his spot to the
  // middle of the screen and back to wherever his spot is by then. A tap anywhere skips it.
  let sittingStore = null;
  try { sittingStore = globalThis.sessionStorage || null; } catch (e) { sittingStore = null; }
  const cutStage = createCutoutStage({
    orbit, reduce: reduceMotion, root: document.body,
    hide: [lineEl],                                         // his own line hides while it plays: not in the wave's picture either
    // the frame below keeps him there too (it places him only when the stage has news)
    setPlace: p => { cutting = { x: p.x, y: p.y, scale: p.scale }; orbit.setPlace(cutting); },
    spotOf: () => spot,
    // big in the middle of what is visible: his head about 15% of the screen's short side (as the lab)
    middleOf: () => ({ x: (cw || innerWidth) / 2, y: (ch || innerHeight) * 0.4, scale: 0.15 / 0.11 }),
    layers: { wave: 11, scrim: 12, line: 14 }, ignore: '.lab-btn, .lab-panel',
    snapDelay: 180,                                         // the answer bubbles swap in ~140 ms: the wave's picture waits for them
    buzz: () => { if (settings.haptics) buzzOnce(); },
  });
  const moments = createMoments({ rules: createCutoutRules({ storage: sittingStore }), play: name => { if (!cutStage.playing) cutting = null; status('cutout', name); cutStage.play(name); } });   // a takeover keeps his place
  if (lab) globalThis.orbitCutouts = { stage: cutStage, moments };   // for checking them in a browser (?lab)
  // was this question in "What tripped you up" just before her answer? (then right is You got it)
  const wasOpen = qid => { try { return (saved.homeModel().mistakes || []).some(e => e.q === qid); } catch (e) { return false; } };
  let layoutDirty = true, safeDirty = true;
  let fading = [];                                         // moods he is still blending out of: [{ mood, until }]
  let prevMood = orbit.mood;
  let lineX = NaN, lineY = NaN, dockY = NaN, sheetY = NaN;
  let boardBottom = NaN;                 // the bottom of the board's part of the screen (doLayout); Orbit's lean stays below it
  const relayout = () => { layoutDirty = true; };

  watchSize(canvas, sz => { cw = sz.width; ch = sz.height; relayout(); });
  const onViewport = () => { safeDirty = true; relayout(); };
  addEventListener('resize', onViewport);
  if (window.visualViewport) {
    visualViewport.addEventListener('resize', onViewport);
    visualViewport.addEventListener('scroll', onViewport);
  }
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(relayout);
    for (const n of [dock, lineEl, sheet, labPanel]) if (n) ro.observe(n);
  }
  if (window.MutationObserver) {
    const mo = new MutationObserver(relayout);
    mo.observe(lineEl, { childList: true, characterData: true, subtree: true });
    if (motionBtn) mo.observe(motionBtn, { attributes: true, attributeFilter: ['hidden'] });
    if (labPanel) mo.observe(labPanel, { attributes: true, attributeFilter: ['hidden'] });
  }

  // The dock and the sheet glide (transforms, written only when they change).
  function moveDock() {
    const y = Math.round(stageOf.dockLift * 10) / 10;
    if (y !== dockY) { dockY = y; dock.style.transform = `translate3d(0,${-y}px,0)`; }
  }
  let sheetPx = NaN;
  function moveSheet() {
    if (sheet.hidden) return;
    // its height: never so tall that Orbit has no room above it (it gets shorter with the keyboard up)
    const h = Math.round(stageOf.sheetHeight);
    if (h !== sheetPx && h > 0) { sheetPx = h; sheet.style.height = `${h}px`; }
    const y = Math.round(((1 - stageOf.sheetOpen) * h - stageOf.sheetLift) * 10) / 10;
    if (y !== sheetY) { sheetY = y; sheet.style.transform = `translate3d(0,${y}px,0)`; }
    if (!sheetDoc && !sheet.hidden && stageOf.sheetOpen === 0) { sheet.hidden = true; relayout(); }
  }

  // Measures the page and works out where everything goes. Runs when something changed (a resize,
  // the keyboard, a new line, a new mood, another screen), never per frame.
  function doLayout() {
    layoutDirty = false;
    const W = ui.clientWidth, H = ui.clientHeight;
    if (!W || !H || !cw || !ch) return;
    if (safeDirty) {
      safeDirty = false;
      const cs = getComputedStyle(probe), px = v => parseFloat(v) || 0;
      M.safe.top = px(cs.paddingTop); M.safe.right = px(cs.paddingRight); M.safe.bottom = px(cs.paddingBottom); M.safe.left = px(cs.paddingLeft);
    }
    // the keyboard: on iPhone only the visual viewport shrinks, the layout stays as it is
    const v = window.visualViewport;
    M.vv = v && Math.abs((v.scale || 1) - 1) < 0.02 ? v : null;
    M.screen = screen === 'home' ? 'personal' : screen; M.W = W; M.H = H;
    M.topBar = !leave.hidden || (motionBtn && !motionBtn.hidden) ? TOP_BAR : 0;
    const tabsH = tabs.hidden ? 0 : tabs.offsetHeight;
    dock.style.bottom = `${tabsH}px`;
    M.dockH = dock.offsetHeight + tabsH;
    M.labH = labPanel && !labPanel.hidden ? labPanel.offsetHeight : 0;
    M.sheetOpen = !!sheetDoc;
    M.sheetH = Math.round(H * 0.62);                 // the sheet's own height (styles.css); the stage may cap it
    M.lineW = lineEl.offsetWidth;
    M.lineH = lineEl.textContent ? lineEl.offsetHeight : 0;
    M.mood = orbit.mood; M.moods = [M.mood, ...fading.map(f => f.mood)]; M.proudStyle = orbit.proudStyle;
    if (!M.from) M.from = { x: cw / 2, y: ch / 2, s: Math.min(cw, ch) };   // where round 1 has him: he travels from there

    const { goal, dockTop } = stageOf.layout(M);
    moveDock(); moveSheet();
    ui.style.setProperty('--below', `${Math.round(lineTop(goal, M.mood) + (M.lineH ? M.lineH + 12 : 4))}px`);
    ui.style.setProperty('--dock', `${Math.round(H - dockTop)}px`);
    // the board keeps its part of the screen while the view drifts away to the end or back home
    // (while a sheet is open the board stays where it was, dimmed behind it: nothing shifts under her)
    if ((screen === 'board' || screen === 'class') && !sheetDoc) board.setRegion(boardRegion(stageOf.aim, goal, M.mood));
    const br = bubbles.getBoundingClientRect();
    bubbleLook.x = br.left + br.width / 2; bubbleLook.y = br.top + br.height / 2;
    const rg = boardRegion(stageOf.aim, goal, M.mood);
    boardBottom = rg.bottom;
    boardLook.x = (rg.left + rg.right) / 2; boardLook.y = (rg.top + rg.bottom) / 2;
    status("Orbit's place", `${Math.round(goal.x)}, ${Math.round(goal.y)} · size ${Math.round(goal.s)} px · room ${Math.round(stageOf.aim.right - stageOf.aim.left)} × ${Math.round(stageOf.aim.bottom - stageOf.aim.top)}`);
  }

  // His line sits under him and goes where he goes (a transform, written only when it changes).
  function moveLine(cur) {
    const x = Math.round(clamp(cur.x - M.lineW / 2, 8, Math.max(8, M.W - M.lineW - 8)) * 10) / 10;
    const y = Math.round(Math.min(lineTop(cur, orbit.mood), stageOf.truth.bottom - M.lineH - 4) * 10) / 10;
    if (x === lineX && y === lineY) return;
    lineX = x; lineY = y;
    lineEl.style.transform = `translate3d(${x}px,${y}px,0)`;
  }

  // While he draws he watches the pencil, unless a finger has his attention (gestures.js owns
  // pose.look and clears it every frame before this runs; ours is only set when it is free).
  const myLook = { x: 0, y: 0 };
  let looking = false;
  // While she thinks he is quiet (pose.quiet) and looks at her answers; while he draws he watches the
  // pencil; at feedback he looks at the sketch being talked about. Never while a finger has his
  // attention: gestures.js owns pose.look and ours is only set when it is free. (§11: agents that
  // guide attention help; animation for its own sake adds load.)
  const bubbleLook = { x: 0, y: 0 }, boardLook = { x: 0, y: 0 };
  let boardLookUntil = 0, quietNow = 0;
  function thinking() {
    return !sheetDoc && ((screen === 'class' && step && step.wait === 'answer') || (screen === 'test' && (test.phase === 'run' || (pfy.on && pfy.phase === 'ask'))));
  }
  // He eases after the point instead of copying it: the pencil's point jumps between strokes (js/gaze.js).
  const gaze = createGaze();
  function watchPencil(dt) {
    let p = null;
    if (screen === 'class' && settings.interactive && !sheetDoc) {
      p = board.penPoint();
      if (!p && boardOn === lineBoard) p = lineBoard.lookPoint();          // what he reacts to, a flight, a glance at the orange thing
      if (!p && clock < boardLookUntil) p = boardLook;
      if (!p && step && step.wait === 'answer') p = bubbleLook;
    }
    const pose = orbit.pose;
    if (p && (pose.look == null || pose.look === myLook)) { const g = gaze.step(p, dt); myLook.x = g.x; myLook.y = g.y; pose.look = myLook; looking = true; }
    else if (looking) { if (pose.look === myLook) pose.look = null; looking = false; gaze.reset(); }
  }

  // Follow is gone (P1, D15: no source asks for it). The whole-board button is the way back.
  function syncView() {
    if (overviewShown && !board.overviewing) setOverview(false);       // a new beat, a drag or a jump ended it
  }
  // ---------- Orbit rides along the line camera ----------
  // The line board works out his lean, ear swing, squash, head turn and face as the view moves; they go on
  // top of what others give him (motion.js's tilt, gestures.js's squash and turn): what we added last
  // frame is taken off again first, unless someone wrote that part of him fresh this frame.
  const added = { lean: 0, earSwing: 0, squash: 0, turn: 0 }, wrote = { lean: NaN, earSwing: NaN, squash: NaN, turn: NaN };
  let rideFace = null;
  function rideOn() {
    const pose = orbit.pose, on = screen === 'class' && boardOn === lineBoard && !sheetDoc;
    const R = on ? lineBoard.ride : null;
    for (const k of ['lean', 'earSwing', 'squash', 'turn']) {
      const cur = Number.isFinite(pose[k]) ? pose[k] : 0, base = cur === wrote[k] ? cur - added[k] : cur;
      const add = R ? (k === 'earSwing' ? R.ear : R[k]) : 0;
      pose[k] = k === 'squash' ? Math.max(0, base + add) : base + add;
      added[k] = pose[k] - base; wrote[k] = pose[k];
    }
    // his face, only when no one else has one on him
    const f = R ? R.face : null;
    if (f && (pose.face == null || pose.face === rideFace)) { pose.face = f; rideFace = f; }
    else if (!f && rideFace && pose.face === rideFace) { pose.face = null; rideFace = null; }
  }
  // When the view rests on another moment than the class is on (a tap on the whole line, a swipe back),
  // Orbit says what he said about that moment; back home, his own line again. Never while she answers a
  // question: it could give the answer away.
  let restSaid = null, restKeep = '';
  function restingSays() {
    const on = screen === 'class' && boardOn === lineBoard && (mode === 'history' || mode === 'review') && step && step.wait !== 'answer';
    const id = on ? lineBoard.restingOn : null, beat = id && id !== lineBoard.focusId ? H.beats[id] : null;
    const want = beat && beat.says ? partsOf({ kind: 'beat', says: [beat.says] }) : null;
    if (want && restSaid !== want) {
      if (!restSaid) restKeep = orbit.line;
      restSaid = want; orbit.setLine(want);
    } else if (!want && restSaid) {
      if (orbit.line === restSaid) orbit.setLine(restKeep);
      restSaid = null;
    }
  }

  // ---------- the whole board ----------
  let overviewShown = false, overviewPrevLine = '';
  function setOverview(on) {
    if (on === overviewShown) return;
    overviewShown = on;
    overviewBtn.setAttribute('aria-pressed', String(on));
    overviewBtn.setAttribute('aria-label', on ? 'Back to the class' : 'See the whole board');
    overviewBtn.innerHTML = on ? ICON.back : ICON.overview;
    const said = boardOn === lineBoard ? SAY.overviewLine : SAY.overview;
    if (on) { overviewPrevLine = orbit.line; orbit.setLine(said); }
    else if (orbit.line === said) orbit.setLine(overviewPrevLine);
  }
  function toggleOverview() {
    if (board.overviewing) { board.follow(); setOverview(false); }
    else if (board.overview()) setOverview(true);
    syncView();
  }

  orbit.on('mood', ({ mood }) => {
    if (prevMood !== mood) fading.push({ mood: prevMood, until: clock + 1300 });
    prevMood = mood;
    relayout();
  });

  // the mock test's state (lab only). Declared before the frame listener reads it (task 4 r2 fix 5: a frame
  // that ran before this line threw "Cannot access 'test' before initialization").
  const test = { phase: 'off', timed: false, i: 0, picks: [], endsAt: 0, shown: -1, timeEl: null, fillEl: null, def: mockTest(lesson) };
  // Practice for you (js/skills.js): its run uses the mock test's panel and screen ('test')
  const pfy = { on: false, from: 'practice', pool: [], size: SET, i: 0, picked: [], last: [], before: {}, cur: null, struck: [], phase: 'ask', fb: null, firsts: 0 };
  orbit.on('frame', ({ dt, now }) => {
    const real = lastNow ? clamp((now - lastNow) / 1000, 0, 0.05) : 0;
    lastNow = now; clock = now;
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) { const t = timers[i]; timers.splice(i, 1); t.fn(); }
    if (fading.length && fading[0].until <= now) { fading = fading.filter(f => f.until > now); relayout(); }
    if (layoutDirty) doLayout();
    const gliding = stageOf.gliding;
    const cur = stageOf.frame(dt);
    if (gliding) { moveDock(); moveSheet(); }
    if (cur) {
      // His line first: it goes where place.js says (rule 7 keeps the input; the line only follows).
      moveLine(cur);
      // M5: he leans closer or farther after an answer. Only his drawn spot changes, fitted into what is
      // visible above his line (task 7 r1 fix 1): his whole footprint, spheres included, stays above the
      // line's top edge at every frame, so he never covers his line, the bubbles or the input below it.
      const lv = lean.step(real, reduceMotion ? 3 : 7);
      let use = cur;
      if (screen === 'class') {
        const t = stageOf.truth;
        // and below the board's part of the screen, so a lean never covers a caption (task 4 r4, D57)
        noGo.left = t.left; noGo.top = Math.max(t.top, Number.isFinite(boardBottom) ? boardBottom : t.top); noGo.right = t.right;
        noGo.bottom = Math.min(t.bottom, M.lineH && Number.isFinite(lineY) ? lineY - 2 : t.bottom);
        use = leanSpot(cur, lv, orbit.mood, noGo, stageOf.footprint, M.W, leanOut);
      }
      spot.x = use.x; spot.y = use.y; spot.scale = use.s / Math.min(cw, ch);
      // riding along the line camera: a little across into turns, a hop or a dip, a little smaller at
      // speed (never further down than a few px, so he stays clear of his line)
      if (screen === 'class' && boardOn === lineBoard) {
        const R = lineBoard.ride;
        spot.x += R.dx; spot.y += Math.min(4, R.dy); spot.scale *= R.scale;
      }
      const cut = cutStage.playing && cutting;
      orbit.setPlace(cut || diving || spot);
      // no floor while a cutout has him big in the middle, so none of his spheres is cut off
      orbit.setFloor(!cut && screen === 'class' && M.lineH && Number.isFinite(lineY) ? lineY - 2 : null);
      board.setFloor((screen === 'class' || screen === 'board') && M.lineH && Number.isFinite(lineY) ? lineY - 2 : null);
    }
    board.frame(real);
    rideOn();
    restingSays();
    syncView();
    watchPencil(real);
    // quiet comes on slowly (about a second) and goes at once, so feedback is never muted
    const think = thinking();
    quietNow += ((think ? 1 : 0) - quietNow) * (1 - Math.exp(-real * (think ? 1.6 : 10)));
    if (quietNow < 0.001) quietNow = 0;
    orbit.pose.quiet = quietNow;
    if (test.phase === 'run' && test.timed) tickTest(now);
    if (auto) tickAuto(now);
  });

  // ====================== whose touch is it ======================
  let grab = null;   // a touch that belongs to the board: { id, x, y, moved }
  stage.addEventListener('pointerdown', e => {
    if (e.target !== canvas || (screen !== 'class' && screen !== 'board') || sheetDoc) return;
    if (grab) { e.stopPropagation(); return; }                                   // one board finger at a time
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.pointerType === 'touch' && inEdgeZone(e.clientX, e.clientY, innerWidth, innerHeight, M.safe.bottom)) return; // iOS's own swipes
    if (isOnOrbit(e.clientX, e.clientY, orbit.geometry(), orbit.spheres, { near: TOUCH.NEAR, grab: TOUCH.GRAB_PX })) return; // his
    e.stopPropagation();
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, moved: false };
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* fine without */ }
  }, true);
  stage.addEventListener('pointermove', e => {
    if (!grab || e.pointerId !== grab.id) return;
    e.stopPropagation();
    const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
    grab.x = e.clientX; grab.y = e.clientY;
    if (!grab.moved) {
      grab.far += Math.hypot(dx, dy);
      if (grab.far <= MOVE_PX) return;
      grab.moved = true;
    }
    board.pan(dx, dy);                                                           // look back
    syncView();
  }, true);
  const endGrab = e => {
    if (!grab || e.pointerId !== grab.id) return;
    e.stopPropagation();
    const tap = !grab.moved && e.type === 'pointerup';
    grab = null;
    if (tap && board.overviewing) {                                              // overview: a tap goes to that sketch
      const id = board.itemAt(e.clientX, e.clientY);
      if (id) { board.lookAt(id); syncView(); }
    } else if (tap) board.finish();                                              // a tap finishes the sketch
    else if (typeof board.release === 'function') board.release();               // a swipe let go: the line board settles on a moment
  };
  stage.addEventListener('pointerup', endGrab, true);
  stage.addEventListener('pointercancel', endGrab, true);

  // ====================== bubbles ======================
  let bubbleRun = 0;
  // items: [{ label, onTap, primary, struck }]. They leave and arrive with a short fade.
  // She typed where a tap is needed: the buttons hop, and his line stays (never covers a question, Knowie),
  // with a small note under it about himself. The next step's line replaces it.
  function tapNote() {
    nudgeBubbles();
    orbit.setLine(`${partsOf(step)}\n~${vary('taps', SAY.taps)}`);
  }
  // a small hop on the buttons: "tap one of these", without saying it
  function nudgeBubbles() {
    bubbles.classList.remove('nudge');
    void bubbles.offsetWidth;
    bubbles.classList.add('nudge');
    setTimeout(() => bubbles.classList.remove('nudge'), 700);
  }
  function setBubbles(items, { wrap = false, centre = false, label = 'Ways to answer' } = {}) {
    const run = ++bubbleRun;
    const hadFocus = bubbles.contains(document.activeElement);
    let shownAt = 0;
    const apply = () => {
      if (run !== bubbleRun) return;
      shownAt = performance.now();
      put(bubbles, ...items.map(it => el('button', {
        type: 'button', class: `bubble${it.primary ? ' primary' : ''}${it.struck ? ' struck' : ''}${it.cls ? ` ${it.cls}` : ''}`,
        'aria-disabled': it.struck ? 'true' : null,
        'aria-label': it.struck ? `${it.label}, already tried` : null,
        // a quick second tap meant for what was here before (Tap to skip, Next) never lands on what came next
        onclick: () => { if (!it.struck && run === bubbleRun && performance.now() - shownAt > 350) it.onTap(); },
      }, el('span', { class: 't' }, it.label))));
      bubbles.classList.toggle('wrap', wrap && items.length !== 4);
      bubbles.classList.toggle('pairs', wrap && items.length === 4);
      bubbles.classList.toggle('centre', centre);
      bubbles.setAttribute('aria-label', label);
      bubbles.scrollLeft = 0;
      bubbles.classList.remove('out', 'nudge');
      // focus stays in the group, not on its first answer: Enter alone must never pick one (task 4 fix 9)
      if (hadFocus) { bubbles.setAttribute('tabindex', '-1'); bubbles.focus({ preventScroll: true }); }
      relayout();
    };
    if (!bubbles.childElementCount || reduceMotion) apply();
    else { bubbles.classList.add('out'); setTimeout(apply, 140); }
  }

  // ====================== screens ======================
  const showPanel = panelShower({ delay: reduceMotion ? 0 : 300 });
  // the input shows only where typing is the point: the history class's guess (and the tree lab's board)
  function syncBar(name = screen) {
    const want = name === 'board' || (name === 'class' && mode === 'history' && step && step.id === 'guess' && step.wait === 'answer' && H.guess.free);
    if (bar.hidden === !want) return;
    bar.hidden = !want;
    relayout();
  }
  function setScreen(name) {
    // leaving for another screen: a cutout is over at once (into the end screen it carries on)
    if (name !== screen && name !== 'end') cutStage.stop();
    else if (name !== screen) cutStage.refresh();       // the end screen came in under it: a new picture for its wave
    screen = name;
    root.dataset.screen = name;
    const isTab = TABS.includes(name);
    leave.hidden = isTab || (name === 'pick' && !saved.test) || !!sheetDoc;
    tabs.hidden = !isTab || !!sheetDoc;
    for (const k of TABS) { tabBtn[k].classList.toggle('on', name === k); if (name === k) tabBtn[k].setAttribute('aria-current', 'page'); else tabBtn[k].removeAttribute('aria-current'); }
    syncBar(name);
    overviewBtn.hidden = name !== 'class' || !!sheetDoc;
    if (name !== 'class') setOverview(false);
    leave.setAttribute('aria-label', name === 'test' ? (pfy.on ? 'Leave practice' : 'Leave the test') : name === 'class' ? 'Leave the class' : 'Back');
    bubbles.classList.toggle('none', ['end', 'test', 'pick', 'soon', 'deck', ...TABS].includes(name));
    showPanel(homePanel, name === 'home');
    showPanel(pickPanel, name === 'pick');
    showPanel(soonPanel, name === 'soon');
    showPanel(notesPanel, name === 'deck');
    for (const k of ['path', 'learn', 'practice', 'notes']) showPanel(tabPanel[k], name === k);
    showPanel(endPanel, name === 'end');
    showPanel(testPanel, name === 'test');
    input.placeholder = name === 'board' ? lesson.placeholder : 'Message Orbit';
    status('screen', name);
    relayout();
  }
  const calm = () => { orbit.setMood('calm'); };   // always: it also lets go of a held line

  function goHome() {
    runId++; auto = null; step = null; nextReady = false; mode = null; running = null; pendingStep = null; runner = null;
    leanTo(null); tick = null; clearTimeout(faceTimer); board.hideNote(null);
    input.placeholder = 'Message Orbit';
    if (!saved.test) return openPicker('first');
    setScreen('home');
    calm();
    setBubbles([]);
    renderHome();
    board.finish();
    board.drift('up');                              // the sheet slides away below; home is above it
    const run = runId;
    after(1100, () => { if (run === runId) board.clear(); });
    status('beat', '-'); status('mistakes in a row', '-');
  }

  function openBoard() {
    runId++;
    settings.cycle = false;
    useBoard('sheet');
    board.clear();
    setScreen('board');
    calm();
    orbit.setLine(lesson.ask);
    setBubbles([{ label: lesson.suggestion, onTap: () => startClass(lesson.suggestion) }], { label: 'Suggestion' });
  }

  function startClass(text, route = null, { force = false } = {}) {
    const run = ++runId;
    forceOffer = force;
    settings.cycle = false;
    const offTopic = route ? false : !aboutTopic(text, lesson.topicWords);
    nextReady = false; step = null; mode = null; running = lesson;
    useBoard('sheet');
    board.clear();
    setScreen('class');
    setBubbles([]);
    input.value = '';
    input.blur();
    klass = newKlass();
    // the handwriting font has to be there before the first line is measured (it can't hang: 1.5 s at most)
    fonts.then(() => {
      if (run !== runId) return;
      let s = klass.start();
      for (const e of route || []) { applyBoard(s, true); s = e === 'next' ? klass.next() : e === 'deeper' && klass.canGoDeeper ? klass.deeper() : klass.answer(e); }
      render(s, offTopic ? lesson.onlyThis : '');
    });
  }

  // ---------- the feel after an answer (task 7: M1, M3, M4, M5; work/designer-motion/motion-proposal.md) ----------
  const lean = createLean(), leanOut = { x: 0, y: 0, s: 1 }, noGo = { left: 0, top: 0, right: 0, bottom: 0 };
  let leanTimer = null, faceTimer = 0, tick = null;
  const leanTo = name => { lean.aim(leanTarget(name, reduceMotion)); status('lean', name || 'rest'); };
  // M1: after a wrong answer the confused face plays, then he is calm again within about 1.3 s.
  // His line (the explanation) stays: setFace changes only the face.
  function faceBackSoon(s, afterAnswer = false) {
    clearTimeout(faceTimer);
    // the wrong face always; after any answer, every other mood too (recovered, proud, think): calm by 1.5 s
    if (s.mood !== 'wrong' && !(afterAnswer && s.mood !== 'calm')) return;
    faceTimer = setTimeout(() => { if (step === s && orbit.mood !== 'calm') orbit.setFace('calm'); }, reduceMotion ? 600 : 700);
  }
  // M3 + M4: a right answer. One sphere runs to the answer she picked and back; his spheres wire up
  // for 0.8 s, the line to her answer in orange; his eyes go happy for a beat. No bounce, no words.
  orbit.addOverlay((ctx, view) => {
    if (!tick) return;
    // the packet and the orange line stop above his line wherever the line is now (it moves when the text changes)
    if (tick.target && Number.isFinite(lineY)) tick.target.y = Math.min(tick.target.y, lineY - 10);
    if (!drawTick(ctx, view, tick, performance.now(), reduceMotion)) tick = null;
  });
  function nod(target) {
    const cr = canvas.getBoundingClientRect();
    const stop = Number.isFinite(lineY) ? lineY - 10 : Infinity;     // canvas and line share the stage's origin
    tick = { t0: performance.now(), target: target ? { x: target.x - cr.left, y: Math.min(target.y - cr.top, stop) } : null };
    if (!orbit.pose.face) {
      orbit.pose.face = hopFace;
      setTimeout(() => { if (orbit.pose.face === hopFace) orbit.pose.face = null; }, 700);
    }
  }
  // M5: where he leans for a step. After her answer he comes close while he talks to her, then moves
  // out of the way while she reads the next question; on a look-back he stands beside the sketch.
  const LOOK_BACK = new RegExp(':(refute|analogy|look)' + '$');
  function leanFor(s) {
    if (mode !== 'history' && mode !== 'review') return null;
    if (LOOK_BACK.test(s.id)) return 'sketch';
    if (s.wait === 'answer' && qidOf(s.id)) return 'far';
    return null;
  }

  // ---------- one step of the class on screen ----------
  // Orbit's line for a class step, in parts (Liam, 18 Nov 2026: a clear hierarchy, fewer words): a small
  // note above (what came before: "Yes.", where a question comes from), the lead in bold, the body lighter,
  // an aside small. A moment's says is { lead, body, aside }; a question's last line is the question; a
  // wrong answer's lines are the verdict, why, and the lesson again. Anything else stays one plain line.
  const PARTS_RE = /^((?:Back to [^.?]+\.)|(?:Last one\.))\s+(.+)$/;
  function partsOf(s, before = '') {
    const says = (s.says || []).filter(Boolean), out = [], pre = before ? [before] : [];
    const add = (mark, t) => { if (t) out.push(mark + String(t).replace(/\n/g, ' ')); };
    const obj = says.findIndex(x => typeof x === 'object');
    if (s.wait === 'answer' || s.kind === 'ask') {
      const last = says[says.length - 1];
      pre.push(...says.slice(0, -1).filter(x => typeof x === 'string'));
      if (last && typeof last === 'object') { add('^', [...pre, last.pre].filter(Boolean).join(' ')); add('#', last.lead); add('', last.body); add('~', last.aside); return out.join('\n'); }
      let q = String(last || '');
      const m = PARTS_RE.exec(q);
      if (m) { pre.push(m[1]); q = m[2]; }
      add('^', pre.join(' ')); add('#', q);
      return out.join('\n');
    }
    if (obj >= 0) {
      const o = says[obj];
      pre.push(...says.slice(0, obj).filter(x => typeof x === 'string'));
      add('^', pre.join(' ')); add('#', o.lead); add('', o.body);
      add('~', [o.aside, ...says.slice(obj + 1).filter(x => typeof x === 'string')].filter(Boolean).join(' '));
      return out.join('\n');
    }
    if (mode && (s.mood === 'wrong' || /:(refute|analogy|look)$/.test(s.id || ''))) {
      // one bold line; anything after it small (Liam, 22 Nov 2026: two layers at most)
      add('^', pre.join(' ')); add('#', says[0]); add('~', says.slice(1).join(' '));
      return out.join('\n');
    }
    return [before, ...says].filter(Boolean).join(' ');
  }
  const plainOf = says => (says && typeof says === 'object' ? [says.lead, says.body, says.aside].filter(Boolean).join(' ') : String(says || ''));
  function applyBoard(s, instant) {
    if (s.draw) board.add(s.draw, { instant });
    if (s.redraw) board.emphasise(s.redraw.id, s.redraw.emphasis);
  }
  function render(s, before = '') {
    if (links && typeof links.step === 'function') links.step(s, mode);   // task 8 (Developer's js/links.js): which step is on screen; nothing without ?screen=
    step = s; nextReady = false;
    settings.cycle = false;
    if (orbit.mood !== s.mood) orbit.setMood(s.mood);
    // her guess, called back at its moment, small, under the moment's line
    if (mode === 'history' && H.guess && s.id === (H.guess.callbackAt || 'h02') && s.kind === 'beat') {
      const cb = callbackLine(), says = [...(s.says || [])], at = says.findIndex(x => x && typeof x === 'object');
      // after the moment's own line, as its small line (the beat at callbackAt has no body: tests/text-budget)
      if (cb) { says.splice(at >= 0 ? at + 1 : 0, 0, cb); s = { ...s, says }; step = s; }
    }
    orbit.setLine(partsOf(s, before));
    applyBoard(s, false);
    // In the history class a test question opens on the whole board, zoomed out to fit, so the class stays
    // in the background (brief, Motion 3) and nothing is clipped (tester r2-09). The caption that holds this
    // question's answer (its lookBack sketch's) is hidden until she answers; every other caption shows (D57).
    if (mode === 'history' && s.wait === 'answer' && qidOf(s.id)) {
      board.hideNote(H.questions[s.id].lookBack); status('hidden caption', H.questions[s.id].lookBack);
      // the history class opens the whole line; the SAT's flat board stays on its newest graph (a whole
      // board of graphs zoomed out is too small to read)
      if (H.board !== 'sheet') board.overview();
    } else {
      // back to the sketch (refute, analogy) or the reveal (look): he says what taught it, so its caption shows
      if (mode === 'history' && /:(refute|analogy|look)$/.test(s.id)) { board.hideNote(null); status('hidden caption', 'none'); }
      if (s.view) board.focus(s.view);
    }
    if (s.redraw || (s.view && !s.draw && s.kind === 'say')) boardLookUntil = clock + 2200;
    if (s.effect === 'hop' && !mode) hop();          // the tree class (lab) keeps its hop; history uses the nod (M3)
    faceBackSoon(s);
    if (leanTimer) { leanTimer(); leanTimer = null; }
    leanTo(leanFor(s));
    status('beat', `${s.beat} (${s.id})`);
    status('mistakes in a row', String(s.mistakes));
    if (auto) auto.at = clock + 1200;
    if (s.kind === 'end') return mode ? showRunEnd() : showEnd();
    syncBar();
    if (mode === 'history' && s.id === 'guess' && s.wait === 'answer' && !board.has('guess')) { board.add(guessNote()); board.focus('guess'); }
    if (mode === 'history' && s.id === 'guess' && s.wait === 'answer') {
      // the history class: she types it (D37): the field is the way in; "Not sure" is the one button, and it's kind
      if (H.guess.free) {
        input.placeholder = 'Type your guess';
        setBubbles([{ label: "I'm not sure", onTap: () => commitGuess('') }], { centre: true, label: 'Or' });
      } else {
        // she picks one (still a committed guess, never marked); "Not sure" is kind, like before
        setBubbles(H.guess.choices.filter(c => c.id !== 'own').map(c => ({ label: c.label, onTap: () => (c.id === 'unsure' ? commitGuess('') : commitGuess(c.label, c.id)) })), { wrap: true, label: 'Your guess' });
      }
      return;
    }
    if (s.wait === 'answer') {
      setBubbles(mixed(`class:${H.id}:${s.id}`, s.question.choices).map(c => ({ label: c.label, struck: c.struck, onTap: () => onAnswer(c.id) })), { wrap: true, label: 'Answers' });
    } else if (board.drawing) {
      // while he draws: a visible way to skip it (brief, Motion and feel item 1). Next comes when it's done.
      setBubbles([{ label: 'Tap to skip', cls: 'skip', onTap: skipDrawing }], { centre: true, label: 'Skip the drawing' });
    } else showNext();
  }
  function skipDrawing() {
    if (screen !== 'class' || !step || step.wait !== 'next') return;
    board.finish();
    if (!nextReady) showNext();
  }
  function showNext() {
    nextReady = true;
    setBubbles([{ label: 'Next', primary: true, onTap: onNext }], { centre: true, label: 'Move on' });
  }
  function onDrawn(id) {
    if (id === 'myguess' && pendingStep) return flushGuess();
    if (screen === 'class' && step && step.wait === 'next' && step.draw && step.draw.id === id && !nextReady) showNext();
  }
  function onNext() {
    if (runner && screen === 'class') return runner.next();
    if (screen !== 'class' || !step || step.wait !== 'next') return;
    if (board.drawing) { board.finish(); return; }
    render(klass.next());
  }
  function onAnswer(id) {
    if (runner && screen === 'class' && step && step.wait === 'answer') return runner.answer(id);
    if (screen !== 'class' || !step || step.wait !== 'answer') return;
    if (onGuessStep()) return;
    const cut = recordFirst(step, id);
    const picked = step.question && step.question.choices.find(c => c.id === id);
    const btn = picked && [...bubbles.querySelectorAll('.bubble')].find(b => b.textContent === keepMath(picked.label));
    const r = btn ? btn.getBoundingClientRect() : null;
    const s = klass.answer(id);
    // Right: the reaction stays on the answer (Liam, 22 Nov 2026: one job per screen). Her pick, marked,
    // and his one line ("Yes. …"); then the next screen on its own, without that line on top.
    // Ask first (the lab's reveal questions): any pick gets this, the right answer marked and hers struck.
    const reveal = !!(step.question && step.question.reveal);
    const react = mode && picked && (picked.right || reveal) && s !== step && s.kind !== 'end' && s.says.length > 1 && typeof s.says[0] === 'string';
    if (react) {
      const run = runId, rest = { ...s, says: s.says.slice(1) };
      const right = step.question.choices.find(c => c.right);
      step = { ...step, wait: 'none' };
      orbit.setLine(`#${s.says[0]}`);
      // the right answer, marked green, and his "Yes." stays until she taps Next (usability round, 26 Nov
      // 2026: at 1.3 s slower readers never saw it and asked "was I right?"; Practice works this way too)
      const go = () => { if (run === runId && step && step.wait === 'none') render(rest); };
      setBubbles([{ label: right.label, cls: `got${picked.right ? ' ok' : ''}`, onTap: () => {} }, { label: 'Next', primary: true, onTap: go }], { wrap: true, centre: true, label: 'The answer' });
    } else if (s !== step) render(s);
    if (mode && s === step) faceBackSoon(s, true);
    if (mode && picked && picked.right) {
      if (!cut) nod(r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null);   // a cutout takes the nod's place
      // close while he says "Yes.", then out of the way for the next question
      leanTo('close');
      if (mode === 'history') { board.hideNote(null); status('hidden caption', 'none'); }
      const run = runId, here = step;
      leanTimer = after(1100, () => {
        leanTimer = null;
        if (run !== runId || step !== here) return;
        leanTo(leanFor(here));
        if (mode === 'history' && here.wait === 'answer' && qidOf(here.id)) { board.hideNote(H.questions[here.id].lookBack); status('hidden caption', H.questions[here.id].lookBack); }
      });
    }
  }
  // The second way into Go deeper, from "Again?" (only until she has done it)
  function goDeeper() {
    if (!klass.canGoDeeper) return;
    closeSheet(); test.phase = 'off';
    setScreen('class');
    render(klass.deeper());
  }
  // Q1 right: a small hop and happy eyes (only if no gesture has his face right now).
  const hopFace = { kind: 'happy', amount: 1 };
  function hop() {
    orbit.jump({ spin: false, height: 1, byUser: false });
    if (orbit.pose.face) return;
    orbit.pose.face = hopFace;
    after(1100, () => { if (orbit.pose.face === hopFace) orbit.pose.face = null; });
  }

  // ---------- typing ----------
  function onSubmit() {
    const text = input.value.trim();
    if (onGuessStep()) {
      if (!text) { orbit.setLine(H.guess.empty, 3500); return; }
      return commitGuess(text);
    }
    if (!text) { if (screen === 'home') orbit.setLine(SAY.homeEmpty, 3500); return; }
    input.value = '';
    if (screen === 'home') {
      // an honest keyword router (option A, lessons/router.js): known words open a screen, nothing else pretends
      input.blur();
      // the SAT class (until onboarding and the new home list it): its own words open it
      if (aboutTopic(text, SAT_SYSTEMS.topicWords) && !aboutTopic(text, UK_HISTORY.topicWords)) return startHistory('', SAT_SYSTEMS);
      const r = route(text);
      status('typed', `${r.to}${r.id ? ` ${r.id}` : ''}`);
      if (r.to === 'class') return startHistory(r.later ? (r.id === UK_GOVERNMENT.id ? SAY.homeLaterGov : SAY.homeLater) : '', lessonOf(r.id) || UK_HISTORY);
      if (r.to === 'test') return openSoon({ kind: 'test', item: testById(r.id) }, 'home');
      if (r.to === 'topic') return openSoon({ kind: 'topic', item: CLASSES.find(c => c.id === r.id) }, 'home');
      orbit.setLine(SAY.homeUnknown);
      setBubbles([{ label: 'Start the class', primary: true, onTap: () => { let next = null; try { next = study().nextClass; } catch (e) { next = null; } startHistory('', (next && lessonOf(next.id)) || H); } }], { centre: true, label: 'Start' });
    } else if (screen === 'pick' || screen === 'soon') {
      orbit.setLine(`${vary('taps', SAY.taps)} Pick one up there.`, 3000);
    } else if (screen === 'board') {
      startClass(text);
    } else if (screen === 'class' && step) {
      if (step.wait === 'answer') {
        const id = matchChoice(text, step.question.choices);
        if (id) { input.blur(); onAnswer(id); } else tapNote();
      } else if (isMoveOn(text)) { input.blur(); onNext(); }
      else tapNote();
    } else if (screen === 'end') {
      orbit.setLine(`${vary('taps', SAY.taps)} Pick one below.`, 3000);
    }
  }
  // The keyboard is coming: lift the bar and start Orbit moving now, not when it has arrived.
  // A finger landing on the input is the earliest sign (before focus, before the keyboard moves).
  let kbTimer = 0;
  const keyboardComing = () => {
    if (!ios || M.expectKb) return;
    M.expectKb = true; relayout();
    clearTimeout(kbTimer);
    kbTimer = setTimeout(() => { M.expectKb = false; relayout(); }, 900);
  };
  const typing = t => !!t && typeof t.matches === 'function' && t.matches('input[type="text"]');
  ui.addEventListener('pointerdown', e => { if (typing(e.target) && document.activeElement !== e.target) keyboardComing(); }, true);
  ui.addEventListener('focusin', e => { if (typing(e.target)) keyboardComing(); });
  ui.addEventListener('focusout', e => { if (typing(e.target)) { clearTimeout(kbTimer); M.expectKb = false; relayout(); } });

  function onLeave() {
    if (screen === 'deck') return openTab('notes');
    if (sheetDoc) return closeSheet();
    if (screen === 'soon' && soonFrom === 'pick') { openPicker(pickMode, 'list'); pickMore = true; return renderPick(); }
    if (screen === 'pick') {
      if (pickStep === 'target' || pickStep === 'restart') { pickStep = 'date'; return renderPick(); }
      if (pickStep === 'list') return toStep('door');
      if (pickStep === 'focus' && pickMode === 'order') return orderFrom === 'path' ? openTab('path') : goHome();
      if (pickStep === 'focus' && pickMode === 'first' && (testById(saved.test) || {}).words) return toStep('english');
      if (pickStep === 'focus' || pickStep === 'english') return toStep('list');
      if (pickStep === 'door' && pickMode === 'change' && saved.test) return toStep('date');
      if (pickMode === 'after') return backToClassEnd(null);
    }
    if (screen === 'test' && pfy.on) return leavePfy();
    if (screen === 'test') return backToEnd();
    goHome();
  }

  // ====================== the end: "Again?" (SPEC-CLASS §3.4) ======================
  const card = (title, sub, onTap, cls = '', ...more) => el('button', { type: 'button', class: `card ${cls}`.trim(), onclick: onTap },
    ...more, el('strong', {}, title), sub ? el('span', {}, sub) : null);
  const notBuilt = () => orbit.setLine(lesson.after.notBuilt, 4500);
  function buildEnd() {
    const a = lesson.after;
    put(endInner,
      // grouped (§11): again in a new way first; then checking yourself,
      // above the things to read next
      el('h2', {}, 'Again?'),
      card('A new way', a.newWay, notBuilt, 'recommended', el('span', { class: 'tag' }, 'Recommended')),
      card('Same way', 'Restarts this class.', () => startClass(lesson.suggestion)),
      el('h3', {}, 'Test yourself'),
      card('Mock test', mockTest(lesson, { deeper: wentDeeper }).blurb, openTest),
      el('h3', {}, 'Keep going'),
      lesson.deeper && !wentDeeper ? card('Go deeper: the real names', 'The test version: glucose, chloroplasts, the equation.', goDeeper, 'deeper') : null,
      el('p', { class: 'group-sub' }, 'Next to this'),
      el('div', { class: 'chips' }, ...a.topics.map(t => el('button', { type: 'button', class: 'bubble', onclick: notBuilt }, t))),
      el('p', { class: 'group-sub' }, 'From your notes'),
      ...a.docs.map(d => {
        const b = el('button', { type: 'button', class: 'card doc', onclick: () => openDoc(d, b) },
          el('strong', {}, d.title), el('span', {}, d.meta), el('span', { class: 'passage' }, el('mark', {}, d.mark)),
          d.check ? el('span', { class: 'check-q' }, `Check: ${d.check.q}`) : null);
        return b;
      }),
    );
  }
  function showEnd() {
    auto = null;
    if (klass.wentDeeper && !wentDeeper) { wentDeeper = true; buildEnd(); }   // the row goes; the test gains a question
    status('went deeper', wentDeeper ? 'yes' : 'no');
    setBubbles([]);
    setScreen('end');
    board.drift('down');                            // the view drifts on past the last sketch
  }
  function backToEnd() {
    test.phase = 'off';
    if (testFrom === 'home') { testFrom = 'end'; return goHome(); }
    if (mode === 'history') buildRunEnd();
    setScreen('end');
    orbit.setMood('proud');
  }

  // ---------- a document, opened at the highlighted passage ----------
  // The sheet slides up from the bottom; Orbit stands above it (js/place.js). One thing at a time in it.
  function showSheet(what, opener, title, meta, closeLabel) {
    if (!sheetDoc) sheetPrevLine = orbit.line;
    sheetDoc = what; sheetOpener = opener;
    sheetTitle.textContent = title;
    sheetMeta.textContent = meta;
    sheetClose.setAttribute('aria-label', closeLabel);
    if (sheet.hidden) { sheet.style.transform = ''; sheetY = NaN; sheetPx = NaN; sheet.style.height = ''; } // closed (the stylesheet's place) until the first frame moves it
    sheet.hidden = false;
    root.classList.add('sheet-open');
    leave.hidden = true; overviewBtn.hidden = true;
    endPanel.classList.add('under');
    syncView();
    relayout();
  }
  function closeSheet() {
    if (!sheetDoc) return;
    sheetDoc = null;
    root.classList.remove('sheet-open');
    endPanel.classList.remove('under');
    leave.hidden = screen === 'home';
    overviewBtn.hidden = screen !== 'class';
    orbit.setLine(sheetPrevLine);                                 // what he was saying before it opened (quiet stays quiet)
    if (document.activeElement && sheet.contains(document.activeElement)) document.activeElement.blur();
    relayout();
    if (sheetOpener && !sheetOpener.closest('[hidden]')) sheetOpener.focus({ preventScroll: true });
    sheetOpener = null;
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetDoc && !(labPanel && !labPanel.hidden)) closeSheet(); });

  // ---------- a document, opened at the highlighted passage ----------
  function openDoc(doc, opener) {
    const mark = el('mark', {}, doc.mark);
    let check = null;
    if (doc.check) {
      const answer = el('p', { class: 'check-a', hidden: true }, doc.check.a);
      const show = el('button', { type: 'button', class: 'btn', 'aria-expanded': 'false', onclick: () => {
        answer.hidden = false; show.setAttribute('aria-expanded', 'true'); show.hidden = true;
      } }, 'Show the answer');
      check = el('div', { class: 'check-box' }, el('strong', {}, 'Test yourself'), el('p', {}, doc.check.q), show, answer);
    }
    put(sheetBody, ...doc.before.map(t => el('p', {}, t)), el('p', {}, mark), check, ...doc.after.map(t => el('p', {}, t)));
    showSheet(doc, opener, doc.title, doc.meta, 'Close the document');
    orbit.setLine(doc.check ? `${SAY.doc} Then try the question under it.` : SAY.doc);
    // scrolled to the highlight, with a little of what comes before it
    sheetBody.scrollTop = Math.max(0, mark.offsetTop - sheetBody.offsetTop - 56);
    sheetClose.focus({ preventScroll: true });
  }

  // ====================== the mock test: untimed unless she times it (§11) ======================
  // Low stakes: no clock by default (a "Time it" switch adds one), and the results lead with what to
  // look at again, before any number.
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  let testFrom = 'end';
  function openTest(fromLesson = null) {
    test.phase = 'intro';
    testFrom = fromLesson && fromLesson.id ? 'home' : 'end';
    if (testFrom === 'home') H = fromLesson;
    // the history class's own test (q1–q5, the Life in the UK format); the tree class's with the glucose
    // question if she went deeper
    test.of = testFrom === 'home' || mode === 'history' || mode === 'review' ? H : lesson;
    test.def = test.of === H ? mockTest(H) : mockTest(lesson, { deeper: wentDeeper });
    setScreen('test');
    calm();
    orbit.setLine("Take your time. I'll keep quiet while you work.");   // the card says what it is; he doesn't repeat it
    drawTest();
  }
  function startTest() {
    const t = test.def;
    test.phase = 'run'; test.i = 0; test.picks = []; test.shown = -1;
    reshuffle('test:');
    test.endsAt = test.timed ? clock + t.seconds * 1000 : Infinity;
    settings.cycle = false;
    orbit.setMood('think');                         // quiet while she works
    drawTest();
  }
  // Each answer is saved as she gives it (19 Nov 2026): a miss comes back in practice like a class one, a
  // right answer counts as practice for a question already there. Questions without an id (the lab's
  // tree class) aren't saved. inClass: false, so they never count as the class's own questions.
  function recordTestAnswer(q, choiceId) {
    if (!q || !q.id || !test.of || !test.of.id) return;
    const ok = q.choices.some(c => c.right && c.id === choiceId);
    st.recordAnswer(`${test.of.id}:${q.id}`, ok, { inClass: false });
    moveSkill(`${test.of.id}:${q.id}`, ok ? RIGHT : WRONG);
  }
  function endTest(timeUp) {
    const qs = test.def.questions;
    test.phase = 'score';
    if (test.of && test.of.id && test.picks.length && test.def.questions.some(q => q.id)) saved.setMockDone();
    const missed = qs.filter((q, i) => !q.choices.some(c => c.right && c.id === test.picks[i])).length;
    calm();
    orbit.setLine(timeUp ? SAY.testTime : missed ? SAY.testLook : vary('testAll', SAY.testAll));
    drawTest();
  }
  function tickTest(now) {
    const total = test.def.seconds, left = Math.max(0, Math.ceil((test.endsAt - now) / 1000));
    if (left !== test.shown && test.timeEl) {
      test.shown = left;
      test.timeEl.textContent = fmt(left);
      test.timeEl.classList.toggle('low', left <= 10);
      test.fillEl.style.transform = `scaleX(${left / total})`;
    }
    if (now >= test.endsAt) endTest(true);
  }
  function drawTest() {
    const t = test.def, qs = t.questions;
    test.timeEl = test.fillEl = null;
    if (test.phase === 'intro') {
      const timeIt = el('input', { type: 'checkbox', id: 'timeIt', role: 'switch' });
      timeIt.checked = test.timed;
      timeIt.addEventListener('change', () => { test.timed = timeIt.checked; });
      put(testInner,
        el('h2', {}, 'Mock test'),
        el('p', { class: 'test-q' }, t.blurb),
        el('label', { class: 'time-toggle', for: 'timeIt' }, timeIt, el('span', { 'aria-hidden': 'true' }), `Time it (${t.seconds >= 120 ? `${Math.round(t.seconds / 60)} minutes` : `${t.seconds} seconds`})`),
        el('div', { class: 'row' },
          el('button', { type: 'button', class: 'btn primary', onclick: startTest }, 'Start'),
          el('button', { type: 'button', class: 'btn', onclick: backToEnd }, 'Not now')));
    } else if (test.phase === 'run') {
      const q = qs[test.i];
      if (test.timed) {
        test.timeEl = el('span', { class: 'test-time', role: 'timer', 'aria-label': 'Time left' }, fmt(Math.max(0, Math.ceil((test.endsAt - clock) / 1000))));
        test.fillEl = el('div', { class: 'test-fill' });
        test.shown = -1;
      }
      put(testInner,
        el('div', { class: 'test-head' }, el('span', {}, `Question ${test.i + 1} of ${qs.length}`), test.timeEl),
        test.timed ? el('div', { class: 'test-track' }, test.fillEl) : null,
        el('p', { class: 'test-q' }, q.text),
        ...mixed(`test:${test.i}:${q.id || q.text}`, q.choices).map(c => el('button', { type: 'button', class: 'card', onclick: () => {
          test.picks[test.i] = c.id; recordTestAnswer(q, c.id); test.i++;
          if (test.i >= qs.length) endTest(false); else drawTest();
        } }, el('strong', {}, c.label))));
      decorate(testInner);
      const first = testInner.querySelector('.card');
      if (first && testPanel.contains(document.activeElement)) first.focus({ preventScroll: true });
    } else if (test.phase === 'score') {
      const rows = qs.map((q, i) => {
        const pick = q.choices.find(c => c.id === test.picks[i]), right = q.choices.find(c => c.right);
        return { q, pick, right, ok: pick === right };
      });
      const missed = rows.filter(r => !r.ok), got = rows.length - missed.length;
      // the misses she can practise: answered wrong (not just unreached) and saved under an id
      const keep = test.of && test.of.id ? rows.filter((r, i) => !r.ok && r.pick && r.q.id).map(r => `${test.of.id}:${r.q.id}`) : [];
      const keeps = keep.length && saved.homeModel().saving;
      put(testInner,
        // what to look at again comes first; the number comes after
        el('h3', {}, missed.length ? 'Look at these again' : 'Nothing to look at again'),
        keeps ? el('p', { class: 'muted saved-note' }, `${keep.length === 1 ? "It's" : "They're"} in Practice too, whenever you want ${keep.length === 1 ? 'it' : 'them'}.`) : null,
        missed.length ? el('ul', { class: 'review' }, ...missed.map(r => el('li', {}, el('span', { html: ICON.miss }),
          el('div', {},
            el('p', {}, r.q.text),
            // answers can be whole sentences ("Boudicca's revolt drove it out"), so each gets its own label
            el('p', { class: 'muted' }, r.pick ? `You picked: ${r.pick.label}` : "You didn't get to this one."),
            el('p', { class: 'answer' }, 'Answer: ', el('strong', {}, r.right.label)),
            r.q.lookAgain ? el('p', { class: 'look-again' }, r.q.lookAgain) : null)))) : null,
        el('p', { class: 'test-tally' }, `${got} of ${qs.length} right.`),
        got ? el('ul', { class: 'review quiet' }, ...rows.filter(r => r.ok).map(r => el('li', {}, el('span', { html: ICON.right }), el('div', {}, el('p', {}, r.q.text), el('p', { class: 'muted' }, r.right.label))))) : null,
        keep.length
          ? el('div', { class: 'row' },
            el('button', { type: 'button', class: 'btn primary', onclick: () => { test.phase = 'off'; testFrom = 'end'; startReview(keep, test.of.id, 'mistakes'); } }, 'Round two'),
            el('button', { type: 'button', class: 'btn', onclick: backToEnd }, 'Done'))
          : null,
        el('div', { class: 'row' },
          keep.length ? null : el('button', { type: 'button', class: 'btn primary', onclick: backToEnd }, 'Back'),
          el('button', { type: 'button', class: keep.length ? 'link' : 'btn', onclick: startTest }, 'Try the test again')));
      decorate(testInner);
    }
    testPanel.scrollTop = 0;
  }

  // ====================== Practice for you (Liam, 19–22 Nov 2026) ======================
  // A short set from her trickiest skills right now (js/skills.js). Every answer moves its skill, and the
  // next question is picked again from where she is. A wrong pick is put right on the spot: the first time
  // just another go (the explanation would give it away), then the explanation, then the answer.
  const skillArea = id => { const sk = skillById(id), c = sk && CLASSES.find(x => x.id === sk.cls); return c ? c.area : null; };
  // a skill's strength now: what her answers made it, or, before any, the level she gave its subject
  const strengthOf = (id, m = saved.homeModel()) => (m.skills[id] ? m.skills[id].s : seedFor(m.levels[skillArea(id)]));
  function moveSkill(qid, delta) {
    const id = skillOf(qid);
    if (id) st.setSkill(id, strengthOf(id) + delta);
  }
  // what she can be asked: every question of the classes she finished that stands on its own
  function practicePool(S = study()) { return poolFor(S.done); }
  function poolFor(classIds) {
    const out = [];
    for (const cls of classIds) {
      const L = lessonOf(cls);
      if (!L) continue;
      for (const [id, q] of Object.entries(allQuestions(L))) {
        const e = QUESTIONS[`${cls}:${id}`];
        if (!e || e.skip) continue;
        out.push({ qid: `${cls}:${id}`, skill: e.skill, cls, q: { text: e.text || q.text, choices: q.choices.map(c => ({ id: c.id, label: c.label, right: !!c.right, ...(c.no ? { no: c.no } : {}) })), why: q.lookAgain || q.answer || '' } });
      }
    }
    return out;
  }
  const poolSkills = pool => [...new Set(pool.map(p => p.skill))];
  // when a skill was last practised: in this set (later = more recent), else the day it last moved
  const seenOf = m => id => { const k = pfy.on ? pfy.last.lastIndexOf(id) : -1; return k >= 0 ? 1e13 + k : (m.skills[id] ? Date.parse(m.skills[id].at) : 0); };
  // four bars and a word: never a percentage, never a score
  const meter = v => el('span', { class: `meter ${tone(v)}`, 'aria-hidden': 'true' }, ...[0, 1, 2, 3].map(k => el('i', { style: `--f:${Math.max(0, Math.min(1, v - k))}` })));
  const lbl = v => el('span', { class: `lbl ${tone(v)}` }, wordFor(v));
  // the card that starts a set (Today's Up next uses its own; this is the Practice tab's)
  function pfyCard(pool, from) {
    const m = saved.homeModel(), strength = id => strengthOf(id, m);
    return el('div', { class: 'pfy' },
      el('span', { class: 'eyebrow' }, 'Practice for you'),
      el('strong', { class: 't' }, `${Math.min(SET, pool.length)} questions from where you are now`),
      el('ul', {}, ...preview({ pool, strength, seen: seenOf(m) }).map(id => el('li', {}, meter(strength(id)), el('span', { class: 'n' }, skillById(id).name), lbl(strength(id))))),
      el('button', { type: 'button', class: 'btn primary wide', onclick: () => startPfy(from) }, 'Start'));
  }
  function startPfy(from = 'practice') {
    const pool = practicePool();
    if (!pool.length) return;
    const m = saved.homeModel();
    reshuffle('pfy:');
    Object.assign(pfy, { on: true, kind: 'practice', from, pool, size: Math.min(SET, pool.length), i: 0, picked: [], last: [], firsts: 0,
      before: Object.fromEntries(poolSkills(pool).map(id => [id, strengthOf(id, m)])) });
    test.phase = 'off';
    runId++;
    setScreen('test');
    setBubbles([]);
    orbit.setMood('think');
    orbit.setLine("Five from where you are now. I'll keep quiet.");
    pfyAsk();
  }
  function pfyNext(k) {
    const m = saved.homeModel(), open = new Set(study().open.map(e => e.q));
    return { open, pick: pickNext({ pool: pfy.pool, strength: id => strengthOf(id, m), open, last: pfy.last, picked: pfy.picked, k, size: pfy.size, seen: seenOf(m) }) };
  }
  // The quick check (22 Nov 2026): a subject she called "Got it" starts with "Show me?" instead of the
  // whole class. Five questions across the class's skills, put right on the spot like practice; all but
  // one right first go marks the class done. Same screen as Practice for you, its own ending.
  function startCheck(cls, from = 'home') {
    const list = checkList(poolFor([cls]));
    if (!list.length) return startHistory('', lessonOf(cls), { force: true });
    const m = saved.homeModel();
    reshuffle('pfy:');
    Object.assign(pfy, { on: true, kind: 'check', cls, list, from, pool: list, size: list.length, i: 0, picked: [], last: [], firsts: 0, missed: new Set(),
      before: Object.fromEntries(poolSkills(list).map(id => [id, strengthOf(id, m)])) });
    test.phase = 'off';
    runId++;
    setScreen('test');
    setBubbles([]);
    orbit.setMood('think');
    orbit.setLine(`${numWord(list.length)}, no clock. I'll keep quiet.`);
    pfyAsk();
  }
  function pfyAsk() {
    if (pfy.kind === 'check') {
      const item = pfy.list[pfy.i];
      pfy.cur = { ...item, why: "Checking you've got it", first: null, before: false };
      pfy.picked.push(item.qid); pfy.struck = []; pfy.phase = 'ask'; pfy.fb = null;
      return drawPfy();
    }
    const { open, pick } = pfyNext(pfy.i);
    const item = pfy.pool.find(p => p.qid === pick.qid);
    pfy.cur = { ...item, why: pick.why, first: null, before: open.has(pick.qid) };
    pfy.picked.push(pick.qid); pfy.struck = []; pfy.phase = 'ask'; pfy.fb = null;
    drawPfy();
  }
  function pfyAnswer(cid) {
    const c = pfy.cur, q = c.q, pick = q.choices.find(x => x.id === cid), right = q.choices.find(x => x.right);
    if (!pick || pfy.phase !== 'ask' || pfy.struck.includes(cid)) return;
    if (pick.right) {
      const firstTry = c.first === null;
      if (firstTry) { c.first = true; pfy.firsts++; st.recordAnswer(c.qid, true, { inClass: false }); moveSkill(c.qid, RIGHT); moments.answer({ right: true, first: true, wasDue: c.before, run: `${pfy.kind}-${runId}` }); }
      else moveSkill(c.qid, PUT_RIGHT);                                   // put right on the spot
      pfy.last.push(c.skill); pfy.phase = 'after';
      pfy.fb = { ok: true, lead: firstTry ? 'Yes.' : 'There it is.', body: q.why };
    } else {
      if (c.first === null) { c.first = false; st.recordAnswer(c.qid, false, { inClass: false }); moveSkill(c.qid, WRONG); if (pfy.missed) pfy.missed.add(c.skill); moments.answer({ right: false, first: true, run: `${pfy.kind}-${runId}` }); }
      pfy.struck.push(cid);
      const left = q.choices.filter(x => !x.right && !pfy.struck.includes(x.id)).length;
      pfy.fb = { ok: false, lead: pick.no || `Not ${pick.label.replace(/^(The|A|An) /, w => w.toLowerCase())}.`, body: left === 0 ? `It's ${right.label}. ${q.why}` : pfy.struck.length === 1 ? 'Have another go.' : `${q.why} One more go.` };
    }
    drawPfy();
  }
  function drawPfy() {
    const c = pfy.cur, q = c.q, sk = skillById(c.skill), m = saved.homeModel(), now = strengthOf(c.skill, m);
    put(testInner,
      el('div', { class: 'test-head' }, el('span', {}, `${pfy.kind === 'check' ? 'Quick check · ' : 'Question '}${pfy.i + 1} of ${pfy.size}`)),
      el('div', { class: 'prog', 'aria-hidden': 'true' }, ...Array.from({ length: pfy.size }, (_, k) => el('i', { class: k < pfy.i ? 'd' : k === pfy.i ? 'n' : '' }))),
      el('div', { class: 'working' },
        el('div', { class: 'w' }, el('span', { class: 'k' }, 'Working on'), el('strong', {}, sk.name),
          el('span', { class: 'why' }, `${c.why}${c.before && !pfy.struck.length && pfy.phase === 'ask' ? '. This one got you before' : ''}`)),
        meter(now)),
      el('p', { class: 'test-q' }, q.text),
      el('div', { class: 'choices' }, ...mixed(`pfy:${pfy.i}:${c.qid}`, q.choices).map(x => el('button', {
        type: 'button', class: `card choice${pfy.struck.includes(x.id) ? ' struck' : ''}${pfy.phase === 'after' && x.right ? ' right' : ''}`,
        disabled: pfy.phase === 'after' || pfy.struck.includes(x.id) ? true : null, 'aria-disabled': pfy.struck.includes(x.id) ? 'true' : null,
        onclick: () => pfyAnswer(x.id) }, el('strong', {}, x.label)))),
      pfy.fb ? el('p', { class: `fb ${pfy.fb.ok ? 'ok' : 'no'}`, role: 'status' }, el('strong', {}, pfy.fb.lead), ` ${pfy.fb.body}`) : null,
      pfy.phase === 'after' ? el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn primary wide', onclick: () => { pfy.i++; if (pfy.i < pfy.size) pfyAsk(); else pfyEnd(); } }, pfy.i + 1 < pfy.size ? 'Next' : 'See what moved')) : null);
    decorate(testInner);
    testPanel.scrollTop = 0;
    // after an answer, Next is on screen without a scroll (usability round: it sat under the edge every time)
    const b = pfy.phase !== 'ask' && testInner.querySelector('.row .btn');
    if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' }); }
    else if (pfy.fb) { const f = testInner.querySelector('.fb'); if (f) f.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' }); }
  }
  function pfyEnd() {
    if (pfy.kind === 'check') return checkEnd();
    const m = saved.homeModel(), strength = id => strengthOf(id, m);
    const touched = [...new Set(pfy.last)];
    const up = touched.filter(id => wordFor(strength(id)) !== wordFor(pfy.before[id]) && strength(id) > pfy.before[id]);
    const order = [...poolSkills(pfy.pool)].sort((a, b) => strength(a) - strength(b));
    const name = id => skillById(id).name;
    orbit.setMood('proud');
    const moved = up.length === 1 ? `${name(up[0])} moved up.` : up.length ? `${numWord(up.length)} skills moved up.` : pfy.firsts === pfy.size ? 'All right first go.' : 'Every one put right.';
    orbit.setLine(up.includes(order[0]) ? `${moved} It's still the trickiest, so that's where we keep going.` : `${moved} Keep going and I'll start with ${name(order[0])}.`);
    pfy.phase = 'end';
    put(testInner,
      el('h2', {}, 'What moved'),
      el('div', { class: 'moved' }, ...touched.map(id => {
        const a = pfy.before[id], b = strength(id);
        return el('div', { class: 'mv' }, el('strong', {}, name(id)), el('span', { class: 'from' }, wordFor(a) === wordFor(b) ? wordFor(b) : `${wordFor(a)} → ${wordFor(b)}`), meter(b));
      })),
      // "put right" only when something needed putting right (usability round: it showed after 5 of 5)
      el('p', { class: 'test-tally' }, pfy.firsts === pfy.size ? `${pfy.firsts} of ${pfy.size} right first go.` : `${pfy.firsts} of ${pfy.size} right first go. The rest put right before moving on.`),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn primary', onclick: () => startPfy(pfy.from) }, `Keep going: ${Math.min(SET, pfy.pool.length)} more`),
        el('button', { type: 'button', class: 'btn', onclick: leavePfy }, 'Done')));
    decorate(testInner);
    testPanel.scrollTop = 0;
  }
  function checkEnd() {
    const strength = id => strengthOf(id), L = lessonOf(pfy.cls);      // read fresh: the cap below changes them
    const passed = checkPassed(pfy.firsts, pfy.size);
    if (passed) st.setLastClass({ id: pfy.cls, finished: true });          // she showed it: the class is done
    // not quite: a skill that tripped her up can't still read "Got it" (her own rating started it there)
    else for (const id of pfy.missed) if (strength(id) > 2.5) st.setSkill(id, 2.5);
    orbit.setMood(passed ? 'proud' : 'calm');
    orbit.setLine(passed ? vary('checkPassed', ["Fine, you don't need me for this one.", "You've got it. I'll still come to the test."])
      : 'Okay, those fought back. The class is the quickest way in.');
    pfy.phase = 'end';
    const touched = [...new Set(pfy.last)];
    put(testInner,
      el('h2', {}, passed ? "You've got it" : 'Not quite yet'),
      el('p', { class: 'test-tally' }, `${pfy.firsts} of ${pfy.size} right first go. ${passed ? `${L.title} is marked done.` : 'The ones that got you are in Practice.'}`),
      el('div', { class: 'moved' }, ...touched.map(id => {
        const a = pfy.before[id], b = strength(id), n = skillById(id).name;
        return el('div', { class: 'mv' }, el('strong', {}, n), el('span', { class: 'from' }, wordFor(a) === wordFor(b) ? wordFor(b) : `${wordFor(a)} → ${wordFor(b)}`), meter(b));
      })),
      el('div', { class: 'row' },
        passed ? el('button', { type: 'button', class: 'btn primary', onclick: leavePfy }, 'Done')
          : el('button', { type: 'button', class: 'btn primary', onclick: () => { const cls = pfy.cls; pfy.on = false; startHistory('', lessonOf(cls), { force: true }); } }, 'Take the class'),
        passed ? null : el('button', { type: 'button', class: 'btn', onclick: leavePfy }, 'Done')));
    decorate(testInner);
    testPanel.scrollTop = 0;
  }
  function leavePfy() {
    pfy.on = false; pfy.phase = 'ask';
    if (pfy.from === 'home') return goHome();
    openTab('practice');
  }

  // ====================== the lab (only with ?lab) ======================
  function tickAuto(now) {
    if (screen !== 'class' || !step || sheetDoc || now < auto.at) return;
    if (step.wait === 'next') {
      if (!nextReady) return;
      auto.at = now + 900; onNext();
    } else if (step.wait === 'answer') {
      const open = step.question.choices.filter(c => !c.struck);
      const wrong = step.id === 'q2' && auto.wrongLeft > 0 ? open.find(c => !c.right) : null;
      if (wrong) auto.wrongLeft--;
      auto.at = now + 900;
      onAnswer((wrong || open.find(c => c.right)).id);
    }
  }
  ui.addEventListener('pointerdown', () => { auto = null; }, true);   // any touch of hers takes over
  // The lab starts every try fresh: as if she had never been through Go deeper.
  const labFresh = () => { if (wentDeeper) { wentDeeper = false; buildEnd(); } };
  if (lab && typeof lab.addClass === 'function') {
    lab.addClass({
      jumps: lesson.jumps,
      jump(id) {
        labFresh();
        let route = routeTo(lesson, id, { offer: settings.offerDeeper !== false }), force = false;
        if (!route) { route = routeTo(lesson, id); force = !!route; }          // the offer itself, with the switch off
        if (route) { auto = null; closeSheet(); test.phase = 'off'; startClass('', route, { force }); }
      },
      playMistakes() { labFresh(); closeSheet(); test.phase = 'off'; startClass(lesson.suggestion); auto = { wrongLeft: 3, at: clock + 1500 }; },
      restart() { labFresh(); auto = null; closeSheet(); test.phase = 'off'; startClass(lesson.suggestion); },
      home() { closeSheet(); test.phase = 'off'; goHome(); },
      setSpeed(v) { board.speed = v; },
    });
  }

  // ====================== round 2: picker, coming soon, personal home, the history class ======================
  // spec-home-class.md §3–§4 and its Round-2 fixes. Dates are plain dates, never a count of days (P5).
  const pad2 = n => String(n).padStart(2, '0');
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dateText(iso, { year = true } = {}) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${year ? ` ${d.getFullYear()}` : ''}`;
  }
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  // ---------- saved state: only through js/state.js (ownership.md) ----------
  // main.js passes the one state object in. If it hasn't (an older main.js), a state with no
  // storage keeps the choice for this visit only, and home says so (saving: false).
  const st = state || createState(null);
  const LESSONS = { [UK_HISTORY.id]: UK_HISTORY, [SAT_SYSTEMS.id]: SAT_SYSTEMS, [SAT_SLOPE.id]: SAT_SLOPE, [SAT_TRANSITIONS.id]: SAT_TRANSITIONS, [UK_GOVERNMENT.id]: UK_GOVERNMENT };
  const saved = {
    get test() { return st.get().test; },
    setTest: id => st.setTest(id),
    setTestDate: iso => st.setTestDate(iso),
    setBooked: v => (typeof st.setBooked === 'function' ? st.setBooked(v) : false),
    setTarget: n => st.setTarget(n),
    setFocus: list => st.setFocus(list),
    setWordHelp: on => st.setWordHelp(on),
    setMockDone: () => st.setMockDone(),
    setLevels: v => st.setLevels(v),
    setInstallSeen: () => st.setInstallSeen(),
    startOver: () => (typeof st.startOver === 'function' ? st.startOver() : false),
    homeModel: () => ({ ...st.homeModel(LESSONS), saving: st.saving }),
  };

  // ---------- the tabs (option B, 18 Nov 2026): Today, Path, Learn, Practice, Notes ----------
  const lessonOf = id => LESSONS[id] || null;
  const titleOf = id => (CLASSES.find(c => c.id === id) || {}).title || (lessonOf(id) || {}).title || '';
  const qsOf = L => (L ? L.order.filter(id => L.questions && L.questions[id]) : []);
  const firstArt = L => { const b = L && L.order.map(id => L.beats[id]).find(x => x && x.art); return b ? b.art : null; };
  // everything the tabs need, for the test she picked
  function study() {
    const m = saved.homeModel();
    const t = testById(m.test && m.test.id) || TESTS[0];
    const mine = classesFor(t.id), ready = mine.filter(c => c.ready && lessonOf(c.id)), ids = new Set(ready.map(c => c.id));
    const done = (m.done || []).filter(id => ids.has(id));
    const open = (m.mistakes || m.due || []).filter(e => ids.has(e.cls));
    const last = m.last && ids.has(m.last.id) ? m.last : null;
    const leftIn = c => { const n = qsOf(lessonOf(c.id)).length, a = last && last.id === c.id ? last.answered.length : 0; return a > 0 && a < n && !done.includes(c.id) ? n - a : 0; };
    // her road (onboarding B): on the SAT, the areas she came for in her order, the rest later
    const isReady = c => c.ready && !!lessonOf(c.id);
    const road = roadFor(t.id, m.focus || []);
    const minePlan = road.mine.flatMap(g => g.classes), laterList = road.later.flatMap(g => g.classes);
    const nextClass = [...minePlan, ...laterList].find(c => isReady(c) && !done.includes(c.id)) || null;
    const noneMine = !!nextClass && !minePlan.includes(nextClass);
    // her picks ahead of the class we start with that have nothing built yet (said plainly, never hidden)
    const skipped = [];
    if ((m.focus || []).length && nextClass) for (const g of road.mine) { if (g.classes.includes(nextClass)) break; if (!g.classes.some(isReady)) skipped.push(g.area); }
    // paced to the date: her areas' classes; if none of them is built yet, every class (nothing to pace otherwise)
    const paced = minePlan.some(isReady) ? minePlan : [...minePlan, ...laterList];
    const plan = pathPlan({ classes: paced.map(c => ({ id: c.id, title: c.title, ready: isReady(c) })), done, date: m.date, today: todayISO(),
      mockAt: m.mockAt, classAt: m.last && m.last.finished ? m.last.at : null });
    return { m, t, mine, ready, done, open, last, leftIn, plan, road, nextClass, noneMine, skipped, isReady, paced };
  }
  function openTab(k) {
    if (k === 'home') return goHome();
    runId++;
    setScreen(k);
    calm();
    setBubbles([]);
    ({ path: renderPath, learn: renderLearn, practice: renderPractice, notes: renderNotesTab })[k]();
  }
  // ---------- the swell into a class (js/swell-in.js): on for everyone (Liam's OK, 27 Nov 2026); reduced motion cuts straight in ----------
  const swell = !reduceMotion ? createSwellIn({
    ui, panel: homePanel, reduce: reduceMotion,
    orbit: { setPlace: p => { diving = { x: p.x, y: p.y, scale: p.scale }; } },
    from: () => ({ x: spot.x, y: spot.y, scale: spot.scale }),
    to: classSpotGuess,
    // the class has started: the stage takes him from where the jump left him and glides the rest
    land: () => { if (!diving) return; stageOf.put({ x: diving.x, y: diving.y, s: diving.scale * Math.min(cw, ch) }); diving = null; },
    push: () => [...homeInner.children, tabs],
  }) : null;
  // where her finger touched (a keyboard's click has none: the water starts from the button's middle)
  const tapOf = e => (e && e.detail > 0 && (e.clientX || e.clientY) ? { x: e.clientX, y: e.clientY } : null);
  function startUp(up, cardEl, src = null) {
    if (swell && cardEl && screen === 'home' && !sheetDoc) swell.play(up, cardEl, src);
    else up.go();
  }
  // Where he will stand in the class, before the class has laid itself out: the class's own spot
  // (js/place.js spotFor) for a usual first step (his line of two or three lines, two rows of answers).
  // The stage glides the last few px once the real class is there.
  const LINE_GUESS = 68, DOCK_GUESS = 218;   // measured on the history class's first step (27 Nov)
  function classSpotGuess() {
    const t = stageOf.truth, U = Math.min(cw, ch);
    const g = spotFor({ screen: 'class', w: M.W, h: M.H, vis: { left: t.left, right: t.right, top: t.top + TOP_BAR, bottom: M.H - DOCK_GUESS }, lineH: LINE_GUESS, mood: 'calm' });
    return { x: g.x, y: g.y, scale: g.s / U };
  }
  const thumb = (art, cls = 'thumb') => { const c = art ? sketchCanvas(art) : null; if (c) c.classList.add(cls); return c || el('span', { class: `${cls} ph`, 'aria-hidden': 'true' }); };
  // the test as a chip at the top: tap to change the test, its date or the target
  function testChip(S) {
    const aim = S.t.scored && S.m.target ? ` · ${S.m.target}` : '';
    return el('button', { type: 'button', class: 'test-chip', 'aria-label': `Your test: ${S.t.name}, ${S.m.date ? dateText(S.m.date) : 'no date set'}. Change`, onclick: () => openPicker('change') },
      el('span', { class: 'dot', 'aria-hidden': 'true' }), el('strong', {}, S.t.name),
      el('span', {}, ` · ${S.m.date ? dateText(S.m.date, { year: false }) : 'No date'}${aim}`));
  }
  // the path, small: a dot per step, hers in orange
  function pathStrip(S) {
    // done first, then hers, then the rest: a class done out of order never lights a segment past her dot
    const rank = { done: 0, next: 1, later: 2, end: 3 };
    const steps = S.plan.steps.filter(x => x.state !== 'soon').map((x, i) => [x, i]).sort((a, b) => (rank[a[0].state] ?? 2) - (rank[b[0].state] ?? 2) || a[1] - b[1]).map(a => a[0]);
    const word = { 'on-track': 'On time', behind: `${S.plan.thisWeek} this week`, 'no-date': 'No date', passed: 'Date passed', done: 'Done so far', waiting: 'Not built yet' }[S.plan.status];
    return el('button', { type: 'button', class: `path-strip ${S.plan.status}`, onclick: () => openTab('path') },
      el('span', { class: 'h' }, el('strong', {}, S.m.date ? `Path to ${dateText(S.m.date, { year: false })}` : 'Your path'), el('span', {}, word)),
      el('span', { class: 'dots', 'aria-hidden': 'true' }, ...steps.flatMap((x, i) => [i ? el('b', { class: x.state === 'done' ? 'd' : '' }) : null, el('i', { class: { done: 'd', next: 'n', end: 'e' }[x.state] || '' })]).filter(Boolean)));
  }

  // ---------- Today: Orbit, the path, and one thing to do now ----------
  function renderHome() {
    const S = study(), { m, t, ready, done, open, leftIn } = S;
    // the one best thing to do now (Liam: always ready, there and then)
    let up;
    const cls0 = open.length ? open[0].cls : null;
    const nextClass = S.nextClass;
    const leftClass = ready.find(c => leftIn(c));
    // Practice for you is up next once a class is done and something is still tricky (Liam: start where
    // she needs it most); then the rest of a class, then the next class; with everything done, practice again
    const pool = practicePool(S), sm = saved.homeModel(), strength = id => strengthOf(id, sm);
    const weakest = [...poolSkills(pool)].sort((a, b) => strength(a) - strength(b))[0] || null;
    const tricky = !!weakest && (open.some(e => skillOf(e.q)) || strength(weakest) < 1.5);
    const pfyUp = () => ({ eyebrow: 'Up next', title: 'Practice for you', meta: `${skillById(weakest).name} first · ${Math.min(SET, pool.length)} questions`, art: firstArt(lessonOf(skillById(weakest).cls)), go: () => startPfy('home'), btn: 'Start' });
    if (tricky) {
      up = pfyUp();
    } else if (open.length) {
      const qs = open.filter(e => e.cls === cls0).map(e => e.q), L = lessonOf(cls0);
      const q0 = L.questions[qs[0].split(':')[1]];
      up = { eyebrow: 'Up next', title: 'What tripped you up', meta: `${titleOf(cls0)} · ${plural(qs.length, 'question', 'questions')}`, art: q0 && L.beats[q0.lookBack] ? L.beats[q0.lookBack].art : firstArt(L), go: () => startReview(qs, cls0, 'mistakes'), btn: 'Start' };
    } else if (leftClass) {
      const L = lessonOf(leftClass.id), qs = qsOf(L).map(q => `${leftClass.id}:${q}`).filter(q => !S.last.answered.includes(q));
      up = { eyebrow: 'Up next', title: 'Answer the rest', meta: `${leftClass.title} · ${plural(qs.length, 'question', 'questions')}`, art: firstArt(L), go: () => startReview(qs, leftClass.id), btn: 'Continue' };
    } else if (nextClass && m.levels[nextClass.area] === 3 && poolFor([nextClass.id]).length) {
      up = { eyebrow: 'Up next', title: "Show me you've got it", meta: `${nextClass.title} · 5 quick questions`, art: firstArt(lessonOf(nextClass.id)), go: () => startCheck(nextClass.id, 'home'), btn: 'Start', check: true };
    } else if (nextClass) {
      up = { eyebrow: done.length ? 'Up next' : 'Your first class', title: nextClass.title, meta: `${nextClass.sub} · 10 min`, art: firstArt(lessonOf(nextClass.id)), go: () => startHistory('', lessonOf(nextClass.id)), btn: 'Start' };
    } else if (pool.length) {
      up = pfyUp();
    }
    orbit.setLine(m.datePassed ? SAY.homePassed
      : tricky && strength(weakest) < 1.5 ? `${skillById(weakest).name} is still tricky. Five minutes on it?`
        : open.length ? `${numWord(open.length)} ${open.length === 1 ? 'question' : 'questions'} got you. Round two?`
        : leftClass ? SAY.homeLeft
        : up && up.check ? `You said you've got ${(areaById(nextClass.area) || { name: 'this' }).name}. Show me?`
          : nextClass && !done.length && S.skipped.length ? skippedLine(S, true)
          : nextClass && !done.length ? SAY.homeFirst
            : nextClass ? 'On to the next class.'
              : SAY.homeNone);
    // Orbit's line is about the card, so the card sits right under him; her test and path follow (Liam,
    // 25 Nov 2026). When her date has passed he's talking about the date, so the test chip stays first.
    const where = [el('div', { class: 'today-top' }, testChip(S)), pathStrip(S)];
    put(homeInner,
      m.saving === false ? el('p', { class: 'notice' }, "This browser isn't keeping your progress.") : null,
      ...(m.datePassed || !up ? where : []),
      // no picture on the card: it would vanish the moment she's in the class (Liam, 27 Nov 2026)
      up ? el('div', { class: 'up-next' },
        el('div', { class: 'up-text' }, el('span', { class: 'eyebrow' }, up.eyebrow), el('strong', {}, up.title), el('span', { class: 'meta' }, up.meta)),
        el('button', { type: 'button', class: 'btn primary wide', onpointerdown: e => { if (swell && screen === 'home') swell.warm(e.currentTarget.closest('.up-next')); }, onclick: e => startUp(up, e.currentTarget.closest('.up-next'), tapOf(e)) }, up.btn)) : null,
      // practice up next never hides the next class
      (up && (up.title === 'Practice for you' || up.check)) && nextClass ? el('button', { type: 'button', class: 'card more-row', onclick: () => startHistory('', lessonOf(nextClass.id), { force: !!up.check }) },
        el('strong', {}, up.check ? `Or take the class: ${nextClass.title}` : `Or the next class: ${nextClass.title}`), el('span', {}, `${nextClass.sub} · 10 min`), el('span', { class: 'chev', html: CHEV })) : null,
      ...(m.datePassed || !up ? [] : where),
      // where she starts: her subjects in order, each with the level she gave it
      S.t.areas && m.focus.length ? el('div', { class: 'my-order' },
        el('div', { class: 'h' }, el('strong', {}, 'Where you started'), el('button', { type: 'button', class: 'link', 'aria-label': 'Change your levels', onclick: () => openPicker('order', null, 'home') }, 'Change levels')),
        el('ol', {}, ...m.focus.slice(0, 4).map(id => { const a = areaById(id), r = classesFor(t.id).filter(c => c.area === id && S.isReady(c)).length, lv = levelLabel(m.levels[id]);
          return a ? el('li', {}, el('span', { class: 'txt' }, a.name), el('span', { class: 'm' }, [lv, r ? `${r} ready` : 'soon'].filter(Boolean).join(' · '))) : null; })),
        m.focus.length > 4 ? el('p', { class: 'm' }, `+ ${m.focus.length - 4} more`) : null) : null,
      !m.date && !m.datePassed ? el('button', { type: 'button', class: 'card more-row', onclick: () => openPicker('change') },
        el('strong', {}, 'Add your test date'), el('span', {}, "So I can plan the way there"), el('span', { class: 'chev', html: CHEV })) : null,
      // last on Today: never above what she came to do
      installCard(m));
    status('home', `test ${t.id} · date ${m.date || 'none'} · target ${m.target || 'none'} · mistakes ${open.length} · done ${done.join(',') || 'none'} · path ${S.plan.status} · saving ${m.saving}`);
  }

  // ---------- Path: the road to the test, plain arithmetic ----------
  // On the SAT: her areas in her order, each with its classes (built or coming soon), then the areas she
  // didn't pick folded under "Later" (never locked: any class opens from there or from Learn).
  let pathLaterOpen = false;
  function renderPath() {
    const S = study(), p = S.plan;
    const mineOrder = S.t.areas && S.m.focus.length;
    orbit.setLine(mineOrder ? 'Your path, starting where you need me most.' : S.m.date ? `Our road to ${dateText(S.m.date, { year: false })}.` : "Tell me the date and I'll plan the way there.");
    const statusWord = { 'on-track': 'On time', behind: 'A busy week', 'no-date': 'No date yet', passed: 'Date passed', done: 'Done so far', waiting: 'Nothing built yet' }[p.status];
    const openN = id => S.open.filter(e => e.cls === id).length;
    const goClass = c => (S.isReady(c) ? () => startHistory('', lessonOf(c.id)) : () => openSoon({ kind: 'topic', item: c }, 'home'));
    const stopLi = (x, c) => {
      const go = x.kind === 'class' && c ? goClass(c)
        : x.kind === 'mock' && S.ready.length ? () => openTest(lessonOf((S.done[S.done.length - 1]) || S.ready[0].id)) : null;
      const meta = x.kind === 'class' && x.state === 'done' ? (openN(x.id) ? `${openN(x.id)} still tricky` : 'Got it')
        : x.kind === 'class' && c ? c.sub
          : x.kind === 'mock' ? (x.state === 'done' ? `Taken ${dateText(x.taken, { year: false })}. Take it again any time`
            : x.taken ? `Last taken ${dateText(x.taken, { year: false })}. Again, with your newest class` : 'Everything so far, the way the test asks it') : '';
      const inner = [el('span', { class: 'w' }, x.when), el('strong', {}, x.title), meta ? el('span', { class: 'm' }, meta) : null];
      return el('li', { class: `stop ${x.state}` }, go ? el('button', { type: 'button', onclick: go }, ...inner) : el('div', {}, ...inner));
    };
    // a class outside the paced plan (under Later): its own state, no week
    const looseLi = c => {
      const isDone = S.done.includes(c.id), ready = S.isReady(c);
      return stopLi({ id: c.id, title: c.title, kind: 'class', state: isDone ? 'done' : ready ? 'later' : 'soon', when: isDone ? 'Done' : ready ? 'Ready' : 'Coming soon' }, c);
    };
    const stepOf = id => p.steps.find(x => x.id === id);
    const head = (a, i, n = true) => { const lv = levelLabel(S.m.levels[a.id]);
      return el('li', { class: 'stop head' }, el('span', { class: 'w ar' }, `${mineOrder && n ? `${i + 1} · ` : ''}${a.name}${lv ? ` · ${lv}` : ''}`)); };
    let items;
    if (S.t.areas) {
      const inPlan = new Set(S.paced.map(c => c.id));
      const gotLater = S.road.later.length && S.road.later.every(g => S.m.levels[g.area.id] === 3);
      items = S.road.mine.flatMap((g, i) => [head(g.area, i),
        ...(g.classes.length ? g.classes.map(c => (inPlan.has(c.id) && stepOf(c.id) ? stopLi(stepOf(c.id), c) : looseLi(c)))
          : [el('li', { class: 'stop soon' }, el('div', {}, el('span', { class: 'w' }, 'Coming soon'), el('strong', {}, 'Classes coming soon')))])]);
      if (S.road.later.length) {
        items.push(pathLaterOpen
          ? el('li', { class: 'stop head' }, el('span', { class: 'w' }, gotLater ? "What you've got, any time" : 'Later, when you want them'))
          : el('li', { class: 'later-li' }, el('button', { type: 'button', class: 'later', 'aria-expanded': 'false', onclick: () => { pathLaterOpen = true; renderPath(); } },
            gotLater ? `What you've got: ${plural(S.road.later.length, 'area', 'areas')}, open any time` : `Later: ${plural(S.road.later.length, 'more area', 'more areas')}, open any time`, el('span', { html: DOWN }))));
        if (pathLaterOpen) for (const g of S.road.later) {
          items.push(head(g.area, 0, false));
          items.push(...(g.classes.length ? g.classes.map(c => (inPlan.has(c.id) && stepOf(c.id) ? stopLi(stepOf(c.id), c) : looseLi(c)))
            : [el('li', { class: 'stop soon' }, el('div', {}, el('span', { class: 'w' }, 'Coming soon'), el('strong', {}, 'Classes coming soon')))]));
        }
      }
      items.push(...p.steps.filter(x => x.kind !== 'class').map(x => stopLi(x, null)));
    } else {
      items = p.steps.map(x => stopLi(x, S.mine.find(k => k.id === x.id)));
    }
    put(tabInner.path,
      el('h2', { class: 'sr-only' }, 'Path'),
      el('div', { class: `status ${p.status}` }, el('strong', {}, statusWord), el('span', {}, p.line)),
      p.status === 'no-date' || p.status === 'passed' ? el('button', { type: 'button', class: 'btn', onclick: () => openPicker('change') }, p.status === 'passed' ? 'Change the date' : 'Add the date') : null,
      S.t.areas ? el('button', { type: 'button', class: 'card more-row', onclick: () => openPicker('order', null, 'path') },
        el('strong', {}, Object.keys(S.m.levels).length ? 'Change your levels' : 'Set your levels'), el('span', {}, 'Where you are with each subject'), el('span', { class: 'chev', html: CHEV })) : null,
      el('ol', { class: 'path', 'aria-label': 'Your path' }, ...items));
  }

  // ---------- Learn: every class for the test, by section ----------
  function renderLearn() {
    const S = study();
    orbit.setLine("Pick any class. I'd start with the orange one.");
    const nextId = (S.nextClass || {}).id;
    const sections = [...new Set(S.mine.map(c => c.section || 'Classes'))];
    put(tabInner.learn,
      el('h2', { class: 'sr-only' }, 'Learn'),
      ...sections.flatMap(sec => [el('h3', {}, sec), ...S.mine.filter(c => (c.section || 'Classes') === sec).map(c => {
        const ready = c.ready && lessonOf(c.id), isDone = S.done.includes(c.id), isNext = c.id === nextId;
        const solid = isDone && !S.open.some(e => e.cls === c.id);
        const word = solid ? 'Got it' : isDone ? 'Done' : isNext ? 'Next' : ready ? 'Ready' : 'Soon';
        return el('button', { type: 'button', class: `cls-row${ready ? '' : ' soon'}`, onclick: () => (ready ? startHistory('', lessonOf(c.id)) : openSoon({ kind: 'topic', item: c }, 'home')) },
          // no picture: only Notes keep their sketches (Liam, 27 Nov 2026)
          el('span', { class: 'txt' }, el('strong', {}, c.title), el('span', {}, c.sub)),
          el('span', { class: `pill ${isDone ? 'done' : isNext ? 'next' : ''}` }, word));
      })]));
  }

  // ---------- Practice: mistakes first, what to work on, then check yourself ----------
  function renderPractice() {
    const S = study(), { open, ready, done } = S;
    // Practice for you on top, then what tripped her up, then her skills (they replace the old bars)
    const pool = practicePool(S), m = saved.homeModel(), strength = id => strengthOf(id, m);
    const skillIds = poolSkills(pool), weakest = [...skillIds].sort((a, b) => strength(a) - strength(b))[0];
    orbit.setLine(weakest && strength(weakest) < 1.5 ? `${skillById(weakest).name} is still tricky. Five minutes on it?`
      : pool.length ? 'A few minutes here keeps it fresh.'
        : open.length ? "The tricky ones first. They're the quickest win." : "Nothing's tripped you up yet. Test yourself?");
    const classes = [...new Set(skillIds.map(id => skillById(id).cls))];
    const cls0 = open.length ? open[0].cls : null;
    const target = done.length ? done[done.length - 1] : ready.length ? ready[0].id : null;
    put(tabInner.practice,
      el('h2', { class: 'sr-only' }, 'Practice'),
      pool.length ? pfyCard(pool, 'practice') : null,
      open.length ? el('div', { class: 'up-next slim' },
        el('div', { class: 'up-text' }, el('span', { class: 'eyebrow' }, 'What tripped you up'), el('strong', {}, plural(open.length, 'question', 'questions'))),
        el('button', { type: 'button', class: 'btn primary', onclick: () => startReview(open.filter(e => e.cls === cls0).map(e => e.q), cls0, 'mistakes') }, 'Start')) : null,
      skillIds.length ? el('h3', {}, 'Your skills') : null,
      ...classes.flatMap(cls => [el('p', { class: 'skill-cls' }, titleOf(cls)), ...skillIds.filter(id => skillById(id).cls === cls).map(id => {
        const v = strength(id);
        // name, bars and a word (22 Nov 2026: light text; the questions that got her are counted above)
        return el('div', { class: `skill${weakest === id && v < 1.5 ? ' hot' : ''}` }, el('strong', {}, skillById(id).name), meter(v), lbl(v));
      })]),
      target ? el('h3', {}, 'Test yourself') : null,
      target ? el('div', { class: 'tiles' },
        el('button', { type: 'button', class: 'tile', onclick: () => quickPractice(target) }, el('span', { class: 'l' }, 'Quick practice'), el('strong', {}, '3 questions')),
        el('button', { type: 'button', class: 'tile', onclick: () => openTest(lessonOf(target)) }, el('span', { class: 'l' }, 'Mock test'), el('strong', {}, `${mockTest(lessonOf(target)).questions.length} questions`))) : null);
  }

  // ---------- Notes: a stack of cards per finished class ----------
  function renderNotesTab() {
    const S = study();
    orbit.setLine(S.done.length ? 'Everything you finished, card by card.' : 'Finish a class and its notes land here.');
    put(tabInner.notes,
      el('h2', { class: 'sr-only' }, 'Notes'),
      S.done.length ? el('div', { class: 'decks' }, ...S.done.map(id => el('button', { type: 'button', class: 'deck', onclick: () => openNotes(id) },
        thumb(firstArt(lessonOf(id)), 'deck-art'), el('strong', {}, titleOf(id)), el('span', {}, plural(notesOf(lessonOf(id)).length, 'card', 'cards'))))) :
        el('p', { class: 'lede' }, 'Each class you finish becomes a stack of cards here: the sketches and the one line that matters, to skim before the test.'));
  }

  // three of a finished class's own questions, picked at random, each back at its sketch
  function quickPractice(cls) {
    const L = lessonOf(cls);
    if (!L) return;
    const qs = L.order.filter(id => L.questions && L.questions[id]);
    for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; }
    startReview(qs.slice(0, 3).map(id => `${cls}:${id}`), cls, 'practice');
  }

  // ---------- notes: a finished class, card by card ----------
  // One card per moment: its sketch (drawn small, finished), its caption as the title, and one line.
  // A lesson may write its own (lesson.notes); else each beat's caption and what Orbit said.
  const ALL_ART = { ...HISTORY_ART_V2, ...SAT_ART, ...TRANSITIONS_ART, ...GOV_ART };
  function notesOf(L) {
    if (!L) return [];
    if (Array.isArray(L.notes)) return L.notes.map(n => ({ ...n, art: (L.beats[n.at] || {}).art }));
    return L.order.filter(id => L.beats[id] && L.beats[id].art).map(id => ({ at: id, art: L.beats[id].art,
      title: L.beats[id].note.replace(/\*/g, ''), line: plainOf(L.beats[id].says) }));
  }
  function sketchCanvas(artKey) {
    const spec = ALL_ART[artKey];
    if (!spec) return null;
    const dpr = Math.min(2, devicePixelRatio || 1), pad = 14, c = el('canvas', { 'aria-hidden': 'true', class: 'note-sketch' });
    c.width = Math.round((spec.w + pad * 2) * dpr); c.height = Math.round((spec.h + pad * 2) * dpr);
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
    const opts = { ink: '#dfe2ee', accent: '#ff8a4c' };
    pencil.drawSketch(g, spec, 1, opts);
    const mv = movesAt(spec, 0);                                   // a moving part, at rest
    if (mv) pencil.drawSketch(g, mv, 1, opts);
    return c;
  }
  function openNotes(id) {
    const L = lessonOf(id), list = notesOf(L);
    if (!list.length) return;
    runId++;
    setScreen('deck');
    calm();
    setBubbles([]);
    orbit.setLine(SAY.notes);
    const count = el('p', { class: 'notes-count', 'aria-live': 'polite' }, `1 of ${list.length}`);
    const track = el('ol', { class: 'notes-track', 'aria-label': `${titleOf(id)}, notes` },
      ...list.map((n, i) => el('li', { class: 'note-card', 'aria-label': `${i + 1} of ${list.length}` },
        sketchCanvas(n.art), el('strong', {}, n.title), el('p', {}, n.line))));
    track.addEventListener('scroll', () => {
      const w = track.clientWidth || 1, i = Math.round(track.scrollLeft / (w * 0.86));
      count.textContent = `${clamp(i + 1, 1, list.length)} of ${list.length}`;
    }, { passive: true });
    put(notesInner,
      el('span', { class: 'eyebrow' }, 'Your notes'),
      el('h2', { class: 'title' }, titleOf(id)),
      track, count,
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn primary', onclick: () => startHistory('', L) }, 'Go through the class again')));
    decorate(notesInner);
  }

  // ---------- tap-a-word help (Liam, 18 Nov 2026): js/words.js finds the words; here they become buttons ----------
  // On in Orbit's line (any screen), the mock test's questions and results, and the notes cards. Never inside
  // another button (a choice stays one tap). One small card shows the meaning; the next tap anywhere closes it.
  const gloss = el('div', { class: 'gloss', role: 'status', 'aria-live': 'polite', hidden: true });
  document.body.append(gloss);
  let glossFor = null;
  const wordList = () => { const m = saved.homeModel(); return m.wordHelp && m.test ? wordsFor(m.test.id) : []; };
  function wordButton(text, entry) {
    const b = el('button', { type: 'button', class: 'word', 'aria-expanded': 'false', onclick: e => { e.stopPropagation(); showGloss(b, entry); } }, text);
    return b;
  }
  function hideGloss() {
    if (glossFor) glossFor.setAttribute('aria-expanded', 'false');
    glossFor = null; gloss.hidden = true;
  }
  function showGloss(btn, entry) {
    if (glossFor === btn) return hideGloss();
    hideGloss();
    glossFor = btn; btn.setAttribute('aria-expanded', 'true');
    put(gloss, el('strong', {}, btn.textContent), el('p', {}, entry.m));
    gloss.hidden = false;
    const r = btn.getBoundingClientRect(), W = innerWidth, gw = Math.min(300, W - 32);
    gloss.style.width = `${gw}px`;
    // in Orbit's line, above the whole line (over the board), so it never hides what he is saying
    const box = lineNode && lineNode.contains(btn) ? lineNode.getBoundingClientRect() : r;
    const h = gloss.offsetHeight, left = clamp(r.left + r.width / 2 - gw / 2, 16, W - 16 - gw);
    const up = box.top - h - 12, down = box.bottom + 12;
    // never on top of an answer (usability round: on the English step it covered "No, it's my second
    // language"): above if that's clear, else below, else wherever has room
    const hits = top => [...document.querySelectorAll('.card, .btn, .bubble')].some(x => {
      if (!x.offsetParent || x.contains(btn)) return false;
      const q = x.getBoundingClientRect();
      return q.bottom > top && q.top < top + h && q.right > left && q.left < left + gw;
    });
    const fitsUp = up > 56, fitsDown = down + h < innerHeight - 8;
    const top = fitsUp && !hits(up) ? up : fitsDown && !hits(down) ? down : fitsUp ? up : down;
    gloss.style.left = `${left}px`;
    gloss.style.top = `${top}px`;
  }
  document.addEventListener('pointerdown', e => { if (!gloss.hidden && !e.target.closest('.word') && !gloss.contains(e.target)) hideGloss(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !gloss.hidden) hideGloss(); });
  // underline the words in a part of the page (text not inside a button, a link, a field or a label)
  function decorate(node) {
    const list = wordList();
    if (!node || !list.length) return;
    const seen = new Set(), texts = [];
    const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement && n.parentElement.closest('button, a, input, label, .word') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    while (walk.nextNode()) texts.push(walk.currentNode);
    for (const t of texts) {
      const parts = findWords(t.nodeValue, list, seen);
      if (!parts.some(x => x.entry)) continue;
      const frag = document.createDocumentFragment();
      // the punctuation right after a word stays on its line with it (", but" never starts a line)
      for (let i = 0; i < parts.length; i++) {
        const x = parts[i];
        if (!x.entry) { frag.append(document.createTextNode(x.text)); continue; }
        const n = parts[i + 1], p = n && !n.entry ? /^[.,;:!?)'"”’]+/.exec(n.text) : null;
        if (!p) { frag.append(wordButton(x.text, x.entry)); continue; }
        frag.append(el('span', { class: 'word-keep' }, wordButton(x.text, x.entry), p[0]));
        parts[i + 1] = { text: n.text.slice(p[0].length) };
      }
      t.replaceWith(frag);
    }
  }
  // Orbit's line: underlined again each time he says something new
  const lineNode = document.getElementById('line');
  let decorating = false;
  const lineWatch = typeof MutationObserver === 'function' ? new MutationObserver(() => {
    if (decorating) return;
    decorating = true;
    try { if (glossFor && !document.contains(glossFor)) hideGloss(); decorate(lineNode); }
    finally { lineWatch.takeRecords(); decorating = false; }
  }) : null;
  if (lineWatch && lineNode) lineWatch.observe(lineNode, { childList: true, characterData: true, subtree: true });

  // ---------- onboarding B (Liam, 18 Nov 2026) and changing things later ----------
  // first:  two doors (her goal) → that door's tests → on the SAT, the areas she came for, in her order →
  //         her first class at once. The date (and the SAT target) are asked after that class.
  // change: from the test chip or Path: the date step for her test, with "Change your test" (→ the doors).
  // after:  the date asked once, at the end of her first class; then back to that class's "What next?".
  // order:  "Change" on Today or Path: the areas step alone, then back where she came from.
  let pickMode = 'first', pickStep = 'door', pickKind = null, pickMore = false, booked = null, targetDue = false, orderFrom = 'home', notSure = false;
  let draftLevels = {};                 // the focus step: where she is with each subject, before she saves it
  function openPicker(mode, stepName = null, from = 'home') {
    runId++;
    pickMode = mode;
    pickStep = stepName || (mode === 'change' || mode === 'after' ? 'date' : mode === 'order' ? 'focus' : 'door');
    pickMore = false; notSure = false; orderFrom = from;
    // what she already told us stays told (usability round: "It knows I booked it, why is it asking me again?")
    const m0 = saved.homeModel();
    booked = m0.booked;
    // changing the date never asks the SAT target again; adding the first date from the chip still does
    targetDue = mode !== 'change' || (!m0.date && m0.target === null);
    pickKind = (testById(saved.test) || {}).kind || pickKind;
    if (pickStep === 'focus') draftLevels = { ...saved.homeModel().levels };
    setScreen('pick');
    calm();
    setBubbles([]);
    renderPick();
  }
  const CHEV = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
  const DOWN = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  const DOOR_ICON = {
    citizenship: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>',
    entrance: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/></svg>',
  };
  function toStep(name) { pickStep = name; renderPick(); pickPanel.scrollTop = 0; }
  function renderPick() {
    leave.hidden = pickMode === 'first' && pickStep === 'door';
    const t = testById(saved.test);
    if (pickStep === 'door') renderDoors();
    else if (pickStep === 'list') renderTests();
    else if (pickStep === 'focus') renderFocus();
    else if (pickStep === 'english') renderEnglish(t);
    else if (pickStep === 'target') renderTarget(t);
    else if (pickStep === 'restart') renderRestart();
    else if (t && t.dates) renderSatDate(t);
    else renderDateField(t);
    relayout();
  }
  // her goal first: two doors, then only that door's tests
  function renderDoors() {
    orbit.setLine("Hi, I'm Orbit. What brings you here?");
    put(pickInner,
      // Orbit asks; the card is a plain heading (one question on screen, not two)
      el('h2', { class: 'title' }, 'Your goal'),
      ...KINDS.map(k => el('button', { type: 'button', class: `card door ${k.id}`, onclick: () => { pickKind = k.id; pickMore = false; toStep('list'); } },
        el('span', { class: 'door-ic', html: DOOR_ICON[k.id] || '' }),
        el('span', { class: 'txt' }, el('strong', {}, k.door), el('span', {}, k.doorSub)),
        el('span', { class: 'chev', html: CHEV }))),
      installFirst());
  }
  // ---------- installable (22 Nov 2026) ----------
  // On a phone, before she starts: Add Orbit to the Home Screen first. On iPhone the Home Screen app keeps
  // its own storage (progress in a Safari tab doesn't move over), and Safari clears a site's data after 7
  // days away; the installed app keeps it. Android gets its own Install button; desktops see nothing.
  const installedNow = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const canInstall = () => !installedNow() && !links && (isIOS() || !!window.__orbitInstall);
  const IOS_STEPS = 'Tap Share at the bottom of Safari, then Add to Home Screen.';
  function promptInstall(after) {
    const e = window.__orbitInstall;
    if (!e) return;
    e.prompt();
    e.userChoice.then(() => { window.__orbitInstall = null; after(); }).catch(() => {});
  }
  let installOpen = false;
  function installFirst() {
    if (!canInstall()) return null;
    if (!isIOS()) return el('button', { type: 'button', class: 'link install-link', onclick: () => promptInstall(renderPick) }, 'Install Orbit on this phone first');
    return el('div', { class: 'install-first' },
      el('button', { type: 'button', class: 'link install-link', 'aria-expanded': String(installOpen), onclick: () => { installOpen = !installOpen; renderPick(); } }, 'On your phone? Add Orbit to your Home Screen first'),
      installOpen ? el('div', { class: 'facts' }, el('p', {}, IOS_STEPS), el('p', {}, 'Then open Orbit from there, and your progress stays with it.')) : null);
  }
  // Today, for someone who started in the browser: once, until she closes it
  function installCard(m) {
    if (!canInstall() || m.installSeen) return null;
    const close = () => { saved.setInstallSeen(); renderHome(); };
    return el('div', { class: 'install-card' },
      el('div', { class: 'txt' }, el('strong', {}, 'Keep Orbit on your Home Screen'),
        el('span', {}, isIOS() ? `${IOS_STEPS} It opens full screen. On iPhone your progress stays in the copy you use, so add it before you start.` : 'It opens full screen and keeps your progress.')),
      el('div', { class: 'row' },
        !isIOS() ? el('button', { type: 'button', class: 'btn primary', onclick: () => promptInstall(close) }, 'Install') : null,
        el('button', { type: 'button', class: 'btn', onclick: close }, 'Not now')));
  }
  // the ready test as one big card; the coming-soon ones folded into one quiet row (progressive disclosure)
  function renderTests() {
    const k = kindById(pickKind) || KINDS[0];
    const list = TESTS.filter(x => x.kind === k.id), ready = list.filter(x => x.ready), soon = list.filter(x => !x.ready);
    orbit.setLine(k.ask);
    put(pickInner,
      el('h2', { class: 'title' }, k.heading),
      el('p', { class: 'lede' }, 'Ready now:'),
      ...ready.map(x => el('button', { type: 'button', class: 'card big-test', onclick: () => onPickTest(x) },
        el('span', { class: 'eyebrow' }, x.country), el('strong', {}, x.name), x.blurb ? el('span', {}, x.blurb) : null)),
      soon.length ? el('button', { type: 'button', class: 'card more-row', 'aria-expanded': String(pickMore), onclick: () => { pickMore = !pickMore; renderPick(); } },
        el('strong', {}, k.more), el('span', {}, `${soon.length} coming soon`), el('span', { class: 'chev', html: pickMore ? DOWN : CHEV })) : null,
      ...(pickMore ? soon.map(x => el('button', { type: 'button', class: 'card pick-row', onclick: () => onPickTest(x) },
        el('strong', {}, x.english ? `${x.name} (${x.english})` : x.name), el('span', {}, `${x.country} · Coming soon`), el('span', { class: 'chev', html: CHEV }))) : []));
  }
  function onPickTest(t) {
    if (!t.ready) return openSoon({ kind: 'test', item: t }, 'pick');   // nothing is saved for a test that isn't ready
    const same = saved.test === t.id;
    if (!same) { saved.setTestDate(null); saved.setFocus(null); saved.setLevels(null); }   // a new test: its own date, levels and order
    saved.setTest(t.id);
    // the first run: English first (it shapes how he explains), then where she is with each subject
    if (t.words && pickMode === 'first') return toStep('english');
    toLevels(t);
  }
  function toLevels(t) {
    if (t && t.areas) { draftLevels = { ...saved.homeModel().levels }; notSure = false; return toStep('focus'); }
    afterProfile();
  }
  // after the test (and, on the SAT, her order): the first run goes straight into her first class; a
  // change of test asks the date next; a new order goes back where she came from
  function afterProfile() {
    if (pickMode === 'first') return startFirst();
    if (pickMode === 'order') return orderFrom === 'path' ? openTab('path') : goHome();
    booked = null; targetDue = true;                // a new test: its own questions
    toStep('date');
  }
  // her first class: the first one built in her order. If her first picks have nothing built yet, he says so.
  function startFirst() {
    const S = study();
    if (!S.nextClass) return goHome();
    startHistory(S.skipped.length ? skippedLine(S, false) : '', lessonOf(S.nextClass.id));
  }
  function skippedLine(S, home) {
    const names = S.skipped.map(a => a.name), a = areaById(S.nextClass.area);
    // he's still drawing them (his own words for "not built", everywhere)
    const what = names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names[0]} and the others`;
    const start = a ? a.name : S.nextClass.title;
    // the only class ready is in a subject she said she's got: honest, and a little cheeky (Knowie)
    if (S.noneMine && a && S.m.levels[a.id] === 3) return `I'm still drawing ${what}. ${start} is the one I've drawn.`;
    if (S.noneMine) return `I'm still drawing ${what}. ${start} is ready, so let's start there.`;
    return `I'm still drawing ${what}, so we start with ${start}.`;
  }
  // Life in the UK: one question that changes something. Second language: harder words are underlined, and
  // a tap shows a plain meaning (js/words.js). A real one to try, right here.
  function renderEnglish(t) {
    orbit.setLine('I can explain the harder words as we go.');
    const pick = on => { saved.setWordHelp(on); toLevels(t); };
    const sample = UK_WORDS.find(e => e.w === 'invade');
    put(pickInner,
      el('span', { class: 'eyebrow' }, t ? t.name : 'Your test'),
      el('h2', { class: 'title' }, 'Is English your first language?'),
      el('button', { type: 'button', class: 'card more-row', onclick: () => pick(false) }, el('strong', {}, 'Yes'), el('span', { class: 'chev', html: CHEV })),
      el('button', { type: 'button', class: 'card more-row', onclick: () => pick(true) }, el('strong', {}, "No, it's my second language"), el('span', { class: 'chev', html: CHEV })),
      // the help itself, to try: under the answers, so the question is followed by its answers (Liam, 25 Nov 2026)
      el('div', { class: 'facts' }, el('p', {}, 'Like this: Rome ', wordButton('invaded', sample), ' Britain in AD 43. Tap the word.')),
    );
  }
  // the same choice later, on the date step reached from her test (Life in the UK only)
  function wordSwitch(t) {
    if (!t || !(t.words || t.id === 'us-sat')) return null;
    const c = el('input', { type: 'checkbox', id: 'wordHelp', role: 'switch' });
    c.checked = saved.homeModel().wordHelp;
    c.addEventListener('change', () => saved.setWordHelp(c.checked));
    return el('label', { class: 'time-toggle word-switch', for: 'wordHelp' }, c, el('span', { 'aria-hidden': 'true' }), 'Explain harder words when I tap them');
  }
  // the SAT: the areas she came for, tapped in her order (the first tap is 1). Tap again to take one out.
  // Where she is with each subject (Liam, 19 Nov 2026): she shows Orbit what she needs and her level in
  // each, and her starting point follows (catalog.js orderFromLevels): the newest to her first, "Got it"
  // at the end, never locked. Nothing rated: the test's own order. The SAT's eight areas, or the Guide's
  // four chapters for Life in the UK.
  function renderFocus() {
    const t = testById(saved.test), areas = areasFor(t.id);
    const rated = areas.filter(a => Number.isInteger(draftLevels[a.id]));
    const readyN = id => classesFor(t.id).filter(c => c.area === id && c.ready && lessonOf(c.id)).length;
    // he names where the first class comes from: a subject with a class ready, never a "Soon" one, and a
    // whole sentence (usability round: "Society today first, then." read as unfinished and named a Soon subject)
    const order = orderFromLevels(t.id, draftLevels), firstId = order.find(id => readyN(id)), first = firstId ? areaById(firstId) : null;
    orbit.setLine(!rated.length ? "Let's find where to start."
      : !order.length ? "You've got all of them? Then you show me."
        : first ? `We start with ${first.name}.` : "Noted. We start with what's ready.");
    const set = (id, v) => {
      if (draftLevels[id] === v) delete draftLevels[id]; else draftLevels[id] = v;    // the same again takes it back
      renderPick();
      const b = pickInner.querySelector(`[data-area="${id}"] [data-level="${v}"]`);
      if (b) b.focus({ preventScroll: true });
      // the next subject to rate comes up clear of the footer (usability round: it sat under "2 of 4 set.")
      const nextRow = [...pickInner.querySelectorAll('.level-row:not(.rated)')].find(r => r.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING);
      if (nextRow) nextRow.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    const done = () => {
      saved.setLevels(draftLevels); saved.setFocus(orderFromLevels(t.id, draftLevels));
      // new to algebra, or it's still tricky: the maths words are tappable from the start (the switch turns them off)
      if (t.id === 'us-sat' && (draftLevels.algebra === 0 || draftLevels.algebra === 1)) saved.setWordHelp(true);
      afterProfile();
    };
    const row = a => {
      const r = readyN(a.id), on = draftLevels[a.id];
      return el('div', { class: `card area-row level-row${Number.isInteger(on) ? ' rated' : ''}`, 'data-area': a.id },
        el('span', { class: 'txt' }, el('strong', {}, a.name), el('span', {}, a.sub)),
        el('span', { class: `pill${r ? ' ok' : ''}` }, r ? `${r} ready` : 'Soon'),
        el('div', { class: 'levels', role: 'radiogroup', 'aria-label': `${a.name}: where you are` },
          ...LEVELS.map(l => el('button', { type: 'button', role: 'radio', 'aria-checked': String(on === l.v), 'data-level': String(l.v),
            class: `lv${on === l.v ? ' on' : ''}`, onclick: () => set(a.id, l.v) }, l.label))));
    };
    put(pickInner,
      el('span', { class: 'eyebrow' }, t ? t.name : 'Your test'),
      el('h2', { class: 'title' }, 'Where are you with each?'),
      ...[...new Set(areas.map(a => a.section))].flatMap(sec => [el('h3', {}, sec), ...areas.filter(a => a.section === sec).map(row)]),
      notSure && t.practice ? el('div', { class: 'facts' },
        el('p', {}, el('strong', {}, 'Take a free full practice test in Bluebook,'), " College Board's own app. It's the real format, and it shows how you did in each area."),
        el('p', {}, 'Then come back and set your levels from it.'),
        el('a', { href: t.practice, target: '_blank', rel: 'noopener' }, 'Get Bluebook')) : null,
      el('div', { class: 'focus-dock' },
        el('p', { class: 'hint', 'aria-live': 'polite' }, rated.length ? `${rated.length} of ${areas.length} set.` : ''),
        // Skip is the quiet way out, not the big orange one (usability round: the quickest people skipped it all)
        el('button', { type: 'button', class: `btn${pickMode === 'order' || rated.length ? ' primary' : ''} wide`, onclick: done }, pickMode === 'order' ? 'Save' : rated.length ? 'Continue' : 'Skip for now'),
        rated.length ? el('button', { type: 'button', class: 'link', onclick: () => { draftLevels = {}; renderPick(); } }, 'Clear and start again')
          : t.practice ? el('button', { type: 'button', class: 'link', 'aria-expanded': String(notSure), onclick: () => { notSure = !notSure; renderPick(); } }, 'Not sure where you are?') : null));
  }
  // after the date: the SAT asks for a target score next; then back where the date was asked from
  function afterDate(t, line) {
    if (t && t.scored && targetDue) { pickStep = 'target'; renderPick(); pickPanel.scrollTop = 0; return; }
    finishPick(line);
  }
  function finishPick(line) {
    if (pickMode === 'after') return backToClassEnd(line);
    goHome();
    if (line) orbit.setLine(line, 4500);
  }
  const dateLine = v => `${dateText(v, { year: false })}. That's our date.`;
  const daysWord = n => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);
  // registered or booked yet? Two chips; the answer decides what the date step shows
  const bookedToggle = (yes, no) => el('div', { class: 'chips pair-chips', role: 'group', 'aria-label': yes },
    el('button', { type: 'button', class: `bubble${booked === true ? ' on' : ''}`, 'aria-pressed': String(booked === true), onclick: () => { booked = true; saved.setBooked(true); renderPick(); } }, yes),
    el('button', { type: 'button', class: `bubble${booked === false ? ' on' : ''}`, 'aria-pressed': String(booked === false), onclick: () => { booked = false; saved.setBooked(false); renderPick(); } }, no));
  const changeTest = () => (pickMode === 'change' ? el('button', { type: 'button', class: 'link', onclick: () => { pickKind = (testById(saved.test) || {}).kind || null; toStep('door'); } }, 'Change your test') : null);
  // Start over (for testers, 22 Nov 2026): behind the test chip, under Change your test, and asked once
  // more before anything goes. A flow-map link (?screen=) never shows it.
  const startOverLink = () => (pickMode === 'change' && !links ? el('button', { type: 'button', class: 'link quiet-link', onclick: () => toStep('restart') }, 'Start over') : null);
  function renderRestart() {
    orbit.setLine("A clean start? I'll forget it all.");
    const go = () => { saved.startOver(); location.replace(location.pathname); };
    put(pickInner,
      el('h2', { class: 'title' }, 'Start over?'),
      el('p', { class: 'lede' }, 'Everything saved on this phone goes.'),
      el('button', { type: 'button', class: 'btn primary wide', onclick: go }, 'Start over'),
      el('button', { type: 'button', class: 'btn wide', onclick: () => toStep('date') }, 'Keep my progress'));
  }
  // a test with set dates (the SAT): registered yet? Not yet: each date with its College Board deadline
  function renderSatDate(t) {
    const m = saved.homeModel(), today = todayISO();
    orbit.setLine(m.date && pickMode !== 'after' ? SAY.changeDate : "Let's plan the way there.");
    const open = t.dates.filter(d => d > today);
    let other = false;
    const date = el('input', { id: 'testDate', type: 'date', name: 'testDate', min: today, value: m.date && !open.includes(m.date) && m.date >= today ? m.date : null });
    const err = el('p', { class: 'field-error', role: 'alert', hidden: true });
    const otherBox = el('form', { class: 'panel-inner', novalidate: true, hidden: true, onsubmit: e => {
      e.preventDefault();
      const v = date.value;
      if (!v || v < todayISO() || saved.setTestDate(v) === false) { err.textContent = v ? 'That date has passed. Pick a later one.' : 'Pick a date first.'; err.hidden = false; return; }
      afterDate(t, dateLine(v));
    } }, el('label', { class: 'date-field', for: 'testDate' }, 'Your date', date), err, el('button', { type: 'submit', class: 'btn primary' }, 'Save date'));
    const deadline = d => {
      const x = t.deadlines && t.deadlines[d];
      if (booked !== false || !x) return null;
      const r = daysUntil(x.reg), l = daysUntil(x.late);
      if (r >= 0) return el('span', { class: r <= 7 ? 'soon' : '' }, `Register by ${dateText(x.reg, { year: false })} (${daysWord(r)})`);
      if (l >= 0) return el('span', { class: 'soon' }, `Late registration only, until ${dateText(x.late, { year: false })} (extra fee)`);
      return el('span', {}, 'Registration closed');
    };
    put(pickInner,
      el('span', { class: 'eyebrow' }, t.name),
      el('h2', { class: 'title' }, 'When is your test?'),
      booked === null ? el('p', { class: 'lede' }, 'Have you registered yet?') : null,
      bookedToggle("I've registered", 'Not yet'),
      ...(booked === null ? [] : [
        ...open.map(d => el('button', { type: 'button', class: `card date-row${m.date === d ? ' on' : ''}`, 'aria-pressed': String(m.date === d), onclick: () => { saved.setTestDate(d); afterDate(t, dateLine(d)); } },
          el('strong', {}, dateText(d, { year: !d.startsWith(today.slice(0, 4)) })), deadline(d), el('span', { class: 'chev', html: CHEV }))),
        el('button', { type: 'button', class: 'card date-row', 'aria-expanded': 'false', onclick: e => { other = !other; otherBox.hidden = !other; e.currentTarget.setAttribute('aria-expanded', String(other)); if (other) date.focus(); } },
          el('strong', {}, 'Another date'), el('span', {}, 'A school-day SAT, or a date not listed'), el('span', { class: 'chev', html: CHEV })),
        otherBox,
        booked === false && t.register ? el('div', { class: 'facts' }, el('p', {}, 'You register with College Board, not here. ', el('a', { href: t.register, target: '_blank', rel: 'noopener' }, 'Register on College Board'))) : null]),
      el('button', { type: 'button', class: 'btn', onclick: () => { const had = m.date; saved.setTestDate(null); afterDate(t, had ? "No date for now. We'll go at your pace." : null); } },
        m.date ? 'Remove the date' : 'Not sure yet'),
      // her settings under their own label, so they don't read as part of the date answer (Liam, 25 Nov 2026)
      pickMode === 'change' ? el('h3', { class: 'settings-head' }, 'Settings') : null,
      pickMode === 'change' ? wordSwitch(t) : null,
      pickMode === 'change' && t.scored ? el('button', { type: 'button', class: 'link', onclick: () => { targetDue = true; toStep('target'); } }, m.target ? `Your target: ${m.target}` : 'Set a target score') : null,
      changeTest(),
      startOverLink());
  }
  // the SAT score she's aiming for: a few round numbers, or not sure yet. Orbit never predicts a score.
  function renderTarget(t) {
    const m = saved.homeModel();
    orbit.setLine(SAY.askTarget);
    const pick = n => {
      saved.setTarget(n);
      finishPick(n ? `Aiming for ${n}, then. I won't guess your score. I'll show you what to work on.` : "Fine. Let's see what you know first.");
    };
    put(pickInner,
      el('span', { class: 'eyebrow' }, t ? t.name : 'SAT'),
      el('h2', { class: 'title' }, 'What score are you aiming for?'),
      el('p', { class: 'lede' }, "Out of 1600. I'll never guess your score."),
      el('div', { class: 'chips score-chips', role: 'group', 'aria-label': 'Target score' },
        ...[1000, 1100, 1200, 1300, 1400, 1500, 1600].map(n => el('button', { type: 'button', class: `bubble${m.target === n ? ' on' : ''}`, 'aria-pressed': String(m.target === n), onclick: () => pick(n) }, String(n)))),
      el('button', { type: 'button', class: 'btn', onclick: () => pick(null) }, m.target ? 'Remove the target' : 'Not sure yet'));
  }
  // any other date: booked yet? Not yet: how booking works (GOV.UK for Life in the UK), then the date field
  function renderDateField(t) {
    const m = saved.homeModel();
    const today = todayISO(), b = t && t.book;
    const earliest = booked === false && b ? addDays(today, b.ahead) : today;
    orbit.setLine(m.date && pickMode !== 'after' ? SAY.changeDate : "Let's plan the way there.");
    const date = el('input', { id: 'testDate', type: 'date', name: 'testDate', min: earliest, value: m.date && m.date >= today ? m.date : null });
    const err = el('p', { class: 'field-error', role: 'alert', hidden: true });
    const save = el('button', { type: 'submit', class: 'btn' }, 'Save date');
    const sync = () => { save.classList.toggle('primary', !!date.value); err.hidden = true; };
    date.addEventListener('input', sync);
    const form = el('form', { class: 'panel-inner', novalidate: true, onsubmit: e => {
      e.preventDefault();
      const v = date.value;
      if (!v) { err.textContent = 'Pick a date first, or choose Not sure yet.'; err.hidden = false; return; }
      if (v < todayISO()) { err.textContent = 'That date has passed. Pick a later one, or skip it.'; err.hidden = false; return; }
      if (v < earliest) { err.textContent = `Booking needs at least ${b.ahead} days. Pick ${dateText(earliest, { year: false })} or later.`; err.hidden = false; return; }
      if (saved.setTestDate(v) === false) { err.textContent = 'That date has passed. Pick a later one, or skip it.'; err.hidden = false; return; }
      afterDate(t, dateLine(v));
    } },
      el('label', { class: 'date-field', for: 'testDate' }, booked ? 'Your test date' : "The date you're aiming for", date),
      err,
      el('div', { class: 'pair' }, save,
        el('button', { type: 'button', class: 'btn', onclick: () => {
          const had = m.date;
          saved.setTestDate(null);
          afterDate(t, had ? "No date for now. We'll go at your pace." : null);
        } }, m.date ? 'Remove the date' : 'Not sure yet')));
    sync();
    put(pickInner,
      el('span', { class: 'eyebrow' }, t ? t.name : 'Your test'),
      el('h2', { class: 'title' }, 'When is your test?'),
      b && booked === null ? el('p', { class: 'lede' }, 'Have you booked it yet?') : null,
      b ? bookedToggle("I've booked it", 'Not yet') : null,
      booked === false && b ? el('div', { class: 'facts' },
        el('p', {}, el('strong', {}, 'Book it on GOV.UK,'), ` at least ${b.ahead} days ahead. It costs ${b.fee}.`),
        el('p', {}, 'Bring the ID you booked with. The name on the booking must match it exactly.'),
        el('a', { href: b.url, target: '_blank', rel: 'noopener' }, 'Book on GOV.UK')) : null,
      !b || booked !== null ? form : null,
      // her settings under their own label, so they don't read as part of the date answer (Liam, 25 Nov 2026)
      pickMode === 'change' ? el('h3', { class: 'settings-head' }, 'Settings') : null,
      pickMode === 'change' ? wordSwitch(t) : null,
      changeTest(),
      startOverLink());
  }

  // ---------- coming soon: a test (spec §4.2) or a topic (§4.8) ----------
  let soonFrom = 'home';
  function openSoon({ kind, item }, from) {
    runId++;
    soonFrom = from;
    setScreen('soon');
    calm();
    setBubbles([]);
    if (kind === 'test') {
      orbit.setLine(SAY.notReady);
      put(soonInner, 
        el('span', { class: 'eyebrow' }, `${item.country} · Coming soon`),
        el('h2', { class: 'title' }, item.name),
        item.english ? el('p', { class: 'lede' }, item.english) : null,
        el('p', { class: 'lede' }, `${item.name} is on the list. Nothing here prepares you for it yet.`),
        el('div', { class: 'row' }, from === 'home'
          ? el('button', { type: 'button', class: 'btn primary', onclick: goHome }, 'Home')
          : el('button', { type: 'button', class: 'btn primary', onclick: () => { openPicker(pickMode, 'list'); pickMore = true; renderPick(); } }, 'Pick another test')));
    } else {
      orbit.setLine(SAY.topicSoon);
      put(soonInner, 
        el('span', { class: 'eyebrow' }, 'Class coming soon'),
        el('h2', { class: 'title' }, item.title),
        // what's ready, counted from the catalogue (it said "Only one" while three were ready), and the next on her path
        ...(() => {
          const ready = classesFor(item.test).filter(c => c.ready && lessonOf(c.id));
          const S = study(), go = (S.nextClass && ready.includes(S.nextClass) ? S.nextClass : null) || ready.find(c => !S.done.includes(c.id)) || ready[0];
          return [
            el('p', { class: 'lede' }, ready.length === 1 ? `Ready now: ${ready[0].title}.` : `${numWord(ready.length)} classes are ready now. Next on your path: ${go.title}.`),
            el('div', { class: 'row' },
              go ? el('button', { type: 'button', class: 'btn primary', onclick: () => startHistory('', lessonOf(go.id) || UK_HISTORY) }, ready.length === 1 ? 'Start that class' : 'Start the next class') : null,
              el('button', { type: 'button', class: 'btn', onclick: goHome }, 'Home'))];
        })());
    }
  }

  // ---------- the history class (task 4) and the review on home ----------
  // The board opens on a committed guess she types (D37). Orbit writes her words under the question,
  // teaches five beats, then asks q1–q5 with one refute-then-retry each. Her first answer to each
  // question is saved through state.js: a wrong one is due on home the next day.
  // the class being taught: the history class (Life in the UK) or the SAT class; set when one starts
  let H = UK_HISTORY;
  // a class question, or (in review) a mock test question she missed (lessons/review.js allQuestions)
  const qidOf = id => (H.questions[id] || (mode === 'review' && allQuestions(H)[id]) ? `${H.id}:${id}` : null);
  const DONT_KNOW = /^(i\s*)?(don'?t|do not|dont|dunno|no idea|not sure|idk|no clue|unsure|pass|\?+|no)(\s*know)?[.!?\s]*$/i;
  // her words on the board: short, and without the board's own markup characters
  const shortGuess = text => {
    const t = String(text).replace(/[*_^{}\\]/g, '').replace(/\s+/g, ' ').trim();
    return t.length > 48 ? `${t.slice(0, 46).trimEnd()}…` : t;
  };
  let runCount = 0;                 // one more each run: his class moments take turns (klass.js MOMENTS)
  function beginRun(m, L) {
    const run = ++runId;
    auto = null; nextReady = false; step = null; pendingStep = null;
    mode = m; running = L; missed = 0; missedIds = []; classMissed = 0; taught = false; runner = null; fixTried = false; reviewKind = null;
    if (m === 'history') guess = null;
    settings.cycle = false;
    useBoard(L.board === 'sheet' ? 'sheet' : 'line');      // the SAT class draws on a flat graph board
    board.clear();
    setScreen('class');
    setBubbles([]);
    input.value = '';
    input.blur();
    klass = createKlass(L, { turn: runCount++ });
    return run;
  }
  // ---------- milestones (Liam, 18 Nov 2026): rarely, when it means something; since 29 Nov a cutout (Class done!, Back on track!) ----------
  const celebrated = new Set();                     // once per class and kind, this visit
  let pathBefore = null;
  function maybeMilestone() {
    const m = saved.homeModel();
    const openLeft = (m.mistakes || []).filter(e => e.cls === H.id).length;
    let pathNow = null;
    try { pathNow = study().plan.status; } catch (e) { pathNow = null; }
    const kind = milestoneOf({ finished: true, openLeft, pathBefore, pathAfter: pathNow });
    pathBefore = pathNow;
    if (!kind || celebrated.has(`${H.id}:${kind}`)) return;
    celebrated.add(`${H.id}:${kind}`);
    // his line in parts: the milestone bold, what it means below (the mood first: a mood shows its own line)
    orbit.setMood('proud');
    orbit.setLine(kind === 'solid' ? `#${H.title}: got it.\n${vary('gotIt', ["I'll still come to the test.", "Fine, you don't need me for this one."])}` : `#Right on time${m.date ? ` for ${dateText(m.date, { year: false })}` : ''}.\nThis pace gets us there.`);
    status('milestone', kind);
    // the end panel first, then the cutout (or his nod, if a stronger one just played on her last answer)
    const run = runId;
    after(reduceMotion ? 0 : 520, () => { if (run === runId && screen === 'end' && !moments.classEnd(kind, { playing: !!cutStage.playing }) && !cutStage.playing) nod(null); });
  }
  // The basics before a class (lesson.basics, 22 Nov 2026): for a subject she called "New to me" they play;
  // for "Still tricky" or no level he offers them in one line; for "Getting there" or "Got it", nothing.
  // Only the first time through a class she hasn't finished, so a replay never repeats them.
  const withBasics = L => ({ ...L, order: [...L.basics.order, ...L.order], beats: { ...L.basics.beats, ...L.beats }, questions: { ...L.questions, ...L.basics.questions } });
  function startHistory(before = '', course = UK_HISTORY, { force = false } = {}) {
    const m = saved.homeModel(), c = CLASSES.find(x => x.id === course.id);
    const lv = c && c.area ? m.levels[c.area] : undefined;
    // a subject she's got: show me first (the quick check), unless she chose the class
    if (!force && lv === 3 && !(m.done || []).includes(course.id) && poolFor([course.id]).length) return offerCheck(before, course, c);
    if (course.basics && !(m.done || []).includes(course.id)) {
      if (lv === 0) return runClass(before, withBasics(course));
      if (lv === 1 || lv === undefined) return offerBasics(before, course);
    }
    runClass(before, course);
  }
  function offerCheck(before, course, c) {
    H = course;
    const run = beginRun('history', H), a = areaById(c.area), n = Math.min(5, poolFor([course.id]).length);
    fonts.then(() => {
      if (run !== runId) return;
      orbit.setLine(`${before ? `${before} ` : ''}You said you've got ${a ? a.name : 'this'}. Show me? ${numWord(n)} quick questions.`);
      setBubbles([
        { label: 'Show me', primary: true, onTap: () => startCheck(course.id, 'home') },
        { label: 'Take the class', onTap: () => startHistory('', course, { force: true }) },
      ], { centre: true, label: 'Quick check' });
    });
  }
  function offerBasics(before, course) {
    H = course;
    const run = beginRun('history', H);
    fonts.then(() => {
      if (run !== runId) return;
      orbit.setLine(`${before ? `${before} ` : ''}Want the basics first? One minute.`);
      setBubbles([
        { label: 'Basics first', primary: true, onTap: () => runClass('', withBasics(course)) },
        { label: 'Straight in', onTap: () => runClass('', course) },
      ], { centre: true, label: 'The basics' });
    });
  }
  function runClass(before, course) {
    H = course;
    reshuffle('class:');
    try { pathBefore = study().plan.status; } catch (e) { pathBefore = null; }
    const run = beginRun('history', H);
    if (!H.lab) st.setLastClass({ id: H.id, finished: false });     // a lab class never touches her progress
    fonts.then(() => {
      if (run !== runId) return;
      const s = klass.start();
      // the question written at the top of the board, ringed (with the basics first, it comes after them)
      if (s.id === 'guess') render({ ...s, draw: guessNote(), view: 'guess' }, before);
      else render(s, before);
    });
  }
  const guessNote = () => ({ id: 'guess', art: null, note: H.guess.board, ring: true, pace: 'normal' });
  function startReview(ids = null, cls = null, kind = null) {
    H = lessonOf(cls) || UK_HISTORY;                 // the class the questions came from
    const m = saved.homeModel();
    const r = reviewLesson(H, Array.isArray(ids) ? ids : (m.due || []).map(e => e.q));
    if (r) r.board = H.board;
    if (!r) { orbit.setLine(SAY.reviewNone, 3000); return renderHome(); }
    const run = beginRun('review', r);
    reviewKind = kind;
    fonts.then(() => {
      if (run !== runId) return;
      const from = kind === 'practice' ? 'from the class, for practice' : Array.isArray(ids) ? 'left from the class' : 'from last time';
      // the loader moment from the persona: he looks at what tripped her up, then the sketch
      const first = kind === 'again' ? (r.count === 1 ? "Another go, while it's fresh." : "Another go at those, while they're fresh.")
        : kind === 'mistakes' ? `Let me see what tripped you up. ${r.count === 1 ? 'Just the one.' : `${numWord(r.count)} of them.`}`
        : `${r.count === 1 ? 'One question' : `${plural(r.count, 'question', 'questions')}`} ${from}.`;
      render(klass.start(), first);
    });
  }
  const onGuessStep = () => mode === 'history' && step && step.id === 'guess' && step.wait === 'answer';
  // She commits her guess (typed, or "Not sure"). Nothing is marked.
  function commitGuess(text, picked = null) {
    if (!onGuessStep()) return;
    const raw = String(text || '').trim();
    const unsure = !picked && (!raw || DONT_KNOW.test(raw));
    const id = picked || (unsure ? 'unsure' : matchChoice(raw, H.guess.choices.filter(c => c.match)) || 'own');
    guess = { text: unsure ? '' : shortGuess(raw), id };
    status('guess', `${id}${guess.text ? ` · ${guess.text}` : ''}`);
    input.value = ''; input.blur();
    input.placeholder = 'Message Orbit';
    const s = klass.answer(id);
    const says = [unsure ? H.guess.afterUnsure : H.guess.after, ...s.says.slice(1)];
    // her words go on the board first, under the question; the first beat starts when they're written
    // typed words in quotes; a picked bubble as it reads ("You: exactly one")
    const mine = picked ? guess.text.charAt(0).toLowerCase() + guess.text.slice(1) : `"${guess.text}"`;
    board.add({ id: 'myguess', art: null, note: unsure ? H.guess.boardUnsure : H.guess.boardLine.replace('{guess}', mine), ring: false, pace: 'normal' });
    board.focus('myguess');
    step = { ...step, wait: 'none' };
    syncBar();
    setBubbles([]);
    orbit.setMood('calm');
    orbit.setLine(says[0]);
    pendingStep = { ...s, says: s.says.slice(1) };     // his "Hold on to that" was its own moment
    const run = runId;
    after(reduceMotion ? 300 : 2600, () => { if (run === runId && pendingStep) flushGuess(); });
  }
  function flushGuess() {
    const s = pendingStep;
    pendingStep = null;
    if (s) render(s);
  }
  // At h02 Orbit compares the answer with her guess. He can't judge free text, so he never grades it.
  const callbackLine = () => {
    if (!guess) return '';
    const line = H.guess.callback[guess.id] || H.guess.callback.own;
    // her words cut to a few in the callback, so the line stays short at 390 (task 4 fix 11); the board keeps them whole
    const g = guess.text.length > 22 ? `${guess.text.slice(0, 20).replace(/\s+\S*$/, '').trimEnd() || guess.text.slice(0, 20)}…` : guess.text;
    return line.replace('{guess}', g);
  };
  // Her first answer to a question is the one that counts (the retry is for learning, not the score).
  // Returns the cutout it earned, if any (it plays at once).
  function recordFirst(s, choiceId) {
    if (mode !== 'history' && mode !== 'review') return null;
    if (H.questions && H.questions[s.id] && H.questions[s.id].warmup) return null;     // the basics' try: never a mistake
    const qid = qidOf(s.id);
    if (!qid || s.question.choices.some(c => c.struck)) return null;
    const pick = s.question.choices.find(c => c.id === choiceId);
    if (!pick) return null;
    if (!pick.right) { missed++; if (!missedIds.includes(s.id)) missedIds.push(s.id); }
    const wasDue = wasOpen(qid);
    st.recordAnswer(qid, !!pick.right);
    moveSkill(qid, pick.right ? RIGHT : WRONG);
    return moments.answer({ right: !!pick.right, first: true, wasDue, run: `${mode}-${runId}` });
  }
  // The last step of the class or the review: Orbit's line, and the way home. The board stays.
  function showRunEnd(line = null) {
    const was = mode;
    runner = null;
    if (was === 'history' && !line) { if (!H.lab) st.setLastClass({ id: H.id, finished: true }); classMissed = missedIds.length; }
    step = { ...step, wait: 'none' };
    nextReady = false;
    orbit.setMood('proud');
    // back to calm after the last answer too, his line kept (brief, Motion 4; task 7 r5)
    const ended = step;
    clearTimeout(faceTimer);
    faceTimer = setTimeout(() => { if (step === ended && orbit.mood !== 'calm') orbit.setFace('calm'); }, reduceMotion ? 600 : 700);
    if (was === 'history') {
      orbit.setLine(line || (missedIds.length ? H.end.line : H.end.allRight));
      board.drift('down');
      // onboarding B: no date yet and never asked: ask once, now that she has seen what the reviews are
      const m0 = saved.homeModel();
      if (!line && !H.lab && !m0.date && !m0.dateAsked) { st.setDateAsked(); buildDateAsk(); } else buildRunEnd();
      setBubbles([]);
      setScreen('end');
      if (!H.lab) maybeMilestone();
      return;
    }
    // ask once: after round two itself, no second ask (Knowie: he never keeps pushing)
    const askAgain = missedIds.length && reviewKind !== 'again';
    orbit.setLine(!missed ? H.end.reviewDone : askAgain ? H.end.reviewMissed : missedIds.length === 1 ? SAY.stillTricky : SAY.stillTrickyMany);
    board.drift('down');
    // the ones she missed in this run, there and then (Liam, 19 Nov 2026: correct mistakes right after,
    // never "come back later"); then home, or the whole class
    const again = askAgain ? missedIds.map(id => `${H.id}:${id}`) : [], cls = H.id;
    setBubbles([
      again.length ? { label: 'Round two', primary: true, onTap: () => startReview(again, cls, 'again') } : null,
      { label: 'Home', primary: !again.length, onTap: goHome },
      { label: was === 'history' ? 'Again from the start' : 'The whole class', onTap: () => startHistory('', lessonOf(cls) || UK_HISTORY) },
    ].filter(Boolean), { centre: true, label: 'Move on' });
  }
  // ---------- the history class's end (Liam, 18 Nov 2026): start over, put the mistakes right, the
  // mock test, and, only after a strong class, teaching Orbit. No score on it. ----------
  const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];
  // asked once, at the end of her first class (onboarding B); "Later" goes on to "What next?"
  function buildDateAsk() {
    orbit.setLine("That's your first class. One quick thing before what's next.");
    put(endInner,
      el('h2', {}, "When's your test?"),
      el('p', { class: 'lede' }, "So I can plan around the time you've got."),
      el('button', { type: 'button', class: 'btn primary wide', onclick: () => openPicker('after') }, 'Add my test date'),
      el('button', { type: 'button', class: 'btn wide', onclick: () => backToClassEnd(null) }, 'Later'));
  }
  // back to the class's "What next?" after the date (and the target), or after Later
  function backToClassEnd(line) {
    runId++;
    buildRunEnd();
    setBubbles([]);
    setScreen('end');
    orbit.setMood('proud');
    orbit.setLine(line || (missedIds.length ? H.end.line : H.end.allRight));
  }
  function buildRunEnd() {
    const n = missedIds.length, strong = classMissed <= 1 && !taught;
    const T = H.teach, t = mockTest(H);
    put(endInner,
      el('h2', {}, 'What next?'),
      // offered once as the recommended step; after round two it stays on the list, not pushed again
      n ? card(n === 1 ? 'Round two on that one' : 'Round two on those', n === 1 ? 'The one that got you.' : `The ${numWord(n).toLowerCase()} that got you.`, startFix, fixTried ? '' : 'recommended', ...(fixTried ? [] : [el('span', { class: 'tag' }, 'Recommended')])) : null,
      card('From the top', 'The whole class again.', () => startHistory('', H)),
      el('h3', {}, 'Test yourself'),
      card('Mock test', t.blurb, openTest),
      // only when she did well: teaching it back helps most once you know it, and it would only add pressure otherwise
      strong ? el('h3', {}, 'Teach it back') : null,
      strong ? card('Teach Orbit', 'He gets some of it wrong. Put him right.', startTeach, n ? '' : 'recommended', ...(n ? [] : [el('span', { class: 'tag' }, 'Recommended')])) : null,
    );
  }
  // One step of "Correct your mistakes" or "Teach Orbit": his line, the bubbles, and what Next or an answer does.
  function runnerStep(o) {
    const says = Array.isArray(o.line) ? o.line : [o.line];
    step = { id: o.id, kind: o.wait === 'answer' ? 'ask' : 'say', wait: o.wait, says, question: o.choices ? { choices: o.choices } : null, mood: o.mood };
    if (o.mood) orbit.setMood(o.mood);
    orbit.setLine(partsOf(step));
    if (o.wait === 'answer') setBubbles(o.choices.map(c => ({ label: c.label, onTap: () => onAnswer(c.id) })), { wrap: true, label: 'Answers' });
    else setBubbles([{ label: o.next || 'Next', primary: true, onTap: onNext }], { centre: true, label: 'Move on' });
  }
  // Correct your mistakes: back along the line to each moment she missed, one short explanation (what he
  // said there), then the question again. Her answer here is saved like any other (spaced review).
  let fixRuns = 0;
  function startFix() {
    const ids = missedIds.slice();
    if (!ids.length) return;
    fixTried = true;
    const fixRun = `fix-${runId}-${++fixRuns}`;             // round two is its own run (You got it once in it)
    let i = 0, phase = 'explain';
    const again = [];
    const q = () => H.questions[ids[i]];
    const explain = () => {
      phase = 'explain';
      board.hideNote(null);
      board.focus(q().lookBack);
      runnerStep({ id: `fix:${ids[i]}`, wait: 'next', mood: 'explain', line: H.beats[q().lookBack].says, next: "I'm ready" });
    };
    runner = {
      next() {
        if (phase === 'explain') {
          phase = 'ask';
          board.hideNote(q().lookBack);                 // the caption holds the answer
          runnerStep({ id: `fix:${ids[i]}:ask`, wait: 'answer', mood: 'think', line: q().text, choices: q().choices.map(c => ({ ...c, right: !!c.right, struck: false })) });
          return;
        }
        i++;
        if (i < ids.length) return explain();
        missedIds = again;
        showRunEnd(again.length ? H.end.fixedSome : H.end.fixedAll);
      },
      answer(cid) {
        const pick = q().choices.find(c => c.id === cid);
        if (!pick || phase !== 'ask') return;
        phase = 'after';
        const qid = qidOf(ids[i]);
        const cut = moments.answer({ right: !!pick.right, first: true, wasDue: !!qid && wasOpen(qid), run: fixRun });
        if (qid) st.recordAnswer(qid, !!pick.right);
        if (qid && pick.right) moveSkill(qid, PUT_RIGHT);          // put right after the class: a half step
        board.hideNote(null);
        if (pick.right) { if (!cut) nod(null); } else again.push(ids[i]);
        runnerStep({ id: `fix:${ids[i]}:after`, wait: 'next', mood: pick.right ? 'recovered' : 'wrong',
          line: pick.right ? q().right : [pick.no, q().answer], next: i + 1 < ids.length ? 'Next' : 'Done' });
      },
    };
    setScreen('class');
    explain();
  }
  // Teach Orbit: he tells it back and gets some of it wrong; she puts him right. Nothing is marked.
  function startTeach() {
    const T = H.teach;
    let i = -1, phase = 'intro', ok = 0;
    const item = () => T.items[i];
    const show = () => {
      phase = 'ask';
      board.focus(item().at);
      // the fix isn't always the first bubble
      const choices = i % 2 ? [item().agree, item().fix] : [item().fix, item().agree];
      runnerStep({ id: `teach:${item().id}`, wait: 'answer', mood: 'think', line: item().claim, choices: choices.map(c => ({ ...c, right: c.id === 'fix', struck: false })) });
    };
    runner = {
      next() {
        i++;
        if (i < T.items.length) return show();
        taught = true;
        showRunEnd(ok === T.items.length ? T.done : T.doneSome);
      },
      answer(cid) {
        if (phase !== 'ask') return;
        phase = 'after';
        const right = cid === 'fix';
        if (right) { ok++; nod(null); }
        runnerStep({ id: `teach:${item().id}:after`, wait: 'next', mood: right ? 'recovered' : 'explain',
          line: right ? item().thanks : item().oops, next: i + 1 < T.items.length ? 'Next' : 'Done' });
      },
    };
    setScreen('class');
    board.hideNote(null);
    runnerStep({ id: 'teach:intro', wait: 'next', mood: 'explain', line: T.intro, next: 'Go' });
  }

  if (lab && typeof lab.addClass === 'function') {
    // lab only: start again from the first-run picker (the P7 states are set up by the Developer's tests)
    window.orbitResetTest = () => { saved.setTest(null); openPicker('first'); };
    window.orbitBoard = board;                     // lab only: what the board drew, for checks
  }

  // ====================== go ======================
  if (lab) buildEnd();
  if (saved.test) { setScreen('home'); renderHome(); } else openPicker('first');
  // ?class=sat opens the SAT class at once (a way in until onboarding and the new home are built)
  const direct = { sat: SAT_SYSTEMS, slope: SAT_SLOPE, transitions: SAT_TRANSITIONS, government: UK_GOVERNMENT, 'government-ask': UK_GOVERNMENT_ASK }[new URLSearchParams(location.search).get('class')];
  if (direct) startHistory('', direct);
  // ?cutout=<name> (fixed, three, five, ten, done, track, pass, another): plays that cutout over whatever is on
  // screen after a moment, to check it on a phone
  const askCutout = new URLSearchParams(location.search).get('cutout');
  if (askCutout) after(2500, () => { if (!cutStage.playing) cutting = null; cutStage.play(askCutout); });
  doLayout();
  status('beat', '-'); status('mistakes in a row', '-');
}
