// Plays the Ring (Orbit's world, step 2) on a page: the tabs' panels on the inside of a ring round her.
// js/ring.js has the maths.
//
//   const ring = createRing({ panels, orbit, spotOf, onArrive, reduce, slow, start });
//   ring.go(i)        turn to panel i (re-aims a turn already going; Orbit hops there)
//   ring.current / ring.active / ring.relayout() / ring.destroy()
//
// panels: the panel elements, in a stage with transform-style: preserve-3d (pass it as stage and the
// player sets its perspective). At rest the current one has no transform at all (sharp text) and is the
// only one drawn, touched or read out; mid-turn the one coming in swings round her from the side.
// orbit.setPlace(p) draws him (and orbit.pose, if there, carries his jump's lean, turn, squash and gaze);
// spotOf(i) is his spot on panel i ({x, y, scale}); onArrive(i) when a turn comes to rest; onLanding(style)
// when he has landed (a different way each time: js/ring.js LANDINGS, picked by js/bank.js). A tap during a turn hurries it. Reduced motion: no turn and no peeking, the new
// panel is simply there.
import { ringLayout, panelPose, settleRing, stepRing, hopAt, blendPose, HOP_MS, RING, LANDINGS } from './ring.js';
import { createBank } from './bank.js';

export function createRing({ panels, stage = null, orbit = null, spotOf = () => null, onArrive = () => {}, onLanding = () => {}, reduce = false, slow = 1, start = 0, random = Math.random }) {
  const landings = createBank(LANDINGS, { random });
  const view = () => ({ w: innerWidth, h: innerHeight });
  let lay = ringLayout(panels.length, view());
  const deep = () => { if (stage) stage.style.perspective = `${Math.round(lay.P)}px`; };   // the camera's distance, from the layout
  deep();
  let st = settleRing(lay.angles[start]), target = start, current = start, raf = 0, last = null, hurry = false;
  let hop = null, place = spotOf(start);

  const wasLive = panels.map(() => null);
  function draw() {
    panels.forEach((p, i) => {
      const pose = panelPose(i, st.phi, lay);
      const show = reduce ? i === current : pose.visible;
      p.style.visibility = show ? 'visible' : 'hidden';
      p.style.transform = reduce ? 'none' : pose.transform;
      // the panel she's going to is live the moment the turn rests; written only when it changes, so a
      // screen reader isn't told about every frame
      const live = st.rest && i === target;
      if (wasLive[i] === live) return;
      wasLive[i] = live;
      p.inert = !live;
      if (live) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true');
    });
  }

  function frame(now) {
    raf = 0;
    const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000) / slow;
    last = now;
    const o = hurry ? { ...RING, omega: RING.omega * 2.4 } : RING;
    if (dt > 0) st = stepRing(st, lay.angles[target], dt, lay, o);
    if (hop) {
      hop.t += dt * 1000 * (hurry ? 2.4 : 1);
      const u = Math.min(1, hop.t / hop.ms);
      const h = hopAt(u, hop.from, hop.to, hop.dir, Math.min(innerWidth, innerHeight), hop);
      place = h.place;
      // re-aimed mid-jump: his pose carries on from where it was over the new jump's first fifth
      const w = hop.fromPose ? Math.min(1, u / 0.2) : 1;
      if (orbit) { orbit.setPlace(place); wear(w < 1 ? blendPose(hop.fromPose, h.pose, w * w * (3 - 2 * w)) : h.pose); }
      if (u >= 1) { hop = null; onLanding(lastStyle); }
    }
    draw();
    if (st.rest && !hop) return land();
    raf = requestAnimationFrame(frame);
  }

  // his pose while he jumps: only what the jump sets, and all of it back to rest when he lands
  let worn = null;
  function wear(p) { worn = p; const pose = orbit && orbit.pose; if (!pose) return; pose.lean = p.lean; pose.turn = p.turn; pose.squash = p.squash; pose.look = p.look; }
  let lastStyle = null;
  function land() {
    current = target; hurry = false; last = null;
    document.removeEventListener('pointerdown', onTap, true);
    draw();
    if (orbit) { place = spotOf(current); orbit.setPlace(place); }
    onArrive(current);
  }
  // a tap anywhere hurries a turn, except on a tab: that press re-aims it (hurrying it too would snap)
  function onTap(e) { if (!raf) return; const t = e && e.target; if (t && t.closest && t.closest('[role="tab"]')) return; hurry = true; }

  function go(i) {
    if (i < 0 || i >= panels.length) return;
    if (i === target && (raf || i === current)) return;
    const from = target;
    target = i;
    if (reduce) { st = settleRing(lay.angles[i]); current = i; draw(); if (orbit) { place = spotOf(i); orbit.setPlace(place); } onArrive(i); return; }
    // he hops from wherever he is now (mid-hop too) toward the panel coming in
    lastStyle = landings.pick();
    hop = { t: 0, ms: HOP_MS * (0.92 + 0.16 * random()), size: random(), style: lastStyle, from: place || spotOf(from), to: spotOf(i), dir: Math.sign(lay.angles[i] - st.phi) || 1, fromPose: hop && worn ? { ...worn } : null };
    if (!raf) { st = { ...st, rest: false }; document.addEventListener('pointerdown', onTap, true); raf = requestAnimationFrame(frame); }
  }

  // the screen changed size: the arc is laid out again, and she stays where she is
  function relayout() {
    lay = ringLayout(panels.length, view()); deep();
    if (hop) hop.to = spotOf(target);                       // turned mid-hop: he lands on the new spot
    if (!raf) { st = settleRing(lay.angles[current]); draw(); }
  }
  // stops for good (the lab makes a new ring when a switch changes)
  function destroy() { if (raf) cancelAnimationFrame(raf); raf = 0; if (hop) wear({ lean: 0, turn: 0, squash: 0, look: null }); hop = null; document.removeEventListener('pointerdown', onTap, true); }

  draw();
  return {
    go, relayout, destroy,
    get current() { return current; },
    get target() { return target; },
    get active() { return !!raf; },
  };
}
