// The motion bank's picker (Orbit's world, 27 Nov 2026): a moment has a few variations, and the same one
// never plays twice in a row, so nothing feels canned (Liam: "a bank of movements and reactions that
// would not make it too expected"). A rare variation can come up now and then, never twice running.
//
//   const bank = createBank(['settle', 'twirl', 'wobble'], { rare: ['flip'], rareChance: 0.08 });
//   bank.pick()   the next variation;  bank.last   the one picked last
export function createBank(items, { random = Math.random, rare = [], rareChance = 0 } = {}) {
  let last = null;
  return {
    pick() {
      if (rare.length && !rare.includes(last) && random() < rareChance) { last = rare[Math.floor(random() * rare.length) % rare.length]; return last; }
      const options = items.length > 1 ? items.filter(x => x !== last) : items;
      last = options[Math.floor(random() * options.length) % options.length];
      return last;
    },
    // a version chosen from outside (the lab forcing one): remembered, so the next pick isn't it again
    note(id) { last = id; },
    get last() { return last; },
  };
}
