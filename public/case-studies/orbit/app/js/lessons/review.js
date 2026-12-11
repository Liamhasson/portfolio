// "Try them" on home: the questions she got wrong, back on the board at their sketch (spec §8, fix 4).
// Pure: it turns a lesson and a list of due ids ('uk-history:q2', ...) into a small lesson that
// js/klass.js runs as it is: one beat per sketch (drawn again, in timeline order), then the questions
// that sketch answers, each with the same refute-then-retry step as in the class.
//
// Ids: the beats and questions keep their ids, so flow.js saves answers under the same
// `${lesson.id}:${questionId}` keys. Unknown ids (a question removed from the lesson) are skipped.
//
// Mock test questions (19 Nov 2026): a mistake on the mock test is saved like a class one. Most are also
// in lesson.questions (the history class's q1–q5). The ones that are only in the test (the SAT's t1–t5:
// text, choices, lookAgain) are filled in from what they have: "Not (7, 3)." for a wrong pick, the
// lookAgain line as the lesson said again, and "It's (3, 7)." with it as the answer. No new facts.

const testQs = lesson => (lesson && lesson.after && lesson.after.test && Array.isArray(lesson.after.test.questions)
  ? lesson.after.test.questions.filter(q => q && q.id) : []);

export function fromTest(q) {
  const right = q.choices.find(c => c.right);
  return {
    ...q,
    again: q.again || q.text,
    choices: q.choices.map(c => (c.right || c.no ? { ...c } : { ...c, no: `Not ${c.label}.` })),
    right: q.right || (q.lookAgain ? `Yes. ${q.lookAgain}` : 'Yes.'),
    recovered: q.recovered || 'There it is.',
    answer: q.answer || `It's ${right ? right.label : ''}. ${q.lookAgain || ''}`.trim(),
  };
}

// every question a saved id can point at: the class's own first, then the test's that aren't in it
export function allQuestions(lesson) {
  const own = (lesson && lesson.questions) || {};
  const out = { ...own };
  for (const q of testQs(lesson)) if (!out[q.id]) out[q.id] = fromTest(q);
  return out;
}

export function reviewLesson(lesson, dueIds) {
  const prefix = `${lesson.id}:`;
  const qs = allQuestions(lesson);
  const wanted = new Set(dueIds.filter(q => typeof q === 'string' && q.startsWith(prefix)).map(q => q.slice(prefix.length)));
  const ids = Object.keys(qs).filter(id => wanted.has(id));             // the lesson's own order
  if (!ids.length) return null;
  const sketchOrder = lesson.order.filter(id => lesson.beats[id]);
  const byBeat = new Map();
  for (const id of ids) {
    const b = qs[id].lookBack && lesson.beats[qs[id].lookBack] ? qs[id].lookBack : sketchOrder[0];
    if (!byBeat.has(b)) byBeat.set(b, []);
    byBeat.get(b).push(id);
  }
  const order = [], beats = {};
  for (const b of sketchOrder) {
    if (!byBeat.has(b)) continue;
    const src = lesson.beats[b];
    // the same drawing, with a cue for its note and a short line. Neither gives the answer away,
    // so she pulls it back herself (retrieval), not re-reads it.
    beats[b] = { ...src, note: src.cue || src.note, says: src.recap || src.says, ring: false };
    order.push(b, ...byBeat.get(b));
  }
  return {
    id: lesson.id,
    title: lesson.title,
    review: true,
    order,
    beats,
    questions: Object.fromEntries(ids.map(id => [id, qs[id]])),
    count: ids.length,
  };
}
