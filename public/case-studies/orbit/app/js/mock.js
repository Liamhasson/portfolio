// Marking the real-format mock (Lab 2, 27 Nov 2026). Facts only: how many, out of how many, and the
// real test's pass mark; never a prediction.
//
//   markOf(question, picks)   true when the picked choice ids are exactly its right answers
//   resultOf(mock, picks)     { got, total, need, missed, unanswered }: picks[i] is question i's ids
//                             (undefined or [] when she never answered it); missed holds every question
//                             not right (unanswered ones too), as indexes; need rounds up (18 of 24)

export function markOf(q, picks) {
  const right = q.choices.filter(c => c.right).map(c => c.id).sort();
  const got = [...new Set(picks || [])].sort();
  return (picks || []).length === got.length && got.length === right.length && got.every((id, i) => id === right[i]);
}

export function resultOf(mock, picks = []) {
  const total = mock.questions.length, missed = [], unanswered = [];
  mock.questions.forEach((q, i) => {
    const p = picks[i];
    if (!p || !p.length) unanswered.push(i);
    if (!markOf(q, p)) missed.push(i);
  });
  return { got: total - missed.length, total, need: Math.ceil(mock.pass * total - 1e-9), missed, unanswered };
}
