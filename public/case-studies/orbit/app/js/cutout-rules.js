// Which cutout, if any, a moment earns (cutouts spec §7, 28 Nov 2026), so they stay rare and special.
//
//   A sitting is one visit: it survives a reload (sessionStorage) and ends after 30 minutes with no answer.
//   Runs of 3, 5 and 10 right in a row play once each per sitting; a miss resets the run. "In a row" is
//   only ever within a sitting: nothing carries across days, nothing is lost by missing one.
//   You got it (a question that tripped her up, now right) plays once per run (a class, set or review).
//   Cool-down: after any cutout, the next needs 3 more answers. Five and Ten (the ladder) and the
//   milestones (You got it, Class done, Back on track, Past the pass mark) always play.
//   Two on one answer: the stronger plays; a streak step that loses (or is held back) is used up.
//   Try another way held back: the caller still goes straight to Show me, without the show.
//
//   const rules = createCutoutRules({ storage: sessionStorage });
//   rules.answer({ right, putRight, run })  rules.retryMiss()  rules.classEnd({ solid, track })  rules.mock({ got, need })
//   each returns the cutout to play ('fixed', 'three', …) or null; rules.reason says why not ('cool-down',
//   'stronger': a stronger one already played on this answer). A class end or mock that comes back
//   stronger than the cutout just played on the same answer takes over from it (play it: it takes over).

export const SITTING_MS = 30 * 60 * 1000;
export const COOL = 3;
const KEY = 'orbit.cutouts.v1';
const PRIORITY = ['fixed', 'pass', 'done', 'track', 'ten', 'five', 'three', 'another'];
const MILESTONES = new Set(['fixed', 'pass', 'done', 'track']);
const LADDER = new Set(['five', 'ten']);
const STEPS = { 3: 'three', 5: 'five', 10: 'ten' };

// n: answers this sitting; pick/pickAt: the latest cutout and the answer it came on (so a class end or a
// mock on that same answer plays only if stronger); played: the streak steps that really played; run: the
// default run (a class end starts the next)
const fresh = () => ({ last: null, streak: 0, since: Infinity, used: {}, runs: {}, played: {}, n: 0, pick: null, pickAt: -1, run: 0 });

export function createCutoutRules({ storage = null, now = () => Date.now() } = {}) {
  let s = fresh();
  try { const raw = storage && storage.getItem(KEY); if (raw) s = { ...fresh(), ...JSON.parse(raw, (k, v) => (k === 'since' && v === null ? Infinity : v)) }; } catch { s = fresh(); }
  const save = () => { try { if (storage) storage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: keep it in memory */ } };
  // a new sitting after 30 quiet minutes
  let reason = null;
  function tick() { const t = now(); if (s.last !== null && t - s.last > SITTING_MS) s = fresh(); s.last = t; }

  // the strongest candidate that may play now; the streak steps that lose or are held back are used up
  function choose(candidates) {
    const sorted = PRIORITY.filter(n => candidates.includes(n));
    let pick = null;
    reason = null;
    for (const n of sorted) {
      // the ladder skips the cool-down only right after the step below it played
      const ladder = (n === 'five' && s.played.three) || (n === 'ten' && s.played.five);
      const may = MILESTONES.has(n) || ladder || s.since >= COOL;
      if (!pick && may) pick = n;
      else if (!pick && !may) reason = 'cool-down';
      if (STEPS[3] === n || LADDER.has(n)) s.used[n] = true;
    }
    if (pick) { s.since = 0; s.pick = pick; s.pickAt = s.n; if (STEPS[3] === pick || LADDER.has(pick)) s.played[pick] = true; }
    return pick;
  }

  function answer({ right, putRight = false, run = null } = {}) {
    tick();
    s.since += 1; s.n += 1;
    if (!right) { s.streak = 0; save(); return null; }
    s.streak += 1;
    const c = [];
    const key = run ?? `default-${s.run}`;   // no run named: one default run until the class ends
    if (putRight && !s.runs[key]) { c.push('fixed'); s.runs[key] = true; }
    const step = STEPS[s.streak];
    if (step && !s.used[step]) c.push(step);
    const pick = choose(c);
    save();
    return pick;
  }
  // a milestone after an answer: on the answer that just played a cutout, only a stronger one plays (it
  // takes over); otherwise it always plays. playing false: that cutout is already over (a tap came between),
  // so they never meet and this one plays.
  function milestone(name, playing = true) {
    if (!name) return null;
    if (playing && s.pickAt === s.n && s.pick && PRIORITY.indexOf(s.pick) <= PRIORITY.indexOf(name)) { reason = 'stronger'; return null; }
    s.since = 0; s.pick = name; s.pickAt = s.n; reason = null;
    return name;
  }
  function retryMiss() { tick(); reason = null; const pick = s.since >= COOL ? 'another' : null; if (pick) { s.since = 0; s.pick = pick; s.pickAt = s.n; } else reason = 'cool-down'; save(); return pick; }
  function classEnd({ solid = false, track = false, playing = true } = {}) { tick(); const pick = milestone(solid ? 'done' : track ? 'track' : null, playing); s.run += 1; save(); return pick; }
  function mock({ got = 0, need = Infinity } = {}) { tick(); const pick = milestone(got >= need ? 'pass' : null); save(); return pick; }

  return { answer, retryMiss, classEnd, mock, get reason() { return reason; }, get state() { return { ...s, used: { ...s.used }, runs: { ...s.runs }, played: { ...s.played } }; } };
}
