// Touch gestures (SPEC §5): long-press charge, flick a sphere, stroke, gaze on touch.
// install() takes touch input over from the v4 handlers (orbit.ownTouch()); mouse and pen keep v4.
// The decisions live in the pure functions below so they can be tested without a browser.

// ---------- numbers (SPEC §5, §7; starting points, tuned on the phone) ----------
export const T = Object.freeze({
  TAP_MAX_S: 0.22,        // still and lifted before this: tap. Held still past it: charge
  FULL_CHARGE_S: 1.2,     // full charge
  MOVE_PX: 10,            // moved more than this: stroke or follow
  CROUCH_S: 0.12,         // the jump's own crouch, played the moment a finger lands
  CROUCH_SQUASH: 0.13,    // pose.squash that matches the jump's crouch pose
  MAX_SQUASH: 0.25,       // squash at a full charge
  MAX_HEIGHT: 2,          // jump height at a full charge (1 = today's tap jump)
  REDUCED_MAX_HEIGHT: 1.4,
  SLOW_PX_S: 600,         // stroke under this: happy
  FAST_PX_S: 1200,        // stroke over this: spin once
  VERY_FAST_PX_S: 2400,   // stroke over this: spin twice
  GRAB_PX: 28,            // sphere grab radius
  EDGE_PX: 24,            // left and right edges left to iOS
  HOME_BAR_MIN_PX: 24,    // bottom zone left to iOS, at least this (or the safe-area inset)
  HAPPY_HOLD_S: 1.2,      // happy face holds this long after the finger leaves
  LOOK_HOLD_S: 1.2,       // gaze and dodge stay on the last touch point this long (v4: 1.2 s)
  HEAD_HIT: 1.15,         // "on his head": within this × R (ears included)
  NEAR: 2.5,              // "on or near him" for a charge: within this × R
  PET_NEAR: 1.5,          // a slow stroke pets him while the finger is within this × R
  GAZE_NEAR: 4.6,         // Gaze on touch off: v4 rule, he only looks at a finger this close
  THROW_MAX_S: 6,         // throw speed cap, in stage sizes per second
  GATHER_GAP: 0.12,       // full charge: spheres hug his head this far (× R) outside its edge
  KICK_ACCEL: 20,         // release: outward push, stage sizes per s², for KICK_S
  KICK_S: 0.08,
  KICK_REDUCED: 0.4,      // reduced motion: smaller bounce
});

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

// ---------- pure decisions ----------

// Touches that start here belong to iOS (back/forward swipe, home bar).
export function inEdgeZone(x, y, w, h, bottomInset = 0) {
  const bottom = Math.max(T.HOME_BAR_MIN_PX, bottomInset || 0);
  return x < T.EDGE_PX || x > w - T.EDGE_PX || y > h - bottom;
}

// Nearest visible sphere within the grab radius, never when the finger is on his head. -1 if none.
export function findGrabSphere(x, y, list, head, radius = T.GRAB_PX) {
  if (Math.hypot(x - head.hx, y - head.hy) < head.R * T.HEAD_HIT) return -1;
  let best = -1, bestD = radius;
  for (const p of list) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d <= bestD) { best = p.i; bestD = d; }
  }
  return best;
}

// 0 at the tap limit, 1 at a full charge.
export function chargeAmount(heldS) {
  return clamp((heldS - T.TAP_MAX_S) / (T.FULL_CHARGE_S - T.TAP_MAX_S), 0, 1);
}

// pose.squash while a finger is down: the crouch, then (charging) a smooth build to MAX_SQUASH.
// The build starts at the end of the crouch, so a short hold eases into it without a step.
export function pressSquash(heldS, charging = true) {
  const crouch = T.CROUCH_SQUASH * smooth(heldS / T.CROUCH_S);
  if (!charging || heldS <= T.CROUCH_S) return crouch;
  const k = smooth((heldS - T.CROUCH_S) / (T.FULL_CHARGE_S - T.CROUCH_S));
  return T.CROUCH_SQUASH + (T.MAX_SQUASH - T.CROUCH_SQUASH) * k;
}

export function jumpHeight(amount, reduce = false) {
  const top = reduce ? T.REDUCED_MAX_HEIGHT : T.MAX_HEIGHT;
  return 1 + (top - 1) * clamp(amount, 0, 1);
}

export function strokeKind(speed) {
  if (speed < T.SLOW_PX_S) return 'slow';
  if (speed > T.FAST_PX_S) return 'fast';
  return 'between';
}

export function spinTurns(speed, reduce = false) {
  if (speed > T.VERY_FAST_PX_S) return reduce ? 1 : 2;
  if (speed > T.FAST_PX_S) return 1;
  return 0;
}

// Head turn during a stroke spin. u: 0..1 through the jump's air time. Eased like the v4 turn-around.
export function spinAngle(u, turns, dir) {
  return dir * turns * 2 * Math.PI * smooth(u);
}

export function segmentHitsCircle(ax, ay, bx, by, cx, cy, r) {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  const u = L2 > 0 ? clamp(((cx - ax) * dx + (cy - ay) * dy) / L2, 0, 1) : 0;
  return Math.hypot(ax + dx * u - cx, ay + dy * u - cy) < r;
}

// Finger velocity over the last `win` seconds (always at least the last two samples).
export function windowVelocity(samples, win) {
  const n = samples.length;
  if (n < 2) return { vx: 0, vy: 0, speed: 0, span: 0 };
  const last = samples[n - 1];
  let k = n - 2;
  while (k > 0 && last.t - samples[k - 1].t <= win) k--;
  const a = samples[k], dt = last.t - a.t;
  if (!(dt > 0)) return { vx: 0, vy: 0, speed: 0, span: 0 };
  const vx = (last.x - a.x) / dt, vy = (last.y - a.y) / dt;
  return { vx, vy, speed: Math.hypot(vx, vy), span: dt };
}

export function capVelocity(vx, vy, max) {
  const sp = Math.hypot(vx, vy);
  if (sp <= max || sp === 0) return [vx, vy];
  return [vx / sp * max, vy / sp * max];
}

// Charging: a sphere's target, pulled in toward his head by k (0..1). At k = 1 it sits just outside
// his head's edge (+ its radius + a small gap), in the same direction, so it hugs him without
// overlapping. squash: pose.squash, which widens and lowers the head (scaled from its bottom).
export function gatherTarget(tx, ty, hx, hy, R, r, k, squash = 0) {
  const cy = hy + R * squash, rx = R * (1 + squash), ry = R * (1 - squash);
  const dx = tx - hx, dy = ty - cy, d = Math.hypot(dx, dy);
  if (!(k > 0) || d < 1e-6) return { x: tx, y: ty };
  const ux = dx / d, uy = dy / d;
  const edge = 1 / Math.hypot(ux / rx, uy / ry);
  const hug = edge + r + T.GATHER_GAP * R;
  const nd = d + (hug - d) * clamp(k, 0, 1);
  return { x: hx + ux * nd, y: cy + uy * nd };
}

// Release: outward push (px/s²) on a sphere at (dx, dy) from his centre, scaled with the charge.
export function kickAccel(dx, dy, amount, s, reduce = false) {
  const d = Math.hypot(dx, dy);
  if (!(amount > 0) || d < 1) return [0, 0];
  const a = s * T.KICK_ACCEL * clamp(amount, 0, 1) * (reduce ? T.KICK_REDUCED : 1);
  return [dx / d * a, dy / d * a];
}

// ---------- the touch reader (SPEC §5.2) ----------
// Reads one touch from its samples and timings. Times in seconds, positions in canvas px.
// env: { settings (read live), head() -> { hx, hy, R }, spheres() -> [{ i, x, y }] (visible ones) }
//
// down  -> { kind: 'ignore' | 'press' | 'grab', i? }
// move  -> null | { kind: 'follow' | 'stroke' | 'pet' }
// tick  -> null | { kind: 'charge' } | { kind: 'hold', near }       (call every frame)
// up    -> null | { kind: 'tap' | 'none' } | { kind: 'charge', amount }
//               | { kind: 'throw', i, vx, vy }
//               | { kind: 'stroke', speed, speedKind, turns, dir, petted }
export function createTouchReader(env, { reduce = false } = {}) {
  const S = env.settings;
  let s = null;

  const headDist = (x, y) => { const g = env.head(); return { g, d: Math.hypot(x - g.hx, y - g.hy) }; };
  function addSample(x, y, t) {
    s.samples.push({ x, y, t });
    while (s.samples.length > 2 && t - s.samples[0].t > 0.3) s.samples.shift();
  }
  // a still finger past the tap limit
  function settle() {
    const near = s.startNear;
    if (near && S.longPress) { s.mode = 'charge'; return { kind: 'charge' }; }
    s.mode = 'hold'; s.near = near;
    return { kind: 'hold', near };
  }
  function toStroke() {
    s.mode = 'stroke';
    strokeSample();
    return { kind: 'stroke' };
  }
  // tracks the fastest moment of the stroke and whether it's slow enough over him to count as petting
  function strokeSample() {
    const v = windowVelocity(s.samples, 0.05);
    if (v.span > 0 && v.speed > s.peak) { s.peak = v.speed; s.peakVx = v.vx; }
    const slow = windowVelocity(s.samples, 0.1);
    const { g, d } = headDist(s.x, s.y);
    if (slow.span >= 0.05 && slow.speed < T.SLOW_PX_S && d < g.R * T.PET_NEAR) { s.petting = true; return true; }
    return false;
  }

  return {
    get mode() { return s ? s.mode : null; },
    get touch() { return s; },

    down(x, y, t) {
      s = null;
      if (!S.interactive) return { kind: 'ignore' };
      const { g, d } = headDist(x, y);
      const base = { x0: x, y0: y, t0: t, x, y, samples: [{ x, y, t }], peak: 0, peakVx: 0, petting: false };
      if (S.flick) {
        const i = findGrabSphere(x, y, env.spheres(), g);
        if (i >= 0) { s = { ...base, mode: 'grab', i }; return { kind: 'grab', i }; }
      }
      s = { ...base, mode: 'press', startOnHead: d < g.R * T.HEAD_HIT, startNear: d < g.R * T.NEAR };
      return { kind: 'press' };
    },

    move(x, y, t) {
      if (!s) return null;
      const px = s.x, py = s.y;
      s.x = x; s.y = y; addSample(x, y, t);
      if (!S.interactive) return null;
      if (s.mode === 'press' || s.mode === 'hold') {
        if (Math.hypot(x - s.x0, y - s.y0) <= T.MOVE_PX) return null;
        const { g } = headDist(x, y);
        if (S.stroke && (s.startOnHead || segmentHitsCircle(s.x0, s.y0, x, y, g.hx, g.hy, g.R * T.HEAD_HIT))) return toStroke();
        s.mode = 'follow';
        return { kind: 'follow' };
      }
      if (s.mode === 'follow') {
        const { g } = headDist(x, y);
        if (S.stroke && segmentHitsCircle(px, py, x, y, g.hx, g.hy, g.R * T.HEAD_HIT)) return toStroke();
        return null;
      }
      if (s.mode === 'stroke') return strokeSample() ? { kind: 'pet' } : null;
      return null; // grab and charge: position only
    },

    tick(t) {
      if (!s || s.mode !== 'press' || !S.interactive) return null;
      return t - s.t0 >= T.TAP_MAX_S ? settle() : null;
    },

    up(x, y, t) {
      if (!s) return null;
      this.move(x, y, t);
      const cur = s; s = null;
      if (!S.interactive) return { kind: 'none' };
      const held = t - cur.t0;
      switch (cur.mode) {
        case 'grab': {
          const v = windowVelocity(cur.samples, 0.05);
          return { kind: 'throw', i: cur.i, vx: v.vx, vy: v.vy };
        }
        case 'press':
          if (held < T.TAP_MAX_S) return { kind: 'tap' };
          if (cur.startNear && S.longPress) return { kind: 'charge', amount: chargeAmount(held) };
          return { kind: cur.startNear ? 'tap' : 'none' };
        case 'charge': return { kind: 'charge', amount: chargeAmount(held) };
        case 'hold': return { kind: cur.near ? 'tap' : 'none' };
        case 'stroke': {
          const turns = spinTurns(cur.peak, reduce);
          const dir = Math.sign(cur.peakVx) || Math.sign(cur.x - cur.x0) || 1;
          return { kind: 'stroke', speed: cur.peak, speedKind: strokeKind(cur.peak), turns, dir, petted: cur.petting && turns === 0 };
        }
        default: return { kind: 'none' };
      }
    },

    cancel() { s = null; },
  };
}

// ---------- wiring ----------
// Owns pose.squash, pose.earRelax, pose.look and pose.turn. Never writes pose.lean (motion's).
// pose.face is set only while a gesture runs and cleared only if it's still our object.
export function install({ orbit, settings, lab = null, reduceMotion = false }) {
  const c = orbit && orbit.canvas;
  if (!c || typeof c.addEventListener !== 'function') return;
  orbit.ownTouch();

  const S = settings, pose = orbit.pose, sph = orbit.spheres;
  const now = () => performance.now() / 1000;
  let lastStatus = '';
  const status = text => { lastStatus = text; if (lab) lab.setStatus('touch', text); };

  // the home-bar zone is the bottom safe-area inset (34 px on Face ID iPhones)
  let bottomInset = 0;
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none';
  document.body.append(probe);
  let rect = c.getBoundingClientRect();
  const measure = () => { bottomInset = probe.offsetHeight || 0; rect = c.getBoundingClientRect(); };
  measure();
  window.addEventListener('resize', measure);
  const local = e => ({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  const inEdge = e => inEdgeZone(e.clientX, e.clientY, window.innerWidth, window.innerHeight, bottomInset);

  const visibleSpheres = () => {
    const out = [];
    for (let i = 0; i < sph.count; i++) if (sph.isVisible(i)) out.push({ i, x: sph.pos[i * 2], y: sph.pos[i * 2 + 1] });
    return out;
  };
  const reader = createTouchReader({ settings: S, head: () => orbit.geometry(), spheres: visibleSpheres }, { reduce: reduceMotion });

  // ---------- state ----------
  let pid = null, finger = null, lastTouchAt = -1e9;
  let pressing = false, pressT0 = 0, charging = false;   // crouch / charge while the finger is down
  let grab = null;                                        // { i, dx, dy }
  let lookPoint = { x: 0, y: 0 }, lookUntil = 0, lookSphere = -1;
  let dodgeUntil = 0, dodgeOn = false;
  const dodgePt = { x: 0, y: 0 };
  let happyTouch = false, happyUntil = 0, happyAmt = 0;
  let spin = null;                                        // { u, turns, dir }
  let gatherK = 0, kick = null;                           // charge: spheres pulled in; release: { left, amount }
  let myFace = null;
  let wasInteractive = !!S.interactive;
  const lookObj = { x: 0, y: 0 };

  function setFace(kind, amount) {
    if (pose.face && pose.face !== myFace) return;        // someone else's face (e.g. motion's wide eyes) wins
    if (!myFace || myFace.kind !== kind) myFace = { kind, amount };
    myFace.amount = amount;
    pose.face = myFace;
  }
  function releaseFace() {
    if (myFace && pose.face === myFace) pose.face = null;
    myFace = null;
  }
  function wakeIfAsleep() {
    if (orbit.mood !== 'sleep') return false;
    S.cycle = false; orbit.setMood('calm');                // v4: a tap while sleeping wakes him
    return true;
  }
  function endPress(launched) {
    if (launched) pose.squash = Math.max(0, pose.squash - T.CROUCH_SQUASH); // the jump's own crouch takes over
    pressing = false; charging = false;
  }
  // bounce: a charged release lets the gathered spheres spring back out with a short kick
  function launch(height, bounce = false) {
    const crouched = pressing;
    endPress(crouched);
    if (bounce && gatherK > 0.01) kick = { left: T.KICK_S, amount: gatherK };
    if (bounce) gatherK = 0;                                // pull gone at once; otherwise it eases off softly
    orbit.jump({ spin: true, height, byUser: true, crouched });
  }
  function holdGaze(t, p) {
    lookPoint.x = p.x; lookPoint.y = p.y; lookUntil = t + T.LOOK_HOLD_S;
    dodgePt.x = p.x; dodgePt.y = p.y; dodgeUntil = t + T.LOOK_HOLD_S;
  }
  function releaseGrab(throwV) {
    if (!grab) return;
    const i = grab.i; grab = null;
    orbit.unpin(i);
    if (throwV) { sph.vel[i * 2] = throwV[0]; sph.vel[i * 2 + 1] = throwV[1]; }
  }
  function cancelTouch() {
    reader.cancel();
    releaseGrab(null);
    endPress(false);
    happyTouch = false;
    if (pid !== null) { try { c.releasePointerCapture(pid); } catch (e) { /* already gone */ } }
    pid = null; finger = null;
  }
  function resetAll() {
    cancelTouch();
    gatherK = 0; kick = null;
    happyUntil = 0; happyAmt = 0; spin = null; lookUntil = 0; lookSphere = -1; dodgeUntil = 0; dodgeOn = false;
    releaseFace();
    pose.squash = 0; pose.earRelax = 0; pose.look = null; pose.turn = 0;
  }

  // ---------- reading the touch ----------
  function onTick(ev, t) {
    if (ev.kind === 'charge') {
      if (wakeIfAsleep()) { pressing = true; pressT0 = t; }  // no crouch while he slept; start it now
      charging = true;
      status('charging…');
    } else if (ev.kind === 'hold' && !ev.near) {
      endPress(false);                                       // a still finger away from him: just look
    }
  }
  function onMove(ev) {
    if (!ev) return;
    if (ev.kind === 'follow') { endPress(false); status('finger moving: he watches it'); }
    else if (ev.kind === 'stroke') { endPress(false); status('stroke…'); }
    else if (ev.kind === 'pet') happyTouch = true;
  }
  function onUp(ev, t, p) {
    happyTouch = false;
    holdGaze(t, p);
    switch (ev && ev.kind) {
      case 'tap':
        wakeIfAsleep();
        launch(1);
        status('tap: jump');
        break;
      case 'charge': {
        wakeIfAsleep();
        const h = S.longPress ? jumpHeight(ev.amount, reduceMotion) : 1;
        releaseFace();
        launch(h, S.longPress);
        status(`charge ${Math.round(ev.amount * 100)}%: jump ${h.toFixed(2)}×`);
        break;
      }
      case 'throw': {
        const g = orbit.geometry();
        const v = S.flick ? capVelocity(ev.vx, ev.vy, g.s * T.THROW_MAX_S) : [0, 0];
        releaseGrab(v);
        lookSphere = ev.i; lookUntil = t + T.LOOK_HOLD_S; dodgeUntil = 0;
        status(`flick: ${Math.round(Math.hypot(v[0], v[1]))} px/s`);
        break;
      }
      case 'stroke': {
        endPress(false);
        const sp = `${Math.round(ev.speed)} px/s`;
        if (!S.stroke) { status(`stroke off (${sp})`); break; }
        if (ev.turns > 0) {
          wakeIfAsleep();
          happyUntil = 0;
          spin = { u: -T.CROUCH_S / 0.43, turns: ev.turns, dir: ev.dir }; // turn during the air time, like v4
          orbit.jump({ spin: false, height: 1, byUser: true });
          status(`fast stroke (${sp}): ${ev.turns} spin${ev.turns > 1 ? 's' : ''} ${ev.dir > 0 ? 'right' : 'left'}`);
        } else if (ev.petted) {
          happyUntil = t + T.HAPPY_HOLD_S;
          status(`slow stroke (${sp}): happy`);
        } else {
          status(`stroke ${sp}: ${ev.speedKind === 'slow' ? 'not over him' : 'in between'}, nothing`);
        }
        break;
      }
      default:
        endPress(false);
        if (ev && ev.kind === 'none' && !/watches/.test(lastStatus)) status('hold away from him: he just looks');
    }
  }

  c.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    lastTouchAt = now();
    if (pid !== null || !e.isPrimary) return;                // one finger at a time
    if (inEdge(e)) { status('edge: left to iOS'); return; }
    if (!S.interactive) return;
    rect = c.getBoundingClientRect();
    const p = local(e), t = now();
    const d = reader.down(p.x, p.y, t);
    if (d.kind === 'ignore') return;
    pid = e.pointerId;
    try { c.setPointerCapture(pid); } catch (err) { /* fine without */ }
    finger = p; lookSphere = -1; happyTouch = false;
    if (d.kind === 'grab') {
      grab = { i: d.i, dx: sph.pos[d.i * 2] - p.x, dy: sph.pos[d.i * 2 + 1] - p.y };
      orbit.pin(d.i, p.x + grab.dx, p.y + grab.dy);
      endPress(false);
      status('grab');
    } else {
      pressing = orbit.mood !== 'sleep';                     // asleep: no crouch until a tap or charge wakes him
      pressT0 = t; charging = false;
    }
  });
  c.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    const p = local(e);
    finger = p;
    onMove(reader.move(p.x, p.y, now()));
    if (grab) orbit.pin(grab.i, p.x + grab.dx, p.y + grab.dy);
  });
  c.addEventListener('pointerup', e => {
    if (e.pointerId !== pid) return;
    const p = local(e), t = now();
    const ev = reader.up(p.x, p.y, t);
    pid = null; finger = null;
    onUp(ev, t, p);
  });
  const lost = e => { if (e.pointerId === pid) { cancelTouch(); status('touch cancelled'); } };
  c.addEventListener('pointercancel', lost);
  c.addEventListener('lostpointercapture', lost);

  // No iOS callout, magnifier, double-tap zoom or pinch on the stage. Edge touches are left alone
  // so the back/forward and home swipes keep working.
  c.addEventListener('touchstart', e => {
    for (const tch of e.changedTouches) {
      if (!inEdgeZone(tch.clientX, tch.clientY, window.innerWidth, window.innerHeight, bottomInset)) { e.preventDefault(); return; }
    }
  }, { passive: false });
  c.addEventListener('gesturestart', e => e.preventDefault());
  c.addEventListener('contextmenu', e => { if (now() - lastTouchAt < 1.5) e.preventDefault(); });

  // spheres move out of the finger's way (v4 behaviour, same strength)
  orbit.addForce((i, x, y, vx, vy, geo) => {
    if (!dodgeOn) return null;
    const dx = x - dodgePt.x, dy = y - dodgePt.y, d = Math.hypot(dx, dy), RR = geo.s * 0.11;
    if (d >= RR || d <= 0.01) return null;
    const f = Math.pow(1 - d / RR, 2) * geo.s * 45;
    return [dx / d * f, dy / d * f];
  });

  // charging pulls the spheres in around him (hidden ones stay as they are)
  orbit.addTargetFilter((i, tgt, geo) => {
    if (gatherK < 0.001 || !sph.isVisible(i)) return null;
    return gatherTarget(tgt.x, tgt.y, geo.hx, geo.hy, geo.R, sph.radius(i), smooth(gatherK), pose.squash);
  });
  // and a charged release kicks them back out
  orbit.addForce((i, x, y, vx, vy, geo) => {
    if (!kick || !sph.isVisible(i)) return null;
    return kickAccel(x - geo.hx, y - geo.hy, kick.amount, geo.s, reduceMotion);
  });

  // ---------- every frame ----------
  orbit.on('frame', ({ dt }) => {
    const t = now();
    if (!S.interactive) {
      if (wasInteractive) { resetAll(); wasInteractive = false; }
      return;
    }
    wasInteractive = true;
    if (grab && !S.flick) releaseGrab(null);

    const ev = reader.tick(t);
    if (ev) onTick(ev, t);
    if (charging && !S.longPress) { charging = false; status('long press off: charge dropped'); }

    // spheres gather with the charge; any cancel lets them drift back softly
    const gatherTo = pressing && charging ? chargeAmount(t - pressT0) : 0;
    gatherK += (gatherTo - gatherK) * (1 - Math.exp(-dt * (gatherTo > gatherK ? 14 : 5)));
    if (gatherK < 0.001) gatherK = 0;
    if (kick) { kick.left -= dt; if (kick.left <= 0) kick = null; }

    // squash: crouch and charge while pressing, then ease back
    if (pressing) pose.squash = pressSquash(t - pressT0, charging);
    else {
      const sq = Number.isFinite(pose.squash) ? pose.squash : 0;
      pose.squash = sq < 0.002 ? 0 : sq * Math.exp(-dt * 30);
    }

    // faces: squeeze while charging, happy while petting and 1.2 s after
    const happyOn = happyTouch || t < happyUntil;
    happyAmt += ((happyOn ? 1 : 0) - happyAmt) * (1 - Math.exp(-dt * 10));
    if (pressing && charging) setFace('squeeze', chargeAmount(t - pressT0));
    else if (happyAmt > 0.02) setFace('happy', happyAmt);
    else releaseFace();
    pose.earRelax = happyAmt;

    // stroke spin, in the swipe direction, timed to the jump's air time
    if (spin) {
      spin.u += dt / 0.43;
      if (spin.u >= 1) { spin = null; pose.turn = 0; }
      else pose.turn = spinAngle(Math.max(0, spin.u), spin.turns, spin.dir);
    }

    // gaze: the grabbed (or just thrown) sphere, else the finger, else the last touch point for a moment
    let look = null, watching = false;
    if (grab) { look = { x: sph.pos[grab.i * 2], y: sph.pos[grab.i * 2 + 1] }; watching = true; }
    else if (lookSphere >= 0 && t < lookUntil) { look = { x: sph.pos[lookSphere * 2], y: sph.pos[lookSphere * 2 + 1] }; watching = true; }
    else if (finger) look = finger;
    else if (t < lookUntil) look = lookPoint;
    if (look && !watching && !S.gazeOnTouch) {
      const g = orbit.geometry();                            // v4 rule: only a finger close to him
      if (Math.hypot(look.x - g.hx, look.y - g.hy) > g.R * T.GAZE_NEAR) look = null;
    }
    if (look && orbit.mood === 'sleep') look = null;          // asleep he doesn't look around
    if (look) { lookObj.x = look.x; lookObj.y = look.y; pose.look = lookObj; } else pose.look = null;

    // dodge the finger while it's down, and the last point for a moment (not while holding a sphere)
    if (finger && !grab) { dodgePt.x = finger.x; dodgePt.y = finger.y; dodgeOn = true; }
    else dodgeOn = !grab && t < dodgeUntil;
  });

  status('ready');
}
