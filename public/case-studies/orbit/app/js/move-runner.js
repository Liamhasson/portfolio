// Plays Orbit's moves (js/moves.js) on a page, frame by frame: the character page's Moves row.
//
//   const runner = createMoveRunner({ show, spotOf, unit, reduce });
//   runner.play('jumpIn')   resolves true when the move finished, false when a newer one took over
//   runner.refit()          his spot changed (a mood needs more room): a glide there, never a snap
//   runner.settle()         put him on his spot (a resize), unless a move is running
//
// show(place) draws him; spotOf('home' | 'down') is his spot now, read again every frame, so a move
// always lands where he belongs even if the spot changed mid-air; unit() the screen's short side.
// A move that starts while he is somewhere else (a move was interrupted) first glides him onto his
// spot, so nothing ever snaps or teleports, and a jump never starts already big.
import { jumpAt, closerAt, JUMP_MS, CLOSER } from './moves.js';
import { createTraveller } from './place.js';
import { planMove } from './character.js';

export function createMoveRunner({
  show, spotOf, unit, reduce = false,
  raf = cb => requestAnimationFrame(cb), clock = () => performance.now(),
}) {
  let where = 'home', now = null, moving = 0, runs = 0;   // moving: the running move's number, 0 at rest
  const put = p => { now = { x: p.x, y: p.y, scale: p.scale }; show(now); };
  const onSpot = w => now && Math.hypot(now.x - spotOf(w).x, now.y - spotOf(w).y) < 0.5 && Math.abs(now.scale - spotOf(w).scale) < 1e-4;

  // u from 0 to 1 over ms, counted from the first frame (never below 0)
  const frames = (run, ms, at) => new Promise(done => {
    let t0 = null;
    const step = t => {
      if (run !== moving) return done(false);               // another move took over
      if (t0 === null) t0 = t;
      const u = Math.min(1, Math.max(0, (t - t0) / ms));
      at(u);
      if (u < 1) raf(step); else done(true);
    };
    raf(step);
  });

  // the app's own travel between pages: a spring (js/place.js), no jump, aimed again every frame
  const glide = (run, to) => new Promise(done => {
    const U = unit(), px = p => ({ x: p.x, y: p.y, s: p.scale * U });
    const tr = createTraveller(px(now));
    let last = null;
    const step = t => {
      if (run !== moving) return done(false);
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, (t - last) / 1000));
      last = t;
      tr.aim(px(to()));
      const c = dt > 0 ? tr.step(dt) : tr.cur;
      put({ x: c.x, y: c.y, scale: c.s / U });
      if (dt === 0 || tr.moving) raf(step); else done(true);
    };
    raf(step);
  });

  async function play(id) {
    const run = moving = ++runs;
    const steps = planMove(id, where);
    if (!steps.length) { moving = 0; return true; }
    // interrupted earlier: back onto his spot first (a glide already starts from wherever he is)
    if (!reduce && now && steps[0].kind !== 'glide' && !onSpot(where)) steps.unshift({ kind: 'glide', to: where });
    for (const st of steps) {
      let ok = true;
      if (reduce) {
        if (st.to) where = st.to;                           // reduced motion: he is simply there
        put(spotOf(where));
      } else if (st.kind === 'closer') {
        ok = await frames(run, CLOSER.ms, u => put(closerAt(u, spotOf(where))));
      } else if (st.kind === 'jump') {
        const from = { ...now };
        ok = await frames(run, JUMP_MS, u => put(jumpAt(u, from, spotOf(st.to), unit())));
        if (ok) where = st.to;
      } else {
        ok = await glide(run, () => spotOf(st.to));
        if (ok) where = st.to;
      }
      if (!ok) return false;
    }
    if (run !== moving) return false;
    moving = 0;
    put(spotOf(where));
    return true;
  }

  function refit() {
    if (moving) return;                                     // a running move reads his spot every frame
    if (where === 'down' && !reduce && now) {
      const run = moving = ++runs;
      glide(run, () => spotOf('down')).then(() => { if (moving === run) moving = 0; });
    } else put(spotOf(where));
  }

  function settle() { if (!moving) put(spotOf(where)); }

  return {
    play, refit, settle,
    get where() { return where; },
    get moving() { return moving !== 0; },
    get now() { return now; },
  };
}
