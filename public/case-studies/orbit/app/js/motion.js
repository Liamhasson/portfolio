// Motion: "Turn on motion" (iPhone permission), tilt and shake. SPEC §4, §7 (motion parts), §8.
// The decisions are small pure functions (exported and tested); install() wires them to the
// sensors and to Orbit's hooks. Settings `tilt` and `shake` are read live, because the lab can
// flip them at any time. `interactive` is a touch switch (SPEC §5.1b) and doesn't affect motion.

// ---------- the spec's numbers (all starting points, tuned on the phone) ----------
export const TILT = Object.freeze({
  trigger: 30,    // degrees of sideways turn ...
  hold: 0.15,     // ... held this many seconds starts a tilt
  release: 18,    // dropping under this ends it (the gap stops flicker at the edge)
  cooldown: 1.2,  // seconds after he settles before a new tilt can start
  newNormal: 4,   // past 30° for longer than this: that angle becomes the new normal
  flat: 20,       // screen within this many degrees of flat: no clear "down", ignored
  maxLean: 35,    // his head leans against the tilt, up to this many degrees
});
export const SHAKE = Object.freeze({
  threshold: 15,  // m/s² of movement (gravity removed) that counts as one sharp movement
  count: 3,       // this many sharp movements ...
  window: 0.6,    // ... within this many seconds is a shake
  cooldown: 2.5,  // seconds before the next shake can count
  rearm: 0.5,     // a movement must calm under threshold × this before the next one counts
  minGap: 0.06,   // and be at least this many seconds after it
  hard: 80,       // m/s² that counts as the hardest shake (strength 1); a hard real shake reads ~80
  surprised: 1.6, // seconds of wide-open eyes
  spin: 1.2,      // seconds he spins around himself ...
  turns: 2,       // ... this many full turns, fast at first, slowing down (whole turns, so he ends facing you)
});

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const wrap180 = d => ((d + 180) % 360 + 360) % 360 - 180;
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

// ---------- angle from the sensors ----------
// deviceorientation's beta/gamma (degrees) -> the world's "up" in the phone's own axes
// (x to the right of the screen, y to its top, z out of the glass). Same on iPhone and Android.
export function upFromOrientation(beta, gamma) {
  const b = beta * DEG, g = gamma * DEG;
  return [-Math.sin(g) * Math.cos(b), Math.sin(b), Math.cos(g) * Math.cos(b)];
}

// The sideways turn of the screen (degrees, + = phone turned clockwise, so the right side is low),
// measured relative to the page's current rotation, and how far the screen stands up from flat.
// Leaning the phone back toward your face changes elevation, not roll.
export function rollFromUp(up, screenAngle = 0) {
  const [x, y, z] = up;
  const n = Math.hypot(x, y, z) || 1;
  const inPlane = Math.hypot(x, y) / n;
  const roll = wrap180(Math.atan2(-x, y) / DEG + screenAngle);
  return { roll, elevation: Math.asin(clamp(inPlane, 0, 1)) / DEG };
}

export function screenRoll(beta, gamma, screenAngle = 0) {
  return rollFromUp(upFromOrientation(beta, gamma), screenAngle);
}

// ---------- tilt: trigger, hold, release, cooldown, new normal ----------
// update(rollDeg, elevationDeg, seconds) -> { active, phase, angle (relative to the normal), baseline }
export function createTiltTracker(o = TILT) {
  let phase = 'level', armStart = 0, until = 0, baseline = 0;
  function update(roll, elevation, t) {
    const flat = !(elevation >= o.flat);
    if (flat) baseline = 0;                                              // lying flat resets the normal
    else if (baseline !== 0 && Math.abs(roll) < o.release) baseline = 0;  // so does truly upright
    const mag = flat ? 0 : Math.abs(wrap180(roll - baseline));
    switch (phase) {
      case 'level':
        if (mag > o.trigger) { phase = 'arming'; armStart = t; }
        break;
      case 'arming':
        if (mag <= o.trigger) phase = 'level';
        else if (t - armStart >= o.hold) phase = 'tilted';
        break;
      case 'tilted':
        if (mag < o.release) { phase = 'cooldown'; until = t + o.cooldown; }
        else if (t - armStart >= o.newNormal) { baseline = roll; phase = 'cooldown'; until = t + o.cooldown; }
        break;
      case 'cooldown':
        if (t >= until) {
          phase = 'level';
          if (mag > o.trigger) { phase = 'arming'; armStart = t; }
        }
        break;
    }
    return { active: phase === 'tilted', phase, angle: flat ? 0 : wrap180(roll - baseline), baseline };
  }
  return { update, reset() { phase = 'level'; armStart = 0; until = 0; baseline = 0; } };
}

// His head leans against the tilt so he stays upright in the real world (radians, + = clockwise).
export function leanFor(angleDeg) {
  return -clamp(angleDeg, -TILT.maxLean, TILT.maxLean) * DEG;
}

// ---------- shake: N sharp movements in a window, then a cooldown ----------
// Movement vector in m/s² with gravity removed: the device's own value, or (no gyro) the total
// minus a slowly-followed gravity estimate. update(acc, accG, dtSeconds) -> [x, y, z] or null.
export function createLinearAccel({ tau = 0.4 } = {}) {
  const ok = v => v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
  let grav = null;
  return {
    update(acc, accG, dt) {
      if (ok(acc)) return [acc.x, acc.y, acc.z];
      if (!ok(accG)) return null;
      const g = [accG.x, accG.y, accG.z];
      if (!grav) { grav = g.slice(); return [0, 0, 0]; }
      const k = 1 - Math.exp(-Math.max(0, dt) / tau);
      for (let j = 0; j < 3; j++) grav[j] += (g[j] - grav[j]) * k;
      return [g[0] - grav[0], g[1] - grav[1], g[2] - grav[2]];
    },
    reset() { grav = null; },
  };
}

// update(vector [x,y,z] or magnitude, seconds) -> null, or { strength: 0..1, peak } when it's a shake.
// A sharp movement (|a| >= threshold) counts when it reverses direction against the last counted
// one (dot product < 0; its direction is taken at its peak), or after the force has calmed under threshold × rearm. On a real phone the
// force rarely calms between strokes, so the reversal is what counts. One jolt can't count twice
// within minGap. Strength comes from the true peak of the movements, not their first sample.
export function createShakeDetector(o = SHAKE) {
  let moves = [], armed = true, lastAt = -Infinity, lastVec = null, coolUntil = -Infinity;
  function update(a, t) {
    const vec = Array.isArray(a) ? a : null;
    const mag = vec ? Math.hypot(vec[0], vec[1], vec[2]) : a;
    if (!Number.isFinite(mag)) return null;
    if (!armed && mag < o.threshold * o.rearm) armed = true;
    if (t < coolUntil) return null;
    while (moves.length && moves[0].t < t - o.window) moves.shift();
    if (mag < o.threshold) return null;
    const reversed = vec && lastVec && vec[0] * lastVec[0] + vec[1] * lastVec[1] + vec[2] * lastVec[2] < 0;
    if ((armed || reversed) && t - lastAt >= o.minGap) {
      armed = false; lastAt = t; lastVec = vec; moves.push({ t, peak: mag });
    } else if (moves.length) {
      const m = moves[moves.length - 1]; // the same movement still going: follow its peak,
      if (mag > m.peak) { m.peak = mag; if (vec) lastVec = vec; } // and take its direction from there
    }
    if (moves.length < o.count) return null;
    let peak = 0;
    for (const m of moves) peak = Math.max(peak, m.peak);
    moves = []; coolUntil = t + o.cooldown;
    return { strength: clamp((peak - o.threshold) / (o.hard - o.threshold), 0, 1), peak };
  }
  return { update, reset() { moves = []; armed = true; lastAt = -Infinity; lastVec = null; coolUntil = -Infinity; } };
}

// ---------- where the spheres go ----------
// Spots in a loose heap against the low side of his head. a = angle from straight down (radians),
// r = distance from his centre. Rows hug the head first; inside a row the lowest spots fill first.
export function heapSlots(n, R, rs) {
  const all = [];
  const span = 70 * DEG;
  for (let row = 0; row < 5 || (all.length < n && row < 16); row++) {   // more rows when many spheres show
    const r = R + rs * (1 + 1.75 * row);
    const step = 2 * Math.asin(Math.min(1, (rs * 0.95) / r));
    const offset = row % 2 ? step / 2 : 0; // stagger rows so spheres sit in the gaps
    for (let k = -20; k <= 20; k++) {
      const a = offset + k * step;
      if (Math.abs(a) > span + 1e-9) continue;
      all.push({ a, r, score: row + (Math.abs(a) / span) * 1.4 });
    }
  }
  all.sort((p, q) => p.score - q.score || p.a - q.a);
  return all.slice(0, n).map(({ a, r }) => ({ a, r }));
}

// A point on the way from `from` to `to`, swinging around `c` (angle and radius blend), u in 0..1.
export function spiralPoint(from, to, c, u) {
  const a0 = Math.atan2(from.y - c.y, from.x - c.x), r0 = Math.hypot(from.x - c.x, from.y - c.y);
  const a1 = Math.atan2(to.y - c.y, to.x - c.x), r1 = Math.hypot(to.x - c.x, to.y - c.y);
  const a = a0 + angDiff(a1, a0) * u, r = r0 + (r1 - r0) * u;
  return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
}

// ---------- permission ----------
// 'needs-tap': iPhone/iPad, ask from a tap. 'auto': no permission API, just listen (Android, desktop).
export function motionAccessMode({ hasMotion, hasRequestPermission, touch }) {
  if (!hasMotion) return 'unavailable';
  return hasRequestPermission && touch ? 'needs-tap' : 'auto';
}

// ---------- wiring ----------
function browserEnv() {
  return {
    win: window,
    doc: document,
    button: document.getElementById('motionBtn'),
    Motion: window.DeviceMotionEvent,
    Orientation: window.DeviceOrientationEvent,
    touch: (navigator.maxTouchPoints || 0) > 0,
    now: () => performance.now(),
    screenAngle: () => {
      const a = screen.orientation && screen.orientation.angle;
      return Number.isFinite(a) ? a : (Number.isFinite(window.orientation) ? window.orientation : 0);
    },
  };
}

const OFF_LINE = "Motion's off. That's fine.";
const SPIRAL_S = 0.85, STAGGER_S = 0.035; // each sphere's trip down to the heap, and the gap between them
const SCATTER_S = 0.9, KICK_S = 0.08;     // shake: how long they stay thrown out, and the first push

export function install({ orbit, settings, lab, reduceMotion = false, env = browserEnv() }) {
  const pose = orbit.pose;
  const shown = {};
  const show = (k, v) => { if (lab && shown[k] !== v) { shown[k] = v; lab.setStatus(k, v); } };
  const mode = motionAccessMode({
    hasMotion: !!env.Motion,
    hasRequestPermission: !!env.Motion && typeof env.Motion.requestPermission === 'function',
    touch: env.touch,
  });
  let allowed = mode === 'auto';

  // ---------- "Turn on motion": iPhone only, until it's allowed or refused (SPEC §4.1) ----------
  const btn = env.button;
  if (mode === 'needs-tap' && btn) {
    show('motion', 'waiting for tap');
    btn.hidden = false;
    let busy = false;
    btn.addEventListener('click', () => {
      if (busy) return;
      busy = true;
      // Both asks happen inside the tap. iOS keeps one permission for motion and orientation,
      // so it's one prompt; tilt reads orientation and shake reads motion.
      let ask;
      try { ask = Promise.resolve(env.Motion.requestPermission()); } catch (e) { ask = Promise.reject(e); }
      try {
        const o = env.Orientation && typeof env.Orientation.requestPermission === 'function' && env.Orientation.requestPermission();
        if (o && o.catch) o.catch(() => {});
      } catch (e) { /* motion's answer decides */ }
      ask.then(
        r => (r === 'granted' ? grant() : refuse('refused')),
        e => refuse(`unavailable (${(e && e.message) || 'error'})`));
    });
  } else if (mode === 'auto') {
    show('motion', 'on (no permission needed)');
  } else if (mode === 'needs-tap') {
    show('motion', 'needs a tap, but the button is missing');
  } else {
    show('motion', 'not available on this device');
  }
  function grant() {
    allowed = true;
    if (btn) btn.hidden = true;
    show('motion', 'allowed');
    sync();
  }
  function refuse(why) {
    if (btn) btn.hidden = true;
    orbit.setLine(OFF_LINE, 3000);
    show('motion', why);
  }

  // ---------- tilt (SPEC §4.2) ----------
  const tracker = createTiltTracker();
  // His shown spheres, in order (28 Nov 2026: up to 128 new spheres, of which Search shows 110). Each one gets
  // the heap spot of its place in that order, so no two share a spot. Read once a frame.
  const sph = () => orbit.spheres || {};
  const shownOf = i => { const sp = sph(); return !sp.isVisible || sp.isVisible(i); };
  let rank = [], shownN = 0, rankAt = -1;
  function ranks() {
    if (rankAt === clock) return;
    rankAt = clock; const n = sph().count || 24; rank = new Array(n); shownN = 0;
    for (let i = 0; i < n; i++) rank[i] = shownOf(i) ? shownN++ : -1;
  }
  // the heap for what shows as the tilt starts, its spots spaced for their size (about a quarter of his radius
  // for the old spheres, tighter for many small ones)
  function heapNow(geo) {
    ranks();
    const sp = sph();
    let size = 0.25;
    if (sp.radius && shownN) { let a = 0; for (let i = 0; i < rank.length; i++) if (rank[i] >= 0) a += sp.radius(i); size = clamp(1.5 * a / shownN / (geo.R || 1), 0.1, 0.25); }
    return heapSlots(Math.max(1, shownN), 1, size);
  }
  let tilt = null;                          // { start, angle } while tilted
  let lastRoll = 0, lastPhase = 'level', lastBaseline = 0, haveData = false;
  let up = null, upAt = 0;                  // lightly smoothed "up" vector
  let clock = 0;                            // ms, the latest frame's time
  const tiltOffs = [];

  const downOf = angleDeg => { const a = angleDeg * DEG; return [Math.sin(a), Math.cos(a)]; };
  function startTilt(angle) {
    tilt = { start: clock, angle };
    if (reduceMotion) {
      // SPEC §7: he leans, and the spheres only drift a little toward the low side
      tiltOffs.push(orbit.addTargetFilter((i, target, geo) => {
        const [dx, dy] = downOf(tilt.angle), d = smooth((clock - tilt.start) / 600) * geo.s * 0.035;
        return { x: target.x + dx * d, y: target.y + dy * d };
      }));
      return;
    }
    // each sphere leaves the orbit a moment after the one before and spirals down to its heap spot
    // all of them start within about a second, however many show
    const slots = heapNow(orbit.geometry()), gap = Math.min(STAGGER_S, 1 / slots.length);
    const progress = k => smooth(((clock - tilt.start) / 1000 - k * gap) / SPIRAL_S);
    tiltOffs.push(orbit.addTargetFilter((i, target, geo) => {
      ranks();
      const k = rank[i];
      if (!(k >= 0)) return null;                       // hidden: left where it is
      const slot = slots[k % slots.length];
      const [dx, dy] = downOf(tilt.angle);
      const a = Math.atan2(dy, dx) + slot.a, r = slot.r * geo.R, c = { x: geo.hx, y: geo.hy };
      return spiralPoint(target, { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r }, c, progress(k));
    }));
    // a little weight while they roll, so they fall rather than glide
    tiltOffs.push(orbit.addForce((i, x, y, vx, vy, geo) => {
      ranks();
      if (!(rank[i] >= 0)) return null;
      const u = progress(rank[i]);
      if (u <= 0 || u >= 1) return null;
      const [dx, dy] = downOf(tilt.angle), g = geo.s * 1.2 * (1 - u);
      return [dx * g, dy * g];
    }));
  }
  function endTilt() {
    tilt = null;
    while (tiltOffs.length) tiltOffs.pop()(); // the springs pull them back with the usual overshoot
  }
  function onOrientation(e) {
    if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
    const now = env.now(), raw = upFromOrientation(e.beta, e.gamma);
    if (!up || now - upAt > 500) up = raw;
    else {
      const k = 1 - Math.exp(-(now - upAt) / 60); // ~60 ms smoothing takes out sensor jitter
      for (let j = 0; j < 3; j++) up[j] += (raw[j] - up[j]) * k;
    }
    upAt = now;
    const { roll, elevation } = rollFromUp(up, env.screenAngle());
    const st = tracker.update(roll, elevation, now / 1000);
    haveData = true; lastRoll = roll; lastPhase = st.phase; lastBaseline = st.baseline;
    if (st.active) { if (!tilt) startTilt(st.angle); tilt.angle = st.angle; }
    else if (tilt) endTilt();
  }

  // ---------- shake (SPEC §4.3) ----------
  const shaker = createShakeDetector();
  let surprise = null; // { start, face, spin } – the face object is ours, checked by identity before clearing
  let scatter = null; // { start, dist, offs }
  let peak = 0, peakAt = 0, motionData = false;
  const jitter = Array.from({ length: Math.max(24, sph().count || 24) }, (_, i) => ({ a: Math.sin(i * 12.9898) * 0.55, k: 0.7 + 0.6 * ((i * 0.618034) % 1) }));

  const linear = createLinearAccel();
  let motionAt = 0;
  function onMotion(e) {
    const now = env.now();
    const vec = linear.update(e.acceleration, e.accelerationIncludingGravity, motionAt ? (now - motionAt) / 1000 : 0);
    motionAt = now;
    if (!vec) return;
    motionData = true;
    const mag = Math.hypot(vec[0], vec[1], vec[2]);
    if (mag > peak || now - peakAt > 1500) { peak = mag; peakAt = now; }
    const hit = shaker.update(vec, now / 1000);
    if (hit) doShake(hit.strength, now);
  }
  function doShake(strength, now) {
    show('shake', `shook! strength ${strength.toFixed(2)}`);
    if (orbit.mood === 'sleep') { settings.cycle = false; orbit.setMood('calm'); } // wakes him, eyes wide
    const face = { kind: 'wide', amount: 0 };
    pose.face = face;
    surprise = { start: now, face, spin: !reduceMotion };
    if (reduceMotion) return; // SPEC §7: wide eyes and a small wobble, no spin, no scatter
    endScatter();
    const s = orbit.geometry().s || 400;
    const sc = { start: now, dist: s * (0.07 + 0.11 * strength), offs: [] }; // harder shake, further, but still on screen
    scatter = sc;
    const dir = (i, x, y, geo) => {
      const a = Math.hypot(x - geo.hx, y - geo.hy) < 1 ? i * 2.39996 : Math.atan2(y - geo.hy, x - geo.hx);
      return a + (jitter[i] ? jitter[i].a : 0);
    };
    sc.offs.push(orbit.addTargetFilter((i, target, geo) => {
      const age = (clock - sc.start) / 1000;
      const k = age < 0.12 ? smooth(age / 0.12) : 1 - smooth((age - 0.12) / (SCATTER_S - 0.12));
      if (k <= 0) return null;
      const a = dir(i, target.x, target.y, geo), d = sc.dist * k * (jitter[i] ? jitter[i].k : 1);
      return { x: target.x + Math.cos(a) * d, y: target.y + Math.sin(a) * d };
    }));
    sc.offs.push(orbit.addForce((i, x, y, vx, vy, geo) => {
      if ((clock - sc.start) / 1000 > KICK_S) return null;
      const a = dir(i, x, y, geo), f = (sc.dist * 5) / KICK_S;
      return [Math.cos(a) * f, Math.sin(a) * f];
    }));
  }
  function endScatter() {
    if (!scatter) return;
    for (const off of scatter.offs) off();
    scatter = null;
  }

  // ---------- listen only while visible and switched on (SPEC §4.4) ----------
  let oriOn = false, motOn = false;
  function sync() {
    const visible = !env.doc.hidden;
    const wantOri = allowed && visible && !!settings.tilt;
    const wantMot = allowed && visible && !!settings.shake;
    if (wantOri !== oriOn) {
      oriOn = wantOri;
      if (oriOn) env.win.addEventListener('deviceorientation', onOrientation);
      else { env.win.removeEventListener('deviceorientation', onOrientation); tracker.reset(); up = null; endTilt(); }
    }
    if (wantMot !== motOn) {
      motOn = wantMot;
      if (motOn) env.win.addEventListener('devicemotion', onMotion);
      else { env.win.removeEventListener('devicemotion', onMotion); shaker.reset(); linear.reset(); motionAt = 0; }
    }
  }
  env.doc.addEventListener('visibilitychange', sync);
  sync();

  // ---------- every frame: lean, ears, surprise (eyes and spin), tidy-up, lab status ----------
  let lean = 0, ear = 0, earV = 0, statusAt = -Infinity;
  orbit.on('frame', ({ dt, now }) => {
    clock = now;
    sync(); // the lab can switch tilt or shake at any moment

    lean += ((tilt ? leanFor(tilt.angle) : 0) - lean) * (1 - Math.exp(-dt * 7));
    // ears swing a little toward the low side, on a loose spring so they overshoot
    const earTarget = tilt ? clamp(tilt.angle * DEG * 0.3, -0.18, 0.18) : 0;
    earV += (70 * (earTarget - ear) - 2 * Math.sqrt(70) * 0.35 * earV) * dt;
    ear += earV * dt;

    let wobble = 0, spin = 0;
    if (surprise) {
      const age = (now - surprise.start) / 1000;
      if (age >= SHAKE.surprised) {
        if (pose.face === surprise.face) pose.face = null; // never clear a face someone else set
        surprise = null;
      } else {
        const fade = 1 - age / SHAKE.surprised;
        wobble = reduceMotion ? Math.sin(age * 6) * 0.05 * fade : Math.sin(age * 11) * 0.14 * fade;
        // eyes open up quickly, stay wide, then ease back over the last 0.4 s
        surprise.face.amount = Math.min(smooth(age / 0.1), smooth((SHAKE.surprised - age) / 0.4));
        if (surprise.spin && age < SHAKE.spin) {
          const u = age / SHAKE.spin;
          spin = SHAKE.turns * 2 * Math.PI * (1 - Math.pow(1 - u, 3)); // ease out: a whirl that slows down
        }
      }
    }
    if (scatter && (now - scatter.start) / 1000 > SCATTER_S) endScatter();

    pose.lean = lean + wobble;
    pose.earSwing = ear;
    pose.spin = spin; // full turns end at a multiple of 2π, which looks the same as 0

    if (lab && now - statusAt > 250) {
      statusAt = now;
      const state = on => (!allowed ? 'waiting for motion' : !on ? 'paused' : null);
      show('tilt', !settings.tilt ? 'switched off' : state(oriOn) ?? (!haveData ? 'no sensor data yet' :
        `${Math.round(lastRoll)}° ${lastPhase}${lastBaseline ? ` (new normal ${Math.round(lastBaseline)}°)` : ''}`));
      if (!surprise) show('shake', !settings.shake ? 'switched off' : state(motOn) ?? (!motionData ? 'no sensor data yet' :
        `peak ${peak.toFixed(0)} m/s² (a shake is ${SHAKE.count} over ${SHAKE.threshold} in ${SHAKE.window} s)`));
    }
  });
}
