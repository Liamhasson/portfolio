// Saved state and the review schedule. Pure: no DOM. Storage and clock are injected, so every
// rule below has a Node test (tests/state.test.js). flow.js reads and writes state only through
// the object createState() returns; it never touches localStorage (ownership.md).
//
// ---------- the schema (v1), one key ----------
// localStorage['orbit.state.v1'] = {
//   v: 1,
//   test: 'uk-litu' | null,                 // chosen on the picker; null shows the picker
//   testDate: 'YYYY-MM-DD' | null,          // optional; a local calendar day
//   due: [{ q: 'uk-history:q1',             // a test question she got wrong: lessonId:questionId
//           cls: 'uk-history',              // the lesson it came from (always the part before ':')
//           box: 0..3,                      // right answers in a row since it went wrong
//           next: 'YYYY-MM-DD',             // the day it comes back
//           missed: 'YYYY-MM-DD' }],        // the last day she got it wrong
//   lastClass: { id, finished, at: 'YYYY-MM-DD', answered: ['uk-history:q1', ...] } | null,
//   target: 400..1600 in tens | null,         // the SAT score she's aiming for; null: not sure yet (never a prediction)
//   done: ['sat-systems', ...],             // classes she finished: their notes cards show on home
//   focus: ['geometry', 'algebra', ...],    // the SAT areas she came for, in her order (at most 8)
//   dateAsked: true,                        // Orbit asked for her test date after her first class (once)
//   booked: true | false,                   // booked (or registered) yet? Kept so changing the date never asks again
//   wordHelp: true,                         // harder words underlined, a tap shows a plain meaning
//   mockAt: 'YYYY-MM-DD',                   // the last day she finished a mock test (Path marks it done)
//   levels: { algebra: 1, geometry: 3 },    // where she is with each subject: 0 New to me … 3 Got it
//   installSeen: true,                      // she closed the Add to Home Screen card on Today
//   skills: { solve: { s: 2.5, at: 'YYYY-MM-DD' } },  // Practice for you: each skill's strength 0–4 (half
//                                           // steps) and the day it last moved (js/skills.js)
// }
// target and done were added inside v1 (18 Nov 2026), and focus and dateAsked the same day (onboarding
// B): each is only saved once set, so older saves (and the P7 fixtures) read back unchanged; without
// them: target null, done [], focus [], dateAsked false. mockAt (19 Nov 2026) the same way: without it, null.
// Mock test answers go through recordAnswer too (19 Nov 2026: a mistake there comes back like a class
// one), with { inClass: false } so they never count as the class's own questions answered.
// The class title is never saved: homeModel looks it up from the lesson by lastClass.id.
//
// ---------- the review rule ----------
// 22 Nov 2026 (Liam): a question she gets right leaves the list at once ("let it leave at once"); the
// skill bars of Practice for you (js/skills.js) do the bringing back. The rules below about boxes and
// gaps describe saves from before; nextAfterRight stays for reading them and for its tests.
// - Wrong answer: due the next day (next = today + 1, box 0). Always, whatever the test date.
// - Right answer on a question that is due (next <= today): box + 1. Four right in a row clears it.
//   Next gap with a usable test date (2 or more days away): round(daysLeft * share(daysLeft)),
//   at least 1 day, and never on or after the test day (at most the day before). The share of time
//   left is from Cepeda et al. 2008 (js/exams.js). Without a usable date: 3, 7, 14 days after the
//   1st, 2nd, 3rd right answer (assumption, assumptions.md: no source, medium).
// - Right answer before it is due: it counts too (Liam, 18 Nov 2026: she can always study, there and
//   then; nothing waits for its day). At most one step a day, so spacing still means something: a
//   second right answer the same day changes nothing (entry.seen is the day of the last step).
// - Wrong answer before it is due: back to box 0, due the next day.
// - Right the first time (not in due): nothing saved. Wrong the first time: one new entry.
//
// ---------- every date field, and its four edges ----------
// testDate  past:     kept and shown (datePassed: true, no countdown); scheduling uses the no-date gaps.
//           today:    no room before the test: no-date gaps.
//           tomorrow: no room before the test (the day before is today): no-date gaps.
//           changed later: due entries keep their box. If the new date is 2+ days away, any next on or
//                      after it moves to the day before it. Moved later or cleared: next stays.
//                      setTestDate refuses a day before today (returns false).
// due.next  past:     due now (no "overdue" anywhere: it is just due).
//           today:    due now.
//           tomorrow: not due; nextReady is that day.
//           changed later: only by recordAnswer or a test-date change (rules above).
// due.missed and lastClass.at
//           past and today: kept. tomorrow or later (clock moved back, or another device):
//           read as today. changed later: set to today by the action that changes it.
//
// ---------- caps ----------
// At most DAILY_CAP questions are due on one day (earliest first); the rest wait, still due, for the
// next day. At most MAX_DUE entries are kept: the 201st wrong answer drops the entry nearest to being
// cleared (highest box, then the oldest miss). Ids are short strings; anything else is dropped.
//
// ---------- reading, versions and storage ----------
// - A bad field gives a default for that field only. A bad due entry is dropped; the rest stay.
//   Unknown lesson ids are kept (content may arrive later); homeModel just doesn't count them.
// - Older versions are upgraded step by step (UPGRADES). A newer version than this build knows is
//   read as far as v1 fields go, and never written over: saving is off for this visit.
// - Reading never writes. Corrupt data stays as it was until she does something.
// - No storage (blocked), or a write that throws (private mode, quota): state goes on in memory for
//   this visit and saving becomes false, so home can say it won't be kept. No probe key: the check at
//   start writes back the exact string already stored (or nothing, when nothing is stored).
// - The old exam folders ('orbit.exams.v1') are not imported; that feature is gone (P1).

import { toISO, addDays, daysUntil, isDate, share } from './exams.js';

export const STATE_KEY = 'orbit.state.v1';
export const VERSION = 1;
export const DAILY_CAP = 20;
export const MAX_DUE = 200;
export const CLEAR_AT = 4;                       // right answers in a row that cleared a question before 22 Nov 2026 (boxes read back up to 3)
export const NO_DATE_GAPS = [1, 3, 7, 14];       // days: after a wrong answer, then after the 1st, 2nd, 3rd right one
const ID = /^[a-z0-9][a-z0-9-]{0,39}$/i;
const QID = /^([a-z0-9][a-z0-9-]{0,39}):([a-z0-9][a-z0-9-]{0,39})$/i;

const fresh = () => ({ v: VERSION, test: null, testDate: null, due: [], lastClass: null });
const okTarget = v => Number.isInteger(v) && v >= 400 && v <= 1600 && v % 10 === 0;

// Each step takes the object at version n and returns it at n + 1. v1 is the first; a v2 adds
// UPGRADES[1] = s => ({ ...s, v: 2, newField: default }).
export const UPGRADES = {};

const okId = v => typeof v === 'string' && ID.test(v);
const notAfter = (iso, today) => (daysUntil(iso, today) > 0 ? toISO(today) : iso);

function cleanEntry(e, today) {
  if (!e || typeof e !== 'object') return null;
  const m = typeof e.q === 'string' && QID.exec(e.q);
  if (!m || !isDate(e.next)) return null;
  const box = Number.isInteger(e.box) && e.box >= 0 && e.box < CLEAR_AT ? e.box : 0;
  const missed = isDate(e.missed) ? notAfter(e.missed, today) : toISO(today);
  const out = { q: e.q, cls: m[1], box, next: e.next, missed };
  if (isDate(e.seen)) out.seen = notAfter(e.seen, today);
  return out;
}

function cleanLast(c, today) {
  if (!c || typeof c !== 'object' || !okId(c.id)) return null;
  const answered = Array.isArray(c.answered)
    ? [...new Set(c.answered.filter(q => typeof q === 'string' && QID.test(q)))].slice(0, MAX_DUE) : [];
  return { id: c.id, finished: c.finished === true, at: isDate(c.at) ? notAfter(c.at, today) : toISO(today), answered };
}

// her level in each subject (onboarding, 19 Nov 2026): known-looking ids, whole numbers 0–3, at most 12
function cleanLevels(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = {};
  for (const [k, n] of Object.entries(v).slice(0, 12)) if (okId(k) && Number.isInteger(n) && n >= 0 && n <= 3) out[k] = n;
  return Object.keys(out).length ? out : null;
}

// each skill's strength (Practice for you, 22 Nov 2026): known-looking ids, 0–4 in half steps, a day not
// after today; at most 60
function cleanSkills(v, today) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = {};
  for (const [k, e] of Object.entries(v).slice(0, 60)) {
    if (!okId(k) || !e || typeof e !== 'object') continue;
    const n = Number(e.s);
    if (!Number.isFinite(n) || n < 0 || n > 4 || n * 2 !== Math.round(n * 2)) continue;
    out[k] = { s: n, at: isDate(e.at) ? notAfter(e.at, today) : toISO(today) };
  }
  return Object.keys(out).length ? out : null;
}

// Any value at all -> a valid v1 state. Exported for the tests.
export function clean(raw, today) {
  const s = fresh();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
  if (okId(raw.test)) s.test = raw.test;
  if (isDate(raw.testDate)) s.testDate = raw.testDate;
  if (Array.isArray(raw.due)) {
    const seen = new Set();
    for (const e of raw.due) {
      const c = cleanEntry(e, today);
      if (c && !seen.has(c.q)) { seen.add(c.q); s.due.push(c); }
      if (s.due.length >= MAX_DUE) break;
    }
  }
  s.lastClass = cleanLast(raw.lastClass, today);
  if (okTarget(raw.target)) s.target = raw.target;
  if (Array.isArray(raw.done) && raw.done.some(okId)) s.done = [...new Set(raw.done.filter(okId))].slice(0, 50);
  if (Array.isArray(raw.focus) && raw.focus.some(okId)) s.focus = [...new Set(raw.focus.filter(okId))].slice(0, 8);
  if (raw.dateAsked === true) s.dateAsked = true;
  if (typeof raw.booked === 'boolean') s.booked = raw.booked;
  if (raw.wordHelp === true) s.wordHelp = true;
  if (isDate(raw.mockAt)) s.mockAt = notAfter(raw.mockAt, today);
  const lv = cleanLevels(raw.levels);
  if (lv) s.levels = lv;
  if (raw.installSeen === true) s.installSeen = true;
  const sk = cleanSkills(raw.skills, today);
  if (sk) s.skills = sk;
  return s;
}

// Parse and upgrade. Returns { state, newer }: newer = written by a later build (don't overwrite).
export function parse(text, today) {
  let raw = null;
  try { raw = typeof text === 'string' ? JSON.parse(text) : null; } catch (e) { raw = null; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { state: fresh(), newer: false };
  let v = Number.isInteger(raw.v) ? raw.v : VERSION;  // no version: read as v1, field by field
  if (v > VERSION) return { state: clean(raw, today), newer: true };
  while (v < VERSION && UPGRADES[v]) { raw = UPGRADES[v](raw); v++; }
  return { state: clean(raw, today), newer: false };
}

// The gap after a right answer that brings the box to `box` (1..3), and the day it lands on.
export function nextAfterRight(box, today, testDate) {
  const t = toISO(today), left = isDate(testDate) ? daysUntil(testDate, today) : null;
  if (left !== null && left >= 2) {
    const gap = Math.max(1, Math.round(left * share(left)));
    return addDays(t, Math.min(gap, left - 1));
  }
  return addDays(t, NO_DATE_GAPS[box]);
}

export function createState(storage = null, { now = () => new Date() } = {}) {
  const today = () => now();
  let raw = null, readable = !!storage;
  try { raw = storage ? storage.getItem(STATE_KEY) : null; } catch (e) { readable = false; }
  const parsed = parse(raw, today());
  let s = parsed.state;
  // can we write? Write back exactly what is there (no probe key, no change to her data).
  let saving = readable && !parsed.newer;
  if (saving && raw !== null) {
    try { storage.setItem(STATE_KEY, raw); } catch (e) { saving = false; }
  }

  function save() {
    if (!saving) return false;
    try { storage.setItem(STATE_KEY, JSON.stringify(s)); return true; } catch (e) { saving = false; return false; }
  }
  const find = q => s.due.findIndex(e => e.q === q);

  // inClass: false for the mock test (its answers are saved for review, but aren't the class's questions)
  function recordAnswer(q, right, { inClass = true } = {}) {
    const m = typeof q === 'string' && QID.exec(q);
    if (!m) return null;
    const t = toISO(today()), i = find(q);
    const last = s.lastClass;
    if (inClass && last && last.id === m[1] && !last.answered.includes(q)) last.answered.push(q);
    let entry = i >= 0 ? s.due[i] : null;
    if (!right) {
      if (entry) Object.assign(entry, { box: 0, next: addDays(t, 1), missed: t });
      else {
        entry = { q, cls: m[1], box: 0, next: addDays(t, 1), missed: t };
        if (s.due.length >= MAX_DUE) {
          // drop the one nearest to cleared: highest box, then the oldest miss
          let k = 0;
          s.due.forEach((e, j) => { const b = s.due[k]; if (e.box > b.box || (e.box === b.box && e.missed < b.missed)) k = j; });
          s.due.splice(k, 1);
        }
        s.due.push(entry);
      }
    } else if (entry) {
      // put right: it leaves "What tripped you up" at once (Liam, 22 Nov 2026). Bringing a skill back is
      // Practice for you's job now (js/skills.js): the skill stays lower until she shows she has it.
      s.due.splice(i, 1); entry = null;
    }
    save();
    return entry ? { ...entry } : null;
  }

  function setTest(id) {
    if (id !== null && !okId(id)) return false;
    if (id !== s.test) delete s.booked;               // a new test: not booked yet, as far as we know
    s.test = id; save(); return true;
  }
  // booked (Life in the UK) or registered (SAT) yet: true, false, or null for not said
  function setBooked(v) {
    if (v !== null && typeof v !== 'boolean') return false;
    if (v === null) delete s.booked; else s.booked = v;
    save(); return true;
  }
  function setTestDate(iso) {
    if (iso !== null && (!isDate(iso) || daysUntil(iso, today()) < 0)) return false;
    s.testDate = iso;
    const left = iso ? daysUntil(iso, today()) : null;
    if (left !== null && left >= 2) {
      const before = addDays(iso, -1);
      for (const e of s.due) if (daysUntil(e.next, today()) >= left) e.next = before;
    }
    save(); return true;
  }
  function setLastClass({ id, finished = false } = {}) {
    if (!okId(id)) return false;
    const keep = s.lastClass && s.lastClass.id === id ? s.lastClass.answered : [];
    s.lastClass = { id, finished: finished === true, at: toISO(today()), answered: keep };
    if (finished === true && !(s.done || []).includes(id)) s.done = [...(s.done || []), id];
    save(); return true;
  }
  // the SAT score she's aiming for (400–1600 in tens), or null for "not sure yet"
  function setTarget(n) {
    if (n !== null && !okTarget(n)) return false;
    if (n === null) delete s.target; else s.target = n;
    save(); return true;
  }

  // the areas she came for, first thing first ([] or null: none picked, every area in the test's order)
  function setFocus(list) {
    if (list !== null && !Array.isArray(list)) return false;
    const ids = [...new Set((list || []).filter(okId))].slice(0, 8);
    if (ids.length) s.focus = ids; else delete s.focus;
    save(); return true;
  }
  function setDateAsked() { s.dateAsked = true; save(); return true; }
  // tap-a-word help: on (saved) or off (not saved)
  function setWordHelp(on) { if (on === true) s.wordHelp = true; else delete s.wordHelp; save(); return true; }
  // where she is with each subject; {} or null clears it
  function setLevels(v) {
    if (v !== null && (typeof v !== 'object' || Array.isArray(v))) return false;
    const lv = cleanLevels(v);
    if (lv) s.levels = lv; else delete s.levels;
    save(); return true;
  }
  // she closed the Add to Home Screen card (it doesn't come back)
  function setInstallSeen() { s.installSeen = true; save(); return true; }
  // a skill's strength now (0–4, half steps), and today as the day it moved
  function setSkill(id, n) {
    if (!okId(id) || !Number.isFinite(n)) return false;
    const v = Math.max(0, Math.min(4, Math.round(n * 2) / 2));
    s.skills = { ...(s.skills || {}), [id]: { s: v, at: toISO(today()) } };
    save(); return true;
  }
  // she finished a mock test today (every question answered, or the time ran out)
  function setMockDone() { s.mockAt = toISO(today()); save(); return true; }
  // Start over (for testers, 22 Nov 2026): everything back to a first visit. She asked for it, so it
  // writes even over a later build's copy.
  function startOver() {
    s = fresh();
    if (readable) saving = true;
    return save() || !readable;
  }

  return {
    get saving() { return saving; },
    get: () => JSON.parse(JSON.stringify(s)),
    recordAnswer, setTest, setBooked, setTestDate, setLastClass, setTarget, setFocus, setDateAsked, setWordHelp, setMockDone, setLevels, setSkill, setInstallSeen, startOver,
    homeModel: (lessons = null) => homeModel(s, today(), lessons, saving),
  };
}

const testIds = lesson => (lesson && lesson.after && lesson.after.test && Array.isArray(lesson.after.test.questions)
  ? lesson.after.test.questions.map(q => q && q.id).filter(Boolean) : []);
// Every question a saved answer can belong to: the test's and the class's own (the history class asks
// its questions through the class now, c1–c5, and keeps q1–q5 for the mock test).
const questionIds = lesson => [...new Set([...testIds(lesson), ...(lesson && lesson.questions ? Object.keys(lesson.questions) : [])])];
// The questions the class itself asks, in its order (for "answered all of them yet?"); older lessons:
// the test's.
const classQuestionIds = lesson => {
  const own = lesson && Array.isArray(lesson.order) && lesson.questions ? lesson.order.filter(id => lesson.questions[id]) : [];
  return own.length ? own : testIds(lesson);
};

// Plain data for home. lessons: { lessonId: lesson } for title lookup and the "known question" check;
// without it every entry counts and no title is known.
export function homeModel(state, today, lessons = null, saving = true) {
  const s = state, t = toISO(today);
  const known = e => {
    if (!lessons) return true;
    const [cls, id] = e.q.split(':');
    return questionIds(lessons[cls]).includes(id);
  };
  const live = s.due.filter(known);
  const due = live.filter(e => daysUntil(e.next, today) <= 0)
    .sort((a, b) => (a.next < b.next ? -1 : a.next > b.next ? 1 : a.missed < b.missed ? -1 : a.missed > b.missed ? 1 : 0))
    .slice(0, DAILY_CAP)
    .map(e => ({ q: e.q, cls: e.cls, next: e.next }));
  const later = live.filter(e => daysUntil(e.next, today) > 0).map(e => e.next).sort();
  // every mistake still open, the due ones first: she can practise them any time
  const mistakes = [...live].sort((a, b) => (a.next < b.next ? -1 : a.next > b.next ? 1 : 0)).map(e => ({ q: e.q, cls: e.cls, next: e.next }));
  let last = null;
  if (s.lastClass) {
    const lesson = lessons ? lessons[s.lastClass.id] : null;
    last = { id: s.lastClass.id, title: lesson && typeof lesson.title === 'string' ? lesson.title : null,
      at: s.lastClass.at, finished: s.lastClass.finished, answered: [...s.lastClass.answered] };
  }
  const total = last && lessons ? classQuestionIds(lessons[last.id]).length : 0;
  const primary = due.length ? 'review' : last && last.answered.length < total ? 'answer' : 'start';
  return {
    test: s.test ? { id: s.test } : null,
    date: s.testDate,
    target: s.target ?? null,
    done: [...(s.done || [])],
    focus: [...(s.focus || [])],
    dateAsked: s.dateAsked === true,
    booked: typeof s.booked === 'boolean' ? s.booked : null,
    wordHelp: s.wordHelp === true,
    mockAt: s.mockAt || null,
    levels: { ...(s.levels || {}) },
    skills: JSON.parse(JSON.stringify(s.skills || {})),
    installSeen: s.installSeen === true,
    datePassed: !!s.testDate && daysUntil(s.testDate, today) < 0,
    due,
    mistakes,
    nextReady: later.length ? later[0] : null,
    last,
    primary,
    saving,
    today: t,
  };
}
