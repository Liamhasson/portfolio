// The class brain (SPEC-CLASS §4, §4.1). Pure logic, no page: it takes the lesson data and the
// learner's taps (start, next, answer) and says what happens now, as one "step":
//
//   { id, kind, mood, says, draw, redraw, view, question, effect, wait, beat, mistakes }
//
//   kind      'beat' (he draws, then waits for Next) · 'ask' (bubbles) · 'say' (a line, then Next) · 'end'
//   mood      Orbit's mood for this step (one of his round-1 moods)
//   says      his lines, in order. Empty = he's quiet.
//   draw      a new sketch for the board: { id, art, note, ring, pace } or null
//   redraw    an old sketch drawn over again: { id, emphasis } or null
//   view      which sketch the view glides to
//   question  { choices: [{ id, label, right, struck, match }] } or null. Struck = picked wrong before.
//   effect    'hop' (a small hop and happy eyes) or null
//   wait      'next' · 'answer' · 'end'
//   beat      the beat number she is on (for the lab)
//   mistakes  wrong answers in a row on the hard question (for the lab; never shown to her)
//   then      only on the last-resort beat 7: 'sayback' (she says it back before he's happy)
//
// Go deeper (lesson.deeper): once the core class is done (the explain-back, or "Say it back"), he
// offers the test version. opts.offer (true, false, or a function read at that moment: the lab's
// switch) turns the offer off; then she can still go deeper from "Again?" with deeper().
//
// Round 2 (any lesson, e.g. lessons/uk-history.js):
// - A class can open on a question: if lesson.order starts with a question id (the guess), start()
//   asks it instead of drawing.
// - A question in lesson.questions[id] that sits in lesson.order gets one refute-then-retry step:
//   right moves on. Wrong the first time: the board goes back to the sketch that taught it (q.lookBack);
//   he says it plainly (choice.no), refutes the belief behind it (choice.refute, else q.refute) and says
//   the lesson again (q.lookAgain); after Next he asks again with that pick struck (dimmed). Wrong the
//   second time: the same fact another way (q.analogy), then a third try. Wrong the third time: he
//   gives the answer (q.answer), and Next moves on. Each wrong pick is struck, so it can't loop.
//
// There is no score and no timer in here, and no path that can loop: every question either moves
// on after one answer or loses a wrong bubble each time.
import { LINES } from './orbit.js';

// His own moments in a class (Liam, 19 Nov 2026, the Knowie persona). Each has a few versions that take
// turns (opts.turn, from the page: one more each run), so the same joke doesn't come back every time.
// - The first miss in a run: honest and calm, on her side, never fake-happy.
// - Wrong twice on one question (the analogy is a new way in): he says it's tricky and switches. Once a
//   run: after that the new way in speaks for itself (five times in one class read like a script).
// - Three right first go in a row: he's cheeky about it. Once a run, never more.
export const MOMENTS = {
  firstMiss: ["I'd have picked that one too.", 'Easy one to fall for.'],
  stuck: ['Tricky one. Another way in.', "Let's try it another way."],
  combo: ["Okay, now you're just showing off.", 'Three in a row. Should I be worried?'],
};
const turnOf = (list, turn) => list[((turn % list.length) + list.length) % list.length];

export function createKlass(lesson, { offer = true, turn = 0 } = {}) {
  const { q1, q2, order } = lesson;
  const deep = lesson.deeper || null;
  const beats = deep ? { ...lesson.beats, ...deep.beats } : lesson.beats;
  const offering = () => !!deep && !!(typeof offer === 'function' ? offer() : offer);
  let at = 'idle';            // where she is: an id from lesson.order, or a struggle step
  let step = null;
  let mistakes = 0;           // in a row, on Q2
  let struck = [];            // Q2 bubbles picked wrong so far
  let quickStruck = false;    // "Into the ground" picked on the quick win
  let explainStruck = false;  // the wrong sentence picked on the explain-back
  let lastSketch = null;      // id of the newest sketch on the board
  let guessed = null;         // her guess at the start (lesson.guess), for the callback at beat 7
  let inDeeper = false;       // in the Go deeper part
  let deeperDone = false;     // went all the way through it
  let deepStruck = [];        // Qd2 bubbles picked wrong
  let retryStruck = {};       // lesson.questions: the pick struck on its one retry, by question id
  let streak = 0;             // lesson.questions right first go, in a row
  let comboSaid = false;      // the combo line, once a run
  let missWarmed = false;     // the first-miss line, once a run
  let stuckSaid = false;      // the switch-to-another-way line, once a run

  const make = (id, kind, o) => {
    step = {
      id, kind, mood: 'explain', says: [], draw: null, redraw: null, view: lastSketch,
      question: null, effect: null, wait: kind === 'ask' ? 'answer' : kind === 'end' ? 'end' : 'next',
      beat: 0, mistakes,
      ...o,
    };
    step.says = step.says.filter(Boolean);
    step.beat = beatNumber();
    at = id;
    return step;
  };
  const beatNumber = () => {
    const b = beats[lastSketch];
    return b ? b.n : 0;
  };
  const choices = (list, struckIds = []) => list.map(c => ({ ...c, right: !!c.right, struck: struckIds.includes(c.id) }));

  // He draws one sketch and its handwritten line, then waits for Next.
  function beat(id, o = {}) {
    const b = beats[id];
    lastSketch = id;
    return make(id, 'beat', {
      says: [b.says],
      draw: { id, art: b.art, note: b.note, ring: !!b.ring, pace: b.pace || 'normal' },
      view: id,
      ...o,
    });
  }
  const ask = (id, q, { struck: struckIds = [], ...o } = {}) => make(id, 'ask', {
    mood: 'think', says: [q.text], question: { choices: choices(q.choices, struckIds), ...(q.free ? { free: true } : {}), ...(q.reveal ? { reveal: true } : {}) }, ...o,
  });

  const seq = () => (inDeeper ? deep.order : order);
  const nextOf = id => { const list = seq(); return list[list.indexOf(id) + 1]; };
  const own = id => (lesson.questions && lesson.questions[id]) || null;    // refute-then-retry questions
  // a lesson's own questions come first: lessons/uk-history.js has its own q1 and q2 (task 4)
  const question = id => own(id) || (id === 'q1' ? q1 : id === 'q2' ? q2 : id === 'guess' ? lesson.guess : deep && deep.questions[id]);
  const callback = () => (guessed && q2 && q2.callback ? q2.callback[guessed] : null);
  const sayOf = id => (inDeeper && deep.says ? deep.says[id] : null);
  const askId = (id, o = {}) => ask(id, question(id), { struck: own(id) ? retryStruck[id] || [] : id === 'q2' ? struck : id === 'qd2' ? deepStruck : retryStruck[id] || [], ...o });

  // The core class is over: he offers Go deeper, or it ends. o.says: what he says first.
  function classDone(o = {}) {
    const first = o.says || [];
    if (offering()) return ask('offer', deep.offer, { mood: 'proud', ...o, says: [...first, deep.offer.text] });
    return make('end', 'end', { mood: 'proud', ...o, says: [...first, LINES.proud] });
  }
  function deeperDoneStep(o = {}) {
    inDeeper = false; deeperDone = true;
    return make('end', 'end', { mood: 'proud', ...o, says: [...(o.says || []), deep.end] });
  }
  function enterDeeper() {
    inDeeper = true; deepStruck = [];
    return beat(deep.order[0]);
  }

  // The next thing in the class's own order, after the one she just finished.
  function advance(fromId, o) {
    const nextId = nextOf(fromId);
    if (!nextId) return inDeeper ? deeperDoneStep() : classDone();
    if (question(nextId)) return askId(nextId);
    if (sayOf(nextId)) return make(nextId, 'say', { says: [sayOf(nextId).text], view: sayOf(nextId).view });
    return beat(nextId, o);
  }
  // A short reaction, then whatever comes next, in one go ("Yep." and the next beat).
  function onward(fromId, line, o = {}) {
    const nextId = nextOf(fromId);
    if (!nextId) return inDeeper ? deeperDoneStep({ ...o, says: [line] }) : classDone({ ...o, says: [line] });
    if (question(nextId)) return askId(nextId, { ...o, says: [line, question(nextId).text] });
    if (sayOf(nextId)) return make(nextId, 'say', { ...o, says: [line, sayOf(nextId).text], view: sayOf(nextId).view });
    return beat(nextId, { ...o, says: [line, beats[nextId].says] });
  }

  function start() {
    at = 'idle'; mistakes = 0; struck = []; quickStruck = false; explainStruck = false; lastSketch = null;
    inDeeper = false; deeperDone = false; deepStruck = []; guessed = null; retryStruck = {};
    streak = 0; comboSaid = false; missWarmed = false; stuckSaid = false;
    return question(order[0]) ? askId(order[0]) : beat(order[0]);   // a class may open on a question
  }

  // The second way in, from "Again?": only at the end, and only if she hasn't been through it.
  const canGoDeeper = () => !!deep && !!step && step.kind === 'end' && !deeperDone;
  function deeper() {
    return canGoDeeper() ? enterDeeper() : step;
  }

  function next() {
    if (!step || step.wait !== 'next') return step;
    if (deep && at === deep.questions.qd2.mistake.beat) {
      const q = deep.questions.qd2;                      // the trap again, the wrong pick struck
      return askId('qd2', { says: [beats[at].after, q.again] });
    }
    if (at.endsWith(':refute') || at.endsWith(':analogy')) {     // asked again, the wrong picks dimmed
      const id = at.slice(0, at.lastIndexOf(':')), q = own(id);
      return askId(id, { says: [q.text] });   // the whole question again: a short "again" lost the sentence (usability round)
    }
    if (at.endsWith(':look')) return advance(at.slice(0, -':look'.length));
    switch (at) {
      // asks again, the wrong picks struck. She tries again before any more help comes (§11).
      // After the willow he first names the belief and refutes it (beats.m1.after).
      case 'm1': case 'm2': return ask('q2', q2, { struck, says: [beats[at].after, q2.again] });
      case 'm3': return askQuick();                                    // still stuck: the quick win
      // got it: one short explain-back before the end. Shown it (last resort): she says it back instead.
      case 'b7': return step.then === 'sayback' ? ask('sayback', q2.sayBack) : askExplain();
      case 'recovered': return classDone();
      default: return advance(at);
    }
  }

  const no = id => (q2.quick.choices.find(c => c.id === id) || {}).no;
  const askQuick = () => ask('quick', q2.quick, {
    mood: q2.quick.mood,
    says: quickStruck ? [no('down'), q2.quick.wrong, q2.quick.text] : [LINES[q2.quick.mood], q2.quick.text],
    struck: quickStruck ? ['down'] : [],
    redraw: quickStruck ? { id: 'm3', emphasis: q2.quick.emphasis } : null,
  });

  const ex = lesson.explain || (q2 && q2.explain);   // a lesson may have no q2 (lessons/uk-history.js)
  const askExplain = () => ask('explain', ex, {
    says: explainStruck ? [ex.choices.find(c => !c.right).no, ex.wrong, ex.text] : [ex.text],
    struck: explainStruck ? ex.choices.filter(c => !c.right).map(c => c.id) : [],
  });

  function answer(choiceId) {
    if (!step || step.wait !== 'answer') return step;
    const pick = step.question.choices.find(c => c.id === choiceId && !c.struck);
    if (!pick) return step;

    // a guess before the answer (Go deeper's puzzle): either pick goes on, a wrong one said plainly first
    const g = inDeeper && question(at);
    if (g && g.guess) {
      if (pick.right) return onward(at, g.right, { effect: 'hop' });
      const nextId = nextOf(at);
      return beat(nextId, { says: [pick.no, g.wrong, beats[nextId].says] });
    }

    // refute-then-retry (lesson.questions): one retry, then the answer, then on
    const rq = !inDeeper && own(at);
    // ask first, then reveal (the lab's ask-first class, 22 Nov 2026): any pick moves on to the moment
    // that answers it. Right: his short yes. Wrong: what it isn't, and the answer. No retry: she couldn't
    // have known yet; the drawing that follows teaches it.
    if (rq && rq.reveal) {
      if (pick.right) return onward(at, rq.right, { effect: 'hop' });
      return onward(at, `${pick.no || ''} ${rq.answer || ''}`.trim(), { mood: 'explain' });
    }
    if (rq) {
      const tries = retryStruck[at] || [];
      if (pick.right) {
        if (tries.length) return onward(at, rq.recovered || rq.right, { mood: 'recovered' });
        streak++;
        const combo = streak >= 3 && !comboSaid;
        if (combo) comboSaid = true;
        return onward(at, combo ? `${rq.right} ${turnOf(MOMENTS.combo, turn)}` : rq.right, { effect: 'hop' });
      }
      streak = 0;
      // wrong once: back to the sketch that taught it, the belief refuted and the lesson said again
      if (tries.length === 0) {
        retryStruck[at] = [pick.id];
        const warm = !missWarmed;
        missWarmed = true;
        // one line (Liam, 22 Nov 2026: light text): what it isn't and why, in bold; his first-miss line, if
        // any, small under it. The board goes back to the sketch, so its caption says the lesson again.
        return make(`${at}:refute`, 'say', { mood: 'wrong', says: [`${pick.no} ${pick.refute || rq.refute || ''}`.trim(), warm ? turnOf(MOMENTS.firstMiss, turn) : null], view: rq.lookBack || lastSketch });
      }
      // wrong twice: he says it's tricky and switches to another way in (an analogy or an example), then one more try
      if (tries.length === 1 && rq.analogy) {
        retryStruck[at] = [...tries, pick.id];
        const say = stuckSaid ? null : turnOf(MOMENTS.stuck, turn);
        stuckSaid = true;
        return make(`${at}:analogy`, 'say', { mood: 'explain', says: [rq.analogy, say], view: rq.lookBack || lastSketch });
      }
      return make(`${at}:look`, 'say', { mood: 'wrong', says: [rq.answer], view: rq.lookBack || lastSketch });
    }

    switch (at) {
      case 'guess':                                    // no verdict: the class will answer it
        guessed = pick.id;
        return onward('guess', lesson.guess.after);

      case 'q1':
        if (pick.right) return advance('q1', { says: [q1.right, beats.b6.says], effect: 'hop' });
        // wrong is said plainly first ("Not food from the soil."), then the help
        return make('q1:look', 'say', { mood: 'wrong', says: [pick.no, q1.wrong], view: q1.lookBack });

      case 'q2': {
        if (pick.right) {
          return mistakes === 0
            ? beat('b7', { says: [q2.firstTry, callback()], effect: 'hop' })
            : beat('b7', { mood: 'recovered', says: [LINES.recovered, callback()] });
        }
        struck = [...struck, pick.id];
        mistakes++;
        const m = q2.mistakes[Math.min(mistakes, q2.mistakes.length) - 1];
        return beat(m.beat, { mood: m.mood, says: [pick.no, LINES[m.mood], q2.extra[pick.id]] });
      }

      case 'quick':
        if (pick.right) return ask('back', q2.back, { mood: q2.back.mood, effect: 'hop' });
        quickStruck = true;
        return askQuick();

      case 'back':
        if (pick.right) return beat('b7', { mood: 'recovered', says: [LINES.recovered, callback()] });
        // he doesn't loop: he shows it, then she says it back
        return beat('b7', { mood: 'wrong', says: [pick.no, q2.back.wrong], then: 'sayback' });

      case 'sayback':
        return make('recovered', 'say', { mood: 'recovered', says: [LINES.recovered] });

      case 'explain':
        if (pick.right) return classDone({ says: [ex.right], effect: 'hop' });
        explainStruck = true;
        return askExplain();

      // ---------- Go deeper ----------
      case 'offer':
        return pick.id === 'deeper' ? enterDeeper() : make('end', 'end', { mood: 'proud', says: [LINES.proud] });

      case 'qd1': case 'qd3': {
        const q = deep.questions[at];
        if (pick.right) return onward(at, q.right, { effect: 'hop' });
        // like Q1: said plainly, the view goes back to the sketch that answers it, then on
        return make(`${at}:look`, 'say', { mood: 'wrong', says: [pick.no, q.wrong], view: q.lookBack });
      }

      case 'qd2': {
        const q = deep.questions.qd2;
        if (pick.right) return deepStruck.length ? onward('qd2', q.recovered, { mood: 'recovered' }) : onward('qd2', q.firstTry, { effect: 'hop' });
        deepStruck = [...deepStruck, pick.id];
        return beat(q.mistake.beat, { mood: q.mistake.mood, says: [pick.no, q.mistake.says] });
      }
    }
    return step;
  }

  return {
    start, next, answer, deeper,
    get step() { return step; },
    get done() { return !!step && step.kind === 'end'; },
    get canGoDeeper() { return canGoDeeper(); },
    get wentDeeper() { return deeperDone; },
  };
}

// ---------- the mock test ----------
// The lesson's test, plus the Go deeper question if she went deeper. The blurb says how many.
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
export function mockTest(lesson, { deeper = false } = {}) {
  const t = lesson.after.test;
  const questions = [...t.questions, ...(deeper && lesson.deeper && lesson.deeper.tests ? lesson.deeper.tests : [])];
  const n = questions.length;
  return {
    ...t, questions,
    seconds: Math.round((t.seconds * n) / t.questions.length),      // the same time per question
    blurb: t.blurb.replace('{n}', COUNT[n] || String(n)),
  };
}

// ---------- the lab's "jump to" ----------
// The shortest list of taps ('next' or an answer id) that leads from the start to a step.
// Wrong answers are tried in the order the bubbles are shown. null if there's no such step.
// 'deeper' is the "Again?" screen's way into Go deeper (deeper()); it is used when the offer is off.
export function routeTo(lesson, targetId, { maxTaps = 40, offer = true } = {}) {
  let k = null;
  const replay = events => {
    k = createKlass(lesson, { offer });
    let s = k.start();
    for (const e of events) s = e === 'next' ? k.next() : e === 'deeper' && k.canGoDeeper ? k.deeper() : k.answer(e);
    return s;
  };
  let frontier = [[]];
  const seen = new Set();
  for (let depth = 0; depth <= maxTaps && frontier.length; depth++) {
    const nextFrontier = [];
    for (const events of frontier) {
      const s = replay(events);
      if (s.id === targetId) return events;
      const sig = `${s.id}|${s.mistakes}|${s.question ? s.question.choices.map(c => +c.struck).join('') : ''}|${s.then || ''}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      if (s.wait === 'end') { if (k.canGoDeeper) nextFrontier.push([...events, 'deeper']); continue; }
      if (s.wait === 'next') nextFrontier.push([...events, 'next']);
      else for (const c of s.question.choices) if (!c.struck) nextFrontier.push([...events, c.id]);
    }
    frontier = nextFrontier;
  }
  return null;
}

// ---------- typed text ----------
const words = text => String(text ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const hasPhrase = (hay, phrase) => ` ${hay} `.includes(` ${words(phrase)} `);

// Negation. words() turns "wasn't" into "wasn t", so a stem followed by a lone "t" is glued back
// into one word first. That keeps the window an honest 3 words: "wasn't" counts as one, like "not".
const NEG = new Set(['not', 'no', 'never', 'nor', 'neither', 'without', 'cannot']);
const NEG_STEM = new Set(['isn', 'wasn', 'weren', 'didn', 'doesn', 'don', 'can', 'couldn', 'won', 'wouldn', 'aren', 'hasn', 'haven', 'hadn', 'shouldn', 'mustn']);
const NEG_WINDOW = 3;
function tokens(text) {
  const out = [];
  for (const w of words(text).split(' ')) {
    if (w === 't' && NEG_STEM.has(out[out.length - 1])) out[out.length - 1] += 't';
    else if (w) out.push(w);
  }
  return out;
}
const isNeg = w => NEG.has(w) || (w.endsWith('nt') && NEG_STEM.has(w.slice(0, -1)));
// True when the phrase appears at least once with no negation word in the 3 words before it.
function saysPhrase(toks, phrase) {
  const p = tokens(phrase);
  if (!p.length) return false;
  for (let i = 0; i + p.length <= toks.length; i++) {
    if (p.some((w, j) => toks[i + j] !== w)) continue;
    if (!toks.slice(Math.max(0, i - NEG_WINDOW), i).some(isNeg)) return true;
  }
  return false;
}

// A typed answer counts when it clearly matches exactly one bubble that's still open, and isn't
// negated ("the king was not under the law" is no hit). Else null: Orbit then asks for a tap.
export function matchChoice(text, choices) {
  const toks = tokens(text);
  if (!toks.length) return null;
  const hits = choices.filter(c => !c.struck && [c.label, ...(c.match || [])].some(m => saysPhrase(toks, m)));
  return hits.length === 1 ? hits[0].id : null;
}

// Is what she typed about this class at all? (whole words only)
export function aboutTopic(text, topicWords) {
  const hay = words(text);
  return !!hay && topicWords.some(w => hasPhrase(hay, w));
}

// Typed during a beat: is it a plain "go on"?
const MOVE_ON = ['next', 'ok', 'okay', 'k', 'go', 'go on', 'yes', 'yep', 'yeah', 'continue', 'got it', 'more'];
export function isMoveOn(text) {
  return MOVE_ON.includes(words(text));
}
