// Which cutout the app plays (docs/superpowers/plans/2026-11-29-cutouts-into-the-app.md): the app tells it
// each answer and each class end; the rules (js/cutout-rules.js) decide; what they pick is played.
//
//   const moments = createMoments({ rules, play });
//   moments.answer({ right, first, wasDue, run })  → the cutout that plays, or null
//     first:  her first answer to this question (as her score counts it); a retry never counts
//     wasDue: the question was in "What tripped you up" just before this answer (right: You got it!)
//     run:    the class, review, round two or Practice set it belongs to (You got it plays once per run)
//   moments.classEnd(kind, { playing })  kind: milestoneOf's 'solid' | 'track' | null → 'done' | 'track' | null
//     playing: a cutout is still on screen (then a stronger one from her last answer keeps it; once it's
//     over, a tap came between them and the class end plays)
//   Run names are made new for each page load, so a reload in a sitting never finds its runs used up.
//
// Try another way (step 5, it hands over to Show me) and Past the pass mark (step 6, the mock) aren't
// played in the app yet; both play in the lab.
export function createMoments({ rules, play, load = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` }) {
  const go = name => { if (name) play(name); return name || null; };
  return {
    answer({ right = false, first = true, wasDue = false, run = null } = {}) {
      if (!first) return null;
      return go(rules.answer({ right: !!right, putRight: !!(right && wasDue), run: run == null ? null : `${load}:${run}` }));
    },
    classEnd(kind, { playing = true } = {}) {
      if (kind !== 'solid' && kind !== 'track') return null;
      return go(rules.classEnd({ solid: kind === 'solid', track: kind === 'track', playing }));
    },
  };
}
