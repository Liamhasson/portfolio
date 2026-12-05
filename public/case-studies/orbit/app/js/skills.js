// Practice for you (Liam, 19–22 Nov 2026; the lab mock is mock/practice-for-you.html): a short set built
// from her trickiest skills right now. Every answer moves a skill, and the next question is picked again
// from where she is, so the set changes as she practises. Pure: no DOM, no storage (state.js keeps the
// strengths), so every rule here has a Node test (tests/practice.test.js).
//
// Skills are finer than classes: what a question checks. Each question of a built class has one
// (QUESTIONS). Life in the UK's skills are the class's five moments, named with the board's own captions.
//
// Strength: 0 to 4 in half steps, shown as four bars and a word (Still tricky, Getting there, Got it).
// Never a percentage, never a predicted score. It grades the skill, never her.
// - Before she has answered anything on a skill: from the level she gave its subject in onboarding.
// - Right first go +1, wrong first go −1, right after a wrong pick +0.5 (put right on the spot).

export const SKILLS = Object.freeze([
  { id: 'solve', cls: 'sat-systems', name: 'Solve two equations' },
  { id: 'count', cls: 'sat-systems', name: 'Count the solutions' },
  { id: 'slope', cls: 'sat-slope', name: 'Find the slope' },
  { id: 'read', cls: 'sat-slope', name: 'Read the numbers in an equation' },
  { id: 'write', cls: 'sat-slope', name: 'Write the equation' },
  { id: 'turn', cls: 'sat-transitions', name: 'A turn, or the same way' },
  { id: 'cause', cls: 'sat-transitions', name: 'A result, or an example' },
  { id: 'rome-comes', cls: 'uk-history', name: 'AD 43: Rome invades' },
  { id: 'rome-leaves', cls: 'uk-history', name: 'AD 410: the army leaves' },
  { id: 'vikings', cls: 'uk-history', name: '789: Vikings raid' },
  { id: 'normans', cls: 'uk-history', name: '1066: the Normans win' },
  { id: 'magna-carta', cls: 'uk-history', name: '1215: Magna Carta' },
  { id: 'rulebook', cls: 'uk-government', name: 'No one rulebook' },
  { id: 'monarch', cls: 'uk-government', name: "The monarch doesn't rule" },
  { id: 'vote', cls: 'uk-government', name: 'Elections: at least every 5 years' },
  { id: 'government', cls: 'uk-government', name: 'The government, and the opposition' },
  { id: 'devolution', cls: 'uk-government', name: 'Since 1997: powers devolved' },
]);
export const skillById = id => SKILLS.find(s => s.id === id) || null;

// Every question of a built class: its skill, and (text) a version that stands alone when the class's
// own wording leans on the board ("Back to the bees. …"). Same facts, nothing new. skip: it can't stand
// alone without giving the answer away.
export const QUESTIONS = Object.freeze({
  'sat-systems:c1': { skill: 'solve', text: 'Which point is on the line y = 2x + 1?' },
  'sat-systems:c2': { skill: 'solve', text: 'Two lines cross at one point. What does that point tell you?' },
  'sat-systems:c3': { skill: 'count' },
  'sat-systems:c4': { skill: 'count' },
  'sat-systems:c5': { skill: 'solve', skip: true },
  'sat-systems:t1': { skill: 'solve' },
  'sat-systems:t2': { skill: 'solve' },
  'sat-systems:t3': { skill: 'count' },
  'sat-systems:t4': { skill: 'count' },
  'sat-systems:t5': { skill: 'solve' },
  'sat-slope:c1': { skill: 'slope', text: 'A line goes through (0, 1) and (3, 7). What is its slope?' },
  'sat-slope:c2': { skill: 'read', skip: true },
  'sat-slope:c3': { skill: 'read', text: 'A plumber charges C = 50 + 30h dollars for h hours. What is the $50?' },
  'sat-slope:c4': { skill: 'read', text: 'A streaming plan costs C = 12 + 9m after m months. What does each month add?' },
  'sat-slope:c5': { skill: 'write', text: 'A tank holds 200 liters and drains 5 liters a minute. Which equation gives the liters L after t minutes?' },
  'sat-slope:t1': { skill: 'slope' },
  'sat-slope:t2': { skill: 'read' },
  'sat-slope:t3': { skill: 'write' },
  'sat-slope:t4': { skill: 'read' },
  'sat-slope:t5': { skill: 'slope' },
  'sat-transitions:c1': { skill: 'turn', text: 'Which word joins two facts that point the same way?' },
  'sat-transitions:c2': { skill: 'turn' },
  'sat-transitions:c3': { skill: 'cause' },
  'sat-transitions:c4': { skill: 'cause' },
  'sat-transitions:c5': { skill: 'turn' },
  'sat-transitions:t1': { skill: 'turn' },
  'sat-transitions:t2': { skill: 'turn' },
  'sat-transitions:t3': { skill: 'cause' },
  'sat-transitions:t4': { skill: 'cause' },
  'sat-transitions:t5': { skill: 'turn' },
  'uk-history:c1': { skill: 'rome-comes', text: 'In AD 43, how much of Britain did Rome take?' },
  'uk-history:c2': { skill: 'rome-leaves', text: 'After the Roman army left in AD 410, who came to Britain?' },
  'uk-history:c3': { skill: 'vikings', text: 'What did the Viking raids push the Anglo-Saxon kingdoms to do?' },
  'uk-history:c4': { skill: 'normans', text: 'What happened to King Harold at Hastings in 1066?' },
  'uk-history:c5': { skill: 'magna-carta', text: 'Who made King John accept Magna Carta?' },
  'uk-history:q1': { skill: 'rome-leaves' },
  'uk-history:q2': { skill: 'rome-leaves' },
  'uk-history:q3': { skill: 'vikings' },
  'uk-history:q4': { skill: 'normans' },
  'uk-history:q5': { skill: 'magna-carta' },
  'uk-government:c1': { skill: 'rulebook', text: "Where is the UK's constitution written down?" },
  'uk-government:c2': { skill: 'monarch', text: "In the UK, who makes the government's decisions?" },
  'uk-government:c3': { skill: 'vote', text: 'In a UK General Election, how does a candidate win a seat?' },
  'uk-government:c4': { skill: 'government', text: 'In the UK, who becomes the official opposition?' },
  'uk-government:c5': { skill: 'devolution', text: 'What did devolution, since 1997, do?' },
  'uk-government:t1': { skill: 'rulebook' },
  'uk-government:t2': { skill: 'monarch' },
  'uk-government:t3': { skill: 'vote' },
  'uk-government:t4': { skill: 'government' },
  'uk-government:t5': { skill: 'devolution' },
});
export const skillOf = qid => (QUESTIONS[qid] || {}).skill || null;

// ---------- strength ----------
export const MAX = 4;
export const clampStrength = v => Math.max(0, Math.min(MAX, Math.round(v * 2) / 2));
// from the level she gave the subject: New to me 0.5, Still tricky 1, Getting there 2, Got it 3; not
// given: 1.5 (between Still tricky and Getting there)
export const seedFor = level => (level === 0 ? 0.5 : level === 1 ? 1 : level === 2 ? 2 : level === 3 ? 3 : 1.5);
export const wordFor = s => (s < 1.5 ? 'Still tricky' : s < 3 ? 'Getting there' : 'Got it');
export const tone = s => (s < 1.5 ? 'tricky' : s < 3 ? 'there' : 'got');
// how much an answer moves its skill
export const RIGHT = 1, WRONG = -1, PUT_RIGHT = 0.5;

// ---------- the set ----------
export const SET = 5;
export const WHY = {
  trickiest: 'The trickiest one right now',
  next: 'Almost there',
  change: 'A change of skill, then back to it',
  keep: "One you've got, to keep it",
};

/**
 * The next question of a set.
 *   pool      [{ qid, skill }]: the questions she can be asked (her finished classes)
 *   strength  id -> 0..4, now (moves as she answers)
 *   open      Set of qids still tricky (asked first inside a skill)
 *   last      the skills asked so far in this set, in order
 *   picked    the qids asked so far in this set
 *   k         this question's place in the set (0-based); size: how many in the set
 *   seen      id -> a number: when the skill was last practised (lower = longer ago); ties go to it
 * Returns { skill, qid, why } or null when the pool is empty.
 *
 * The rule: the weakest skill now; never three in a row from one skill (mixing helps it stick); the last
 * of the set from a skill she's got, to keep it. Inside a skill: one she got wrong before, then one not
 * asked in this set, then the one asked longest ago. A skill whose questions were all asked in this set
 * waits, so a short skill (one question) isn't asked twice in a row.
 */
export function pickNext({ pool = [], strength = () => 1.5, open = new Set(), last = [], picked = [], k = 0, size = SET, seen = () => 0 }) {
  const all = [...new Set(pool.map(p => p.skill))];
  if (!all.length) return null;
  // a skill whose every question was already asked in this set waits (unless nothing else is left)
  const fresh = all.filter(sk => pool.some(p => p.skill === sk && !picked.includes(p.qid)));
  const skills = fresh.length ? fresh : all;
  const order = [...skills].sort((a, b) => strength(a) - strength(b) || seen(a) - seen(b) || skills.indexOf(a) - skills.indexOf(b));
  // the reason says what's true of it (usability round: "The trickiest one now" showed on skills she had right)
  let skill = order[0], why = strength(skill) < 1.5 ? WHY.trickiest : strength(skill) < 3 ? WHY.next : WHY.keep;
  const got = order.filter(s => strength(s) >= 3);
  if (k === size - 1 && got.length && size > 1) { skill = got[got.length - 1]; why = WHY.keep; }
  else {
    const two = last.length >= 2 && last[last.length - 1] === last[last.length - 2] ? last[last.length - 1] : null;
    if (two && skill === two && order.length > 1) { skill = order.find(s => s !== two); why = WHY.change; }
  }
  const qs = pool.filter(p => p.skill === skill);
  const q = qs.find(p => open.has(p.qid) && !picked.includes(p.qid))
    || qs.find(p => !picked.includes(p.qid))
    || [...qs].sort((a, b) => picked.lastIndexOf(a.qid) - picked.lastIndexOf(b.qid))[0];
  return { skill, qid: q.qid, why };
}

// the skills the next set leans on, in the order it would reach them: the two trickiest, and one she's got
export function preview({ pool = [], strength = () => 1.5, seen = () => 0 }) {
  const skills = [...new Set(pool.map(p => p.skill))];
  const order = [...skills].sort((a, b) => strength(a) - strength(b) || seen(a) - seen(b) || skills.indexOf(a) - skills.indexOf(b));
  const out = order.slice(0, 2);
  const got = order.filter(s => strength(s) >= 3 && !out.includes(s));
  if (got.length) out.push(got[got.length - 1]);
  return out;
}

// ---------- the quick check (22 Nov 2026) ----------
// When she calls a subject "Got it", a class in it starts with an offer: show me, five quick questions,
// instead of the whole class. The questions take turns across the class's skills (each skill once before
// any twice), the test's own wording first. Passing: right first go on all but one (4 of 5); then the
// class is marked done. What got her goes into practice like any miss.
export const CHECK = 5;
export function checkList(pool = [], size = CHECK) {
  const bySkill = new Map();
  // the mock test's questions (t1…) stand alone best, so they come first inside each skill
  const rank = p => (/:t\d+$/.test(p.qid) ? 0 : 1);
  for (const p of [...pool].sort((a, b) => rank(a) - rank(b))) {
    if (!bySkill.has(p.skill)) bySkill.set(p.skill, []);
    bySkill.get(p.skill).push(p);
  }
  const out = [], lists = [...bySkill.values()];
  for (let round = 0; out.length < size && lists.some(l => l.length > round); round++)
    for (const l of lists) if (l[round] && out.length < size) out.push(l[round]);
  return out;
}
export const checkPassed = (rightFirst, size) => size > 0 && rightFirst >= size - 1;
