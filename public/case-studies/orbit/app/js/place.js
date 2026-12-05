// Where Orbit stands on each screen (SPEC-CLASS §2.1). Pure logic, no page.
//
// The one rule: he is never out of view, not for a frame. So everything here works with his
// FOOTPRINT (how far his head, ears, jump and sphere ring reach from his centre) and the VISIBLE
// rect (the part of the screen not under the keyboard, the input bar, the top bar or a sheet):
//
//   spotFor(env)        where he should stand on this screen, already fitted into the visible rect
//   createTraveller()   the spring that moves him there; his position is clamped on every frame
//   createPlacer()      the two together: screen in, his centre and size out, frame by frame
//
// A spot is { x, y, s }: his centre in canvas CSS px, and his size s (round 1's "s": the smaller
// side of the stage, which his head, ring and spheres are all measured in). flow.js hands it to
// orbit.setPlace({ x, y, scale }).

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- his footprint ----------
// How far he reaches left, right, up and down from his place centre, in units of s. Worked out from
// orbit.js: head radius 0.11 × the mood's scale (+ ears), the mood's own offset (Explain stands
// 0.13 to the left), a full charged jump (0.22 up), the ring (0.3 wide, tilted) plus the biggest
// sphere (0.0415) and a little spring slack, and each mood's own layout (Explain's diagram to his
// right, Stuck's shapes to his left, Still stuck's wide ring, Wrong's dropped sphere).
// tests/footprint.test.js runs his real engine in every mood, from every other mood, with full
// charged jumps, and checks that nothing drawn reaches past these numbers.
const RING = { l: 0.37, r: 0.37, u: 0.40, d: 0.29 };
export const FOOT = Object.freeze({
  // the new spheres (js/field.js, on in the app 28 Nov 2026): Search's cloud reaches higher, Stuck's
  // and Recovered's lower
  calm: RING, search: { ...RING, u: 0.45 }, think: RING, focus: RING,
  combo: { ...RING, u: 0.43 },           // waking straight into Combo, the fast spheres overshoot above him
  explain: { l: 0.27, r: 0.33, u: 0.40, d: 0.29 },
  proud: RING,
  sleep: { ...RING, d: 0.34 },
  wrong: { ...RING, d: 0.41 },
  stuck: { ...RING, d: 0.30 },
  shelter: { l: 0.47, r: 0.47, u: 0.40, d: 0.38 },
  recovered: { ...RING, u: 0.43, d: 0.32 },
});
const BURST = { l: 0.49, r: 0.49, u: 0.52, d: 0.49 };   // Proud "burst": the ring flies out to 0.42

// Layout sizes: how far he reaches while standing still (no jump). His line starts under REST_D,
// the board ends above REST_U.
const REST_D = { calm: 0.26, search: 0.26, think: 0.24, combo: 0.26, explain: 0.19, proud: 0.17, sleep: 0.31, wrong: 0.26, focus: 0.24, stuck: 0.19, shelter: 0.37, recovered: 0.27 };
const REST_U = { calm: 0.20, search: 0.20, think: 0.20, combo: 0.20, explain: 0.17, proud: 0.26, sleep: 0.18, wrong: 0.20, focus: 0.20, stuck: 0.20, shelter: 0.23, recovered: 0.21 };
export const restDown = mood => REST_D[mood] ?? REST_D.calm;
export const restUp = mood => REST_U[mood] ?? REST_U.calm;

// The footprint for the moods he is in. While he blends from one mood to the next he is drawn
// somewhere between the two, so pass both and get the larger of each side.
export function footprint(moods, proudStyle = 'halo') {
  let l = 0, r = 0, u = 0, d = 0, n = 0;
  for (const m of moods || []) {
    const f = m === 'proud' && proudStyle === 'burst' ? BURST : FOOT[m];
    if (!f) continue;
    l = Math.max(l, f.l); r = Math.max(r, f.r); u = Math.max(u, f.u); d = Math.max(d, f.d); n++;
  }
  return n ? { l, r, u, d } : FOOT.calm;
}

export function isInside(spot, fp, rect, eps = 0.01) {
  return spot.x - fp.l * spot.s >= rect.left - eps && spot.x + fp.r * spot.s <= rect.right + eps
    && spot.y - fp.u * spot.s >= rect.top - eps && spot.y + fp.d * spot.s <= rect.bottom + eps;
}

// ---------- the visible area ----------
const NO_SAFE = { top: 0, right: 0, bottom: 0, left: 0 };

// The part of the canvas that is really on screen. w, h: the canvas (it fills the layout viewport).
// vv: window.visualViewport's numbers; on iPhone the keyboard only shrinks this, the layout stays.
// safe: the safe-area insets. sheetTop: the top edge of an open sheet, if one is open.
export function visibleRect({ w, h, vv = null, safe = NO_SAFE, sheetTop = null }) {
  let left = 0, top = 0, right = w, bottom = h;
  if (vv && vv.width > 0 && vv.height > 0) {
    left = Math.max(left, vv.offsetLeft); top = Math.max(top, vv.offsetTop);
    right = Math.min(right, vv.offsetLeft + vv.width); bottom = Math.min(bottom, vv.offsetTop + vv.height);
  }
  left = Math.max(left, safe.left); top = Math.max(top, safe.top);
  right = Math.min(right, w - safe.right); bottom = Math.min(bottom, h - safe.bottom);
  if (sheetTop != null && Number.isFinite(sheetTop)) bottom = Math.min(bottom, sheetTop);
  return { left, top, right, bottom };
}

// Takes UI off the edges: the top bar, the dock (bubbles + input).
export function inset(rect, { top = 0, right = 0, bottom = 0, left = 0 } = {}) {
  return { left: rect.left + left, top: rect.top + top, right: rect.right - right, bottom: rect.bottom - bottom };
}

// ---------- fitting ----------
const MIN_S = 24;

// Shrinks him if the rect is too small for his footprint, then pushes his centre inside. Writes
// into `out` (pass the spot itself to clamp in place: no garbage in the frame loop).
export function fit(spot, rect, fp, out = {}) {
  const rw = Math.max(0, rect.right - rect.left), rh = Math.max(0, rect.bottom - rect.top);
  let s = Number.isFinite(spot.s) && spot.s > 0 ? spot.s : MIN_S;
  s = Math.max(MIN_S, Math.min(s, rw / (fp.l + fp.r), rh / (fp.u + fp.d)));
  const x0 = rect.left + fp.l * s, x1 = rect.right - fp.r * s;
  const y0 = rect.top + fp.u * s, y1 = rect.bottom - fp.d * s;
  const x = Number.isFinite(spot.x) ? spot.x : (x0 + x1) / 2, y = Number.isFinite(spot.y) ? spot.y : (y0 + y1) / 2;
  // (if it is exactly tight, or the rect is smaller than MIN_S allows, the only fair spot is the middle of the two limits)
  out.x = x0 <= x1 ? clamp(x, x0, x1) : (x0 + x1) / 2;
  out.y = y0 <= y1 ? clamp(y, y0, y1) : (y0 + y1) / 2;
  out.s = s;
  return out;
}

// ---------- his spot on each screen ----------
export const SCREENS = ['home', 'personal', 'path', 'learn', 'practice', 'notes', 'deck', 'pick', 'soon', 'board', 'class', 'end', 'test', 'sheet'];
const HOME_MAX = 480;       // on a big screen he'd fill it; capped so home still reads as a chat
const LINE_GAP = 6;         // between him and his line
const DOCK_GAP = 10;        // between his line and the bubbles

// His size while he teaches: "a little smaller" (SPEC-CLASS §3.2), from the width of a phone.
export function classSize(w, h) {
  return clamp(Math.min(w, h * 0.6) * 0.56, 150, 250);
}

// env: { screen, w, h, vis, lineH, mood, moods, proudStyle }
//   vis    the visible rect with the top bar and the dock already taken off
//   lineH  the height of his line right now (it sits under him)
//   moods  the mood he is in plus any he is still blending out of
export function spotFor(env) {
  const { screen, w, h, vis, lineH = 0, mood = 'calm' } = env;
  const fp = footprint(env.moods || [mood], env.proudStyle);
  const rd = restDown(mood), ru = restUp(mood);
  const vh = vis.bottom - vis.top, cx = (vis.left + vis.right) / 2;
  const lineBlock = lineH > 0 ? LINE_GAP + lineH + DOCK_GAP : DOCK_GAP;
  // the biggest he can be and still leave room for his line (but he matters more than the line)
  const room = Math.max(90, (vh - lineBlock) / (fp.u + rd));
  let x = cx, y, s;
  switch (screen) {
    case 'home': {
      // upper middle: him and his line as one group, a bit above the centre of what's visible
      s = Math.min(w, h, HOME_MAX, room);
      const group = (ru + rd) * s + lineBlock;
      y = vis.top + Math.max(0, vh - group) * 0.38 + ru * s;
      break;
    }
    case 'personal': case 'path': case 'learn': case 'practice': case 'notes': case 'deck': case 'pick': case 'soon': case 'end': case 'test':
      // at the top, in a band of his own; the cards, the list or the test scroll in their own layer
      // below his line, so nothing ever passes under him (round-2 fix 9). ('home' is round 1's
      // empty-chat home, no longer shown; the personal home is 'personal'.)
      s = Math.min(classSize(w, h), room);
      y = vis.top + fp.u * s;
      break;
    case 'sheet': {
      // in the middle of what's left above the sheet
      s = Math.min(classSize(w, h), room);
      const group = (ru + rd) * s + lineBlock;
      y = vis.top + Math.max(0, vh - group) / 2 + ru * s;
      break;
    }
    default:
      // board and class: low in the view, like the newest message in a chat; the board is above him
      s = Math.min(classSize(w, h), room);
      y = vis.bottom - lineBlock - rd * s;
  }
  return fit({ x, y, s }, vis, fp);
}

// Where his line starts (its top edge), and the part of the screen the board can use.
export function lineTop(spot, mood) {
  return spot.y + restDown(mood) * spot.s + LINE_GAP;
}
export function boardRegion(vis, spot, mood) {
  return { left: vis.left, top: vis.top, right: vis.right, bottom: spot.y - restUp(mood) * spot.s - 8 };
}

// ---------- travelling ----------
// A critically damped spring on x, y and s, solved exactly per step (so a long frame can't blow it
// up). Then the hard rule: whatever the spring did, his position is fitted into the visible rect.
export function createTraveller(start, { omega: omega0 = 9 } = {}) {
  let omega = omega0;
  const cur = { x: start.x, y: start.y, s: start.s };
  const to = { ...cur };
  const vel = { x: 0, y: 0, s: 0 };
  let moving = false;
  const KEYS = ['x', 'y', 's'];

  function spring(dt) {
    const e = Math.exp(-omega * dt);
    let far = false;
    for (const k of KEYS) {
      const d = cur[k] - to[k], c = vel[k] + omega * d;
      cur[k] = to[k] + (d + c * dt) * e;
      vel[k] = (vel[k] - c * omega * dt) * e;
      if (Math.abs(cur[k] - to[k]) > 0.05 || Math.abs(vel[k]) > 0.5) far = true;
    }
    if (!far) { for (const k of KEYS) { cur[k] = to[k]; vel[k] = 0; } moving = false; }
  }

  return {
    cur,
    get moving() { return moving; },
    get target() { return to; },
    // how quick the spring is (9: a soft trip between screens; 14: keeping up with the keyboard)
    set omega(v) { if (v > 0) omega = v; },
    // put him somewhere at once (the very first frame only: after that he always travels)
    place(p) { for (const k of KEYS) { cur[k] = to[k] = p[k]; vel[k] = 0; } moving = false; },
    aim(p) {
      if (!p || !KEYS.every(k => Number.isFinite(p[k]))) return;
      for (const k of KEYS) to[k] = p[k];
      moving = KEYS.some(k => cur[k] !== to[k] || vel[k] !== 0);
    },
    step(dt, rect, fp) {
      if (moving && Number.isFinite(dt) && dt > 0) spring(dt);
      if (rect && fp) {
        const x = cur.x, y = cur.y, s = cur.s;
        fit(cur, rect, fp, cur);
        // stopped by an edge: drop the speed into it, so he doesn't push against the wall
        if (cur.x !== x) vel.x = 0;
        if (cur.y !== y) vel.y = 0;
        if (cur.s !== s) vel.s = 0;
      }
      return cur;
    },
  };
}

// The whole thing. update(env) whenever something changes (screen, mood, sizes, keyboard);
// step(dt) every frame.
//   env.vis   what is visible right now: he is clamped into this on every frame
//   env.aim   (optional) the room that is about to be visible, e.g. the keyboard is on its way up:
//             he heads for a spot in there
//   see(rect) what is visible right now changed (the dock is gliding up): no new target, just the clamp
//   from      (first update only) where he is standing now, so he travels to his first spot too
export function createPlacer({ omega: omega0 = 9 } = {}) {
  let tr = null, fp = null, omega = omega0;
  const vis = { left: 0, top: 0, right: 0, bottom: 0 };
  const see = r => { vis.left = r.left; vis.top = r.top; vis.right = r.right; vis.bottom = r.bottom; };
  return {
    get cur() { return tr ? tr.cur : null; },
    get target() { return tr ? tr.target : null; },
    get moving() { return !!tr && tr.moving; },
    get vis() { return vis; },
    get footprint() { return fp; },
    set omega(v) { omega = v; if (tr) tr.omega = v; },
    see,
    update(env, from = null) {
      see(env.vis);
      fp = footprint(env.moods || [env.mood || 'calm'], env.proudStyle);
      // He heads for the room as it will be once the dock and the sheet have arrived (env.aim), and
      // is clamped to what is visible now (env.vis) on every frame. Not the overlap of the two: when
      // the keyboard closes, the overlap is still the small room and he would never come back down.
      const goal = spotFor(env.aim ? { ...env, vis: env.aim } : env);
      if (!tr) {
        tr = createTraveller(goal, { omega });
        if (from && ['x', 'y', 's'].every(k => Number.isFinite(from[k]))) { tr.place(fit(from, vis, fp)); tr.aim(goal); }
        else tr.place(fit(goal, vis, fp));
      } else tr.aim(goal);
      return goal;
    },
    // he is here now (a move played elsewhere, like the jump into a class, left him here): from here he
    // glides to where he belongs, never a snap
    put(p) {
      if (!tr) return;
      const goal = { ...tr.target };
      tr.place(fit(p, vis, fp)); tr.aim(goal);
    },
    step(dt) {
      return tr ? tr.step(dt, vis, fp) : null;
    },
  };
}

// ---------- the stage: everything that decides what is visible, in one place ----------
// flow.js measures the page and calls layout(m); every frame it calls frame(dt). All the deciding
// happens here, so the whole thing can be run frame by frame in a test with made-up measurements.
//
//   m: { screen, W, H, vv, safe, topBar, dockH, labH, sheetH, sheetOpen, expectKb,
//        lineH, mood, moods, proudStyle, from }
//     W, H       the layout viewport (Orbit's canvas fills it)
//     vv         window.visualViewport's numbers, or null
//     topBar     px taken at the top (the leave button), dockH: the dock's height (bubbles + input)
//     labH       the lab sheet's height if it is open
//     sheetH     an open sheet's own height; sheetOpen: is it open (it slides). With the keyboard
//                up it rides up on it and gets shorter: sheetLift / sheetHeight, frame by frame
//     expectKb   the input was just focused: the keyboard is on its way up
//     from       (first layout only) where Orbit stands now
//
// Two things glide and are not just "there": the dock (it rides up with the keyboard) and the
// document sheet. The dock starts the moment the input is focused, before the keyboard shows, with
// a quick spring; while it glides Orbit uses the same spring, so in a class he stays exactly above
// the dock all the way up. Something REAL that is already on screen (the keyboard as the browser
// reports it, the lab sheet) is never waited for: the dock is put above it at once and Orbit is
// clamped above it on the very next frame. That clamp is the one place he can jump instead of
// travel, and only by as much as the keyboard beat him.
export function keyboardHeight(vv, H) {
  if (!vv || !(vv.height > 0)) return 0;
  const kb = H - (vv.offsetTop + vv.height);
  return kb < 2 ? 0 : kb;
}

const QUICK = 14;   // the spring that keeps up with a keyboard (90 % of the way in 0.28 s)
const ORBIT_ROOM = 150;   // an open sheet always leaves at least this much above it for Orbit and his line
const SHEET_MIN = 120;
export function createStage({ omega = 9 } = {}) {
  const placer = createPlacer({ omega });
  const lift = createTraveller({ x: 0, y: 0, s: 1 }, { omega: QUICK }); // x: px the dock is lifted
  const sheet = createTraveller({ x: 0, y: 0, s: 1 }, { omega });   // x: 0 closed .. 1 open
  const sheetLift = createTraveller({ x: 0, y: 0, s: 1 }, { omega: QUICK }); // x: px an open sheet rides up on the keyboard
  const base = { left: 0, top: 0, right: 0, bottom: 0 };            // visible, before the dock and the sheet
  const truth = { left: 0, top: 0, right: 0, bottom: 0 };           // visible right now, all in
  const aim = { left: 0, top: 0, right: 0, bottom: 0 };             // visible once the dock and the sheet have arrived
  const env = { screen: 'home', w: 0, h: 0, vis: truth, aim, lineH: 0, mood: 'calm', moods: null, proudStyle: 'halo' };
  const to = { x: 0, y: 0, s: 1 };
  let H = 0, dockH = 0, sheetH = 0, lastKb = 0, laid = false;

  // How tall an open sheet is right now: its own height, but never so tall that Orbit has no room
  // above it (with the keyboard up the sheet rides up on it and gets shorter). lift: px it rides up.
  const sheetTall = lift => Math.min(sheetH, Math.max(SHEET_MIN, H - lift - base.top - ORBIT_ROOM));
  function see() {
    truth.left = base.left; truth.top = base.top; truth.right = base.right;
    let b = Math.min(base.bottom, H - lift.cur.x - dockH);
    if (sheet.cur.x > 0.001) b = Math.min(b, H - sheetLift.cur.x - sheet.cur.x * sheetTall(sheetLift.cur.x));
    truth.bottom = b;
    placer.see(truth);
  }
  const glide = (tr, x) => { to.x = x; tr.aim(to); };

  return {
    truth, aim,
    get cur() { return placer.cur; },
    get goal() { return placer.target; },
    get footprint() { return placer.footprint; },
    get dockLift() { return lift.cur.x; },
    get sheetOpen() { return sheet.cur.x; },
    get sheetLift() { return sheetLift.cur.x; },
    get sheetHeight() { return sheetTall(sheetLift.cur.x); },
    get gliding() { return lift.moving || sheet.moving || sheetLift.moving; },
    put(p) { placer.put(p); },              // { x, y, s }: see createPlacer put

    layout(m) {
      H = m.H; dockH = m.dockH || 0; sheetH = m.sheetH || 0;
      const safe = m.safe || NO_SAFE, labH = m.labH || 0;
      const kb = keyboardHeight(m.vv, H);
      if (kb > 80) lastKb = kb;
      const real = Math.max(kb, labH);
      const hoped = Math.max(real, m.expectKb ? lastKb || Math.round(H * 0.4) : 0);
      // the dock's own bottom padding already clears the home bar, so the lift starts above that
      const pad = Math.max(10, safe.bottom) - 8, up = r => Math.max(0, r - pad);
      if (lift.cur.x < up(real)) { to.x = up(real); lift.place(to); }
      glide(lift, up(hoped));
      glide(sheet, m.sheetOpen ? 1 : 0);
      // an open sheet (with a text field in it) rides up on the keyboard the same way, to its very top
      if (m.sheetOpen && sheetLift.cur.x < real) { to.x = real; sheetLift.place(to); }
      glide(sheetLift, m.sheetOpen ? hoped : 0);
      placer.omega = lift.moving || sheetLift.moving ? QUICK : omega;

      const seen = visibleRect({ w: m.W, h: H, vv: m.vv, safe: real > 0 ? { ...safe, bottom: 0 } : safe, sheetTop: labH ? H - labH : null });
      base.left = seen.left; base.right = seen.right; base.top = seen.top; base.bottom = seen.bottom;
      see();
      const dockTop = H - up(hoped) - dockH;
      // The top bar is only a small button in a corner: he heads for a spot below it, but it is
      // not a wall he gets pushed off in one frame the moment it appears.
      aim.left = base.left; aim.top = base.top + (m.topBar || 0); aim.right = base.right;
      aim.bottom = Math.min(base.bottom, dockTop, m.sheetOpen ? H - hoped - sheetTall(hoped) : Infinity);

      env.screen = m.sheetOpen ? 'sheet' : m.screen; env.w = m.W; env.h = H; env.lineH = m.lineH || 0;
      env.mood = m.mood; env.moods = m.moods || [m.mood]; env.proudStyle = m.proudStyle;
      const goal = placer.update(env, laid ? null : m.from);
      laid = true;
      // keyboardSoon: how much of the bottom the keyboard takes (or is about to): the sheet's height has to fit above it
      return { goal, dockTop, keyboard: kb, keyboardSoon: hoped };
    },

    // every frame: the dock and the sheet glide, what is visible is worked out again, he is moved and clamped
    frame(dt) {
      let moved = false;
      if (lift.moving || sheetLift.moving) {
        if (lift.moving) lift.step(dt);
        if (sheetLift.moving) sheetLift.step(dt);
        moved = true;
        if (!lift.moving && !sheetLift.moving) placer.omega = omega;
      }
      if (sheet.moving) { sheet.step(dt); moved = true; }
      if (moved) see();
      return placer.step(dt);
    },
  };
}

// ---------- the Follow pill ----------
// Where the Follow pill sits (its top-left corner), or null if there is nowhere it fits. It must
// never cover Orbit (his footprint), his line or the sketch being drawn, and stays inside what is
// visible above the dock. Tried in this order, the first that is clear wins:
//   1. bottom right, just above the dock (where a chat app puts "jump to latest")
//   2. right, beside Orbit's head          3. right, just above Orbit
//   4. left, beside Orbit's head           5. left, just above Orbit
// env: { vis, dockTop, spot: { x, y, s }, fp, line: rect | null, live: rect | null, w, h }
const hits = (a, b) => !!b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
export function followSpot({ vis, dockTop, spot, fp, line = null, live = null, w, h, margin = 16, gap = 8 }) {
  const orbit = { left: spot.x - fp.l * spot.s, right: spot.x + fp.r * spot.s, top: spot.y - fp.u * spot.s, bottom: spot.y + fp.d * spot.s };
  const right = vis.right - margin - w, left = vis.left + margin;
  const bottom = Math.min(vis.bottom, dockTop) - gap;
  const beside = spot.y - h / 2, above = orbit.top - gap - h;
  const tries = [[right, bottom - h], [right, beside], [right, above], [left, beside], [left, above]];
  for (const [x, y] of tries) {
    const r = { left: x, top: y, right: x + w, bottom: y + h };
    if (r.top < vis.top || r.bottom > bottom + 0.01 || r.left < vis.left || r.right > vis.right) continue;
    if (hits(r, orbit) || hits(r, line) || hits(r, live)) continue;
    return { x, y };
  }
  return null;
}

// ---------- whose touch is it (SPEC-CLASS §2.5, §3.3) ----------
// During a class a touch that starts on or near Orbit is his (tap, charge, stroke, grab: all of
// round 1), and a touch that starts on the empty board is the board's (drag to look back, tap to
// finish the sketch). "Near" is his own charge zone and sphere-grab radius from gestures.js, and
// never smaller than a fingertip.
export function isOnOrbit(x, y, geo, spheres, { near = 2.5, grab = 28, finger = 44 } = {}) {
  if (Math.hypot(x - geo.hx, y - geo.hy) <= Math.max(geo.R * near, finger)) return true;
  if (!spheres) return false;
  for (let i = 0; i < spheres.count; i++) {
    if (!spheres.isVisible(i)) continue;
    if (Math.hypot(x - spheres.pos[i * 2], y - spheres.pos[i * 2 + 1]) <= grab) return true;
  }
  return false;
}
