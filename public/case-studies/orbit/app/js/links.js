// Screen links for the founder's flow map (studio/templates/flow-map-job.md, task 8).
// `?screen=<name>` opens the real app at one screen, in the state the flow would have it in.
//
// Two halves:
//   1. State (pure, Node-tested in tests/links.test.js). linkState() builds the saved state the
//      screen needs through js/state.js's own setters and an injected clock (a wrong answer
//      "yesterday" is a real recordAnswer on yesterday's date). It lives in an in-memory storage,
//      so a link never reads or writes her saved progress (localStorage 'orbit.state.v1').
//   2. Screen (browser). createLinks().run() taps through the real UI to the screen: the same
//      buttons, bubbles and typed text a learner uses. Inside the class it follows the route
//      js/klass.js computes (routeTo) and learns which step is on screen from flow.js's render
//      hook (links.step). A cover hides the fast-forward and lifts when the screen is there.
//
// No `screen` parameter: main.js never loads this file, and boot is the same as before (tests/links.test.js "no screen parameter"). The cover only exists inside run().
//
// html[data-link] says how it went: 'opening' → 'ready' | 'failed'.
import { createState } from './state.js';
import { routeTo } from './klass.js';
import { UK_HISTORY as H } from './lessons/uk-history.js';
import { reviewLesson } from './lessons/review.js';
import { keepMath } from './words.js';

const QIDS = H.order.filter(id => H.questions[id]);           // the class's own questions (c1..c5), in its order
export const DEFAULT_DATE = 30;                      // days ahead: the test date a home link has unless &date= says
const WRONG_ORDER = ['c2', 'c4', 'c1', 'c3', 'c5'];          // which come back on a review day, first to last

// Every screen name a link can carry. state: which saved state linkState builds.
// The class steps are the lesson's own ids (guess, h01..h05 with c1..c5 between them, wrap), plus 'end'.
export const SCREENS = Object.freeze({
  pick: { state: 'first' },                // onboarding B: the two doors
  tests: { state: 'first' },               // a door opened: its ready test, the rest folded
  focus: { state: 'first' },               // the SAT: where she is with each of its eight areas (her levels)
  english: { state: 'first' },             // Life in the UK: is English your first language?
  'levels-uk': { state: 'first' },         // Life in the UK: where she is with each chapter of the Guide
  date: { state: 'nodate' },               // the date step, from the test chip (her test, no date yet)
  'soon-test': { state: 'first' },
  home: { state: 'home' },
  'home-left': { state: 'left' },
  'home-questions': { state: 'questions' },
  'home-review': { state: 'review' },
  'home-done': { state: 'done' },
  'home-next': { state: 'next' },
  'home-passed': { state: 'passed' },
  change: { state: 'home' },
  'soon-topic': { state: 'home' },
  typed: { state: 'home' },
  answer: { state: 'questions' },
  review: { state: 'review' },
  ...Object.fromEntries([...H.order, 'end'].map(id => [id, { state: 'home', klass: true }])),
});

const int = (v, lo, hi, dflt) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt;
};

// The link in an address, or null when there is none (then nothing here runs).
export function parseLink(search) {
  const p = new URLSearchParams(search || '');
  if (!p.has('screen')) return null;
  const screen = p.get('screen') || '';
  return {
    screen,
    known: Object.prototype.hasOwnProperty.call(SCREENS, screen),
    step: p.get('step') || null,                              // review / answer: a step inside it
    mistakes: int(p.get('mistakes'), 0, 3, 0),                // a question: wrong picks first (1 look back, 2 analogy, 3 he gives the answer)
    due: int(p.get('due'), 1, QIDS.length, 2),                // review day: how many came back
    answered: int(p.get('answered'), 1, QIDS.length - 1, 2),  // questions left: how many she answered
    // test date, days from today. Absent: home links get DEFAULT_DATE days (most learners have one);
    // 'none' (or anything not a number): no date, as after "I don't know yet"
    date: p.has('date') ? int(p.get('date'), 0, 3650, null) : undefined,
    typed: p.has('typed') ? p.get('typed') : null,            // typed on home (the router replies)
    guess: p.get('guess') || null,                            // the class's opening guess; default "I'm not sure"
  };
}

// A Storage-shaped object in memory. The link's state lives here and nowhere else.
export function memoryStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
  };
}

// A clock `days` from now, at noon (so a DST change never moves the day).
export const clockAt = (days, now = () => new Date()) => () => {
  const d = now();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 12);
};
const isoAt = (days, now) => {
  const d = clockAt(days, now)();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const qid = id => `${H.id}:${id}`;

// The saved state a screen needs, built through state.js the way the flow builds it.
export function linkState(link, { now = () => new Date(), storage = memoryStorage() } = {}) {
  const kind = link && SCREENS[link.screen] ? SCREENS[link.screen].state : 'home';
  const at = days => createState(storage, { now: clockAt(days, now) });
  const setUp = st => {
    if (kind !== 'first') st.setTest('uk-litu');                       // the picker's own call
    // the date step's own call (setTestDate). The first-run screens come before she has one.
    const days = link && link.date !== undefined ? link.date : kind === 'first' || kind === 'nodate' ? null : DEFAULT_DATE;
    if (Number.isInteger(days)) st.setTestDate(isoAt(days, now));
  };
  if (kind === 'left' || kind === 'questions' || kind === 'done') {
    // today: she started the class (startHistory's setLastClass) and answered some or all of it right
    const st = at(0);
    setUp(st);
    st.setLastClass({ id: H.id, finished: false });
    const n = kind === 'left' ? 0 : kind === 'questions' ? link.answered : QIDS.length;
    for (const q of QIDS.slice(0, n)) st.recordAnswer(qid(q), true);
    if (kind === 'done') st.setLastClass({ id: H.id, finished: true });
  } else if (kind === 'review') {
    // yesterday: the whole class, with `due` answers wrong; they are due today
    const st = at(-1);
    setUp(st);
    st.setLastClass({ id: H.id, finished: false });
    const wrong = WRONG_ORDER.slice(0, link.due);
    for (const q of QIDS) st.recordAnswer(qid(q), !wrong.includes(q));
    st.setLastClass({ id: H.id, finished: true });
  } else if (kind === 'next') {
    // two days ago c2 wrong; yesterday right on its review, so it left the list (put right: gone at once)
    const st = at(-2);
    setUp(st);
    st.setLastClass({ id: H.id, finished: false });
    for (const q of QIDS) st.recordAnswer(qid(q), q !== 'c2');
    st.setLastClass({ id: H.id, finished: true });
    at(-1).recordAnswer(qid('c2'), true);
  } else if (kind === 'passed') {
    // ten days ago she set a date three days ago (allowed then); it has passed now
    const st = at(-10);
    st.setTest('uk-litu');
    st.setTestDate(isoAt(-3, now));
  } else {
    setUp(at(0));
  }
  return at(0);
}

// The taps that bring a lesson to a step: klass.js's own route, then `mistakes` wrong picks on it.
// Each wrong pick after the first comes after the Next of the step before it (refute, then analogy).
export function classEvents(lesson, target, mistakes = 0) {
  const route = routeTo(lesson, target);
  if (!route) return null;
  const q = lesson.questions && lesson.questions[target];
  if (!q || !mistakes) return route;
  const wrong = q.choices.filter(c => !c.right).map(c => c.id);
  const ev = [...route];
  wrong.slice(0, mistakes).forEach((id, i) => { if (i) ev.push('next'); ev.push(id); });
  return ev;
}
// The review lesson home builds for this link's state (same ids, same order as lessons/review.js gets)
export const linkReview = link => reviewLesson(H, link.screen === 'answer'
  ? QIDS.slice(link.answered).map(qid) : WRONG_ORDER.slice(0, link.due).map(qid));

// ====================== the browser half ======================
export function createLinks(link, { doc = document, log = (...a) => console.warn(...a) } = {}) {
  const root = doc.documentElement;
  let current = null, mode = null, steps = 0;

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function until(fn, ms = 8000, what = 'the screen') {
    const end = Date.now() + ms;
    for (;;) {
      const v = fn();
      if (v) return v;
      if (Date.now() > end) throw new Error(`link: timed out waiting for ${what}`);
      await sleep(40);
    }
  }
  const $ = sel => doc.querySelector(sel);
  const $$ = sel => [...doc.querySelectorAll(sel)];
  const shown = sel => { const n = $(sel); return n && !n.hidden ? n : null; };
  const bubble = label => $$('.bubbles .bubble').find(b => !b.classList.contains('struck') && b.textContent.trim() === keepMath(label)) || null;
  const homeButton = text => { const p = shown('.panel.home'); return p && [...p.querySelectorAll('button')].find(b => b.textContent.trim() === text); };
  // wait for the panel's own fade-in (.show) before tapping: leaving a panel in the two frames before it
  // gets .show leaves it on screen under the next one (flow.js showPanel), which a learner's tap never hits
  const onHome = () => root.dataset.screen === 'home' && $('.panel.home.show :is(.up-next, .test-chip)');
  const onPick = () => root.dataset.screen === 'pick' && $('.panel.pick.show .card');

  // the cover: the page's own background while the link taps through
  let cover = null;
  function showCover() {
    cover = doc.createElement('div');
    cover.setAttribute('aria-hidden', 'true');
    cover.dataset.linkCover = '';
    cover.style.cssText = `position:fixed;inset:0;z-index:2147483647;background:${getComputedStyle(doc.body).backgroundColor || '#0d1020'};transition:opacity .25s;pointer-events:none`;
    doc.body.append(cover);
  }
  function lift() {
    if (!cover) return;
    const c = cover; cover = null;
    c.style.opacity = '0';
    setTimeout(() => c.remove(), 300);
  }

  // tap (again, if the first tap landed on a bubble on its way out) until `done`
  async function tapUntil(find, done, what) {
    const end = Date.now() + 8000;
    while (!done()) {
      const n = find();
      if (n) n.click();
      if (Date.now() > end) throw new Error(`link: ${what} did not respond`);
      await sleep(n ? 160 : 40);
    }
  }
  function type(text) {
    const input = $('#ask');
    if (!input || !input.form) throw new Error('link: no input bar');
    input.value = text;
    input.form.requestSubmit();
  }

  // the class or a review, from its first step through `events`, with the real bubbles
  async function drive(events) {
    await until(() => current, 8000, 'the first step (is the flow.js render hook in?)');
    for (const e of events) {
      const before = steps, moved = () => steps > before, s = current;
      if (s.id === 'guess' && mode === 'history') {
        if (link.guess && link.guess !== 'unsure') { await until(() => bubble("I'm not sure"), 8000, 'the guess field'); type(link.guess); }
        else await tapUntil(() => bubble("I'm not sure"), () => moved() || !bubble("I'm not sure"), 'the guess');
        await until(moved, 8000, 'beat 1 after the guess');
      } else if (e === 'next') {
        await tapUntil(() => bubble('Next') || bubble('Tap to skip'), moved, `Next on ${s.id}`);
      } else {
        const c = s.question && s.question.choices.find(x => x.id === e);
        if (!c) throw new Error(`link: no choice ${e} on ${s.id}`);
        await tapUntil(() => bubble(c.label), moved, `the answer ${c.label}`);
      }
    }
  }

  async function open() {
    const name = link.screen, def = SCREENS[name];
    if (!def) throw new Error(`link: unknown screen "${name}"`);
    if (name === 'pick') return until(onPick);
    if (name.startsWith('home')) return until(onHome);
    if (name === 'english' || name === 'levels-uk') {
      await until(onPick);
      $('.panel.pick .door.citizenship').click();
      await until(() => $('.panel.pick .big-test'));
      $('.panel.pick .big-test').click();
      await until(() => $('.panel.pick .facts .word'));
      if (name === 'english') return;
      $('.panel.pick .more-row').click();
      return until(() => $('.panel.pick .level-row'));
    }
    if (name === 'tests' || name === 'focus' || name === 'soon-test') {
      await until(onPick);
      $(name === 'tests' ? '.panel.pick .door.citizenship' : '.panel.pick .door.entrance').click();
      await until(() => $('.panel.pick .big-test'));
      if (name === 'tests') return;
      if (name === 'focus') { $('.panel.pick .big-test').click(); return until(() => $('.panel.pick .area-row')); }
      $('.panel.pick .more-row').click();
      await until(() => $('.panel.pick .pick-row'));
      $('.panel.pick .pick-row').click();
      return until(() => root.dataset.screen === 'soon');
    }
    if (name === 'date' || name === 'change') {
      await until(onHome);
      $('.panel.home .test-chip').click();
      return until(() => root.dataset.screen === 'pick' && $('.panel.pick .pair-chips'));
    }
    if (name === 'soon-topic') {
      await until(onHome);
      $('.panel.home .soon-row').click();
      return until(() => root.dataset.screen === 'soon');
    }
    if (name === 'typed') {
      await until(onHome);
      type(link.typed || '');
      return sleep(300);
    }
    if (def.klass) {
      await until(onHome);
      await tapUntil(() => homeButton('Start'), () => current, 'Start');
      const events = classEvents(H, name, link.mistakes);
      if (!events) throw new Error(`link: no route to ${name}`);
      return drive(events);
    }
    // review (Try them) or answer (Answer them): the review lesson home builds, then a step in it
    await until(onHome);
    await tapUntil(() => homeButton(name === 'review' ? 'Try them' : 'Answer them'), () => current, name);
    if (!link.step) return;
    const events = classEvents(linkReview(link), link.step, link.mistakes);
    if (!events) throw new Error(`link: no route to ${link.step} in the ${name}`);
    return drive(events);
  }

  return {
    // flow.js calls this at the top of render(s): the class step now on screen, and its mode
    step(s, m) { current = s; mode = m; steps++; },
    get current() { return current; },
    async run() {
      root.dataset.link = 'opening';
      showCover();
      try {
        await open();
        await sleep(450);                   // the last fade and glide settle under the cover
        root.dataset.link = 'ready';
      } catch (e) {
        root.dataset.link = 'failed';
        log(`Orbit: ${e && e.message}`);
      }
      lift();
    },
  };
}
