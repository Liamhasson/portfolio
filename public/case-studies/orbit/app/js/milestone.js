// The milestones (Liam, 18 Nov 2026): rarely, and only when they mean something: a class turns solid
// (finished with nothing left to put right) or the path to the test is back on track. Since 29 Nov 2026 they
// play as cutouts (Class done!, Back on track!: js/cutouts.js, js/cutout-moments.js), not the wave.

// Which milestone, if any, a class end is: 'solid' when the class is finished with nothing left to put
// right (first time, or after "Correct your mistakes"); 'track' when the path went from behind to on
// track. Solid wins if both (one wave, never two). Pure, for the tests.
export function milestoneOf({ finished = false, openLeft = 0, pathBefore = null, pathAfter = null } = {}) {
  if (finished && openLeft === 0) return 'solid';
  if (pathBefore === 'behind' && pathAfter === 'on-track') return 'track';
  return null;
}
