// Haptics (SPEC §6).
// Android: a light tap when he lands from a jump YOU caused, a stronger double pulse when Combo
// starts. His own idle hops never buzz. Reduced motion doesn't change any of this (SPEC §7).
// iPhone: Safari has no vibration API. Flipping a native on/off switch (<input type=checkbox switch>,
// iOS 17.4+) plays the system tick, and on Liam's iOS 26.6.1 that still works when the switch is
// flipped from code. So on iPhone:
//   - "iPhone tick on touch" (on by default): a finger landing on or near Orbit ticks.
//   - "iPhone tick on landing" (off by default): the Android moments (your landing, entering Combo)
//     tick instead of buzzing. Lighter, because no finger is on the glass by then.
// We can't choose how strong the tick is; iOS decides. The two "tick styles" are just two ways of
// setting the same tick off. Nothing here ever fakes a haptic with sound or visuals.

export const PATTERNS = Object.freeze({
  land: Object.freeze([10]),          // light tap, about 10 ms
  combo: Object.freeze([25, 60, 25]), // stronger bump: buzz, gap, buzz
});

// Same numbers as the gestures branch, so "on or near him" and the iOS edge zones agree.
export const TOUCH = Object.freeze({
  EDGE_PX: 24,          // left and right edges belong to iOS back/forward swipes
  HOME_BAR_MIN_PX: 24,  // bottom zone belongs to the home bar: at least this, or the safe-area inset
  NEAR: 2.5,            // "on or near him": within this × head radius
});

const isCombo = ev => ev.mood === 'combo' && ev.prev !== 'combo';

// ---------- pure decisions ----------

// Android. Which vibration pattern (if any) an Orbit event should play.
// event: { type:'land', height, byUser } or { type:'mood', mood, prev }
// env: { canVibrate, reduceMotion }. reduceMotion is accepted but deliberately ignored.
export function patternFor(event, settings, env) {
  if (!event || !settings || !env) return null;
  if (!settings.haptics || !env.canVibrate) return null;
  if (event.type === 'land') return event.byUser ? PATTERNS.land : null;
  if (event.type === 'mood') return isCombo(event) ? PATTERNS.combo : null;
  return null;
}

// iPhone switch ticks only where there's no vibration API and the native switch exists.
export function canTickIos(env) {
  return !!env && !env.canVibrate && !!env.hasSwitch;
}

export function inEdgeZone(x, y, w, h, bottomInset = 0) {
  const bottom = Math.max(TOUCH.HOME_BAR_MIN_PX, bottomInset || 0);
  return x < TOUCH.EDGE_PX || x > w - TOUCH.EDGE_PX || y > h - bottom;
}

export function nearOrbit(x, y, geo) {
  if (!geo || !Number.isFinite(geo.R) || !(geo.R > 0) || !Number.isFinite(geo.hx) || !Number.isFinite(geo.hy)) return false;
  return Math.hypot(x - geo.hx, y - geo.hy) <= geo.R * TOUCH.NEAR;
}

// iPhone. Whether an event should play the switch tick.
// event: as patternFor, or { type:'touch', pointerType, x, y, w, h, bottomInset, geo, cx?, cy? }
//   x/y are viewport px (for the edge zones); cx/cy are canvas px (default x/y) for the hit test.
// env: { canVibrate, hasSwitch }
export function tickFor(event, settings, env) {
  if (!event || !settings || !settings.haptics || !canTickIos(env)) return false;
  if (event.type === 'touch') {
    if (!settings.iosTickTouch || event.pointerType !== 'touch') return false;
    if (inEdgeZone(event.x, event.y, event.w, event.h, event.bottomInset)) return false;
    return nearOrbit(event.cx ?? event.x, event.cy ?? event.y, event.geo);
  }
  if (!settings.iosTickLand) return false;
  if (event.type === 'land') return !!event.byUser;
  if (event.type === 'mood') return isCombo(event);
  return false;
}

// Plain-words lab status for this phone.
export function detectSupport({ hasVibrate, hasSwitch }) {
  return {
    vibrate: hasVibrate ? 'yes (only Android phones actually buzz; desktop has it but stays still)' : 'no (normal on iPhone)',
    switch: hasSwitch ? 'yes (native on/off switch, iOS 17.4+)' : 'no (this browser draws a plain checkbox)',
  };
}

// Lab-only choices for how and when Orbit's iPhone tick is set off. Learners always get the defaults.
export const TICK_PREFS_KEY = 'orbit.lab.tick.v1';
const TICK_DEFAULTS = Object.freeze({ style: 'label', moment: 'down' });
export function loadTickPrefs(storage, useStored) {
  const out = { ...TICK_DEFAULTS };
  if (!useStored || !storage) return out;
  try {
    const saved = JSON.parse(storage.getItem(TICK_PREFS_KEY) || '{}');
    if (saved?.style === 'label' || saved?.style === 'input') out.style = saved.style;
    if (saved?.moment === 'down' || saved?.moment === 'up') out.moment = saved.moment;
  } catch (e) { /* blocked or broken storage: defaults */ }
  return out;
}

// ---------- wiring ----------

const canVibrateOn = nav => !!nav && typeof nav.vibrate === 'function';
const detectSwitch = () => typeof HTMLInputElement !== 'undefined' && 'switch' in HTMLInputElement.prototype;
function safeLocalStorage() {
  try { return window.localStorage; } catch (e) { return null; }
}

export function install({
  orbit, settings, lab, reduceMotion, nav,
  hasSwitch = detectSwitch, tick = domTick, buildLabSection = buildLab,
}) {
  if (nav === undefined) nav = typeof navigator !== 'undefined' ? navigator : null;
  // Checked on every event (cheap), so the switches and a console-stubbed navigator are read live.
  const env = () => ({ canVibrate: canVibrateOn(nav), hasSwitch: !!hasSwitch(), reduceMotion: !!reduceMotion });

  const storage = lab ? safeLocalStorage() : null;
  const prefs = loadTickPrefs(storage, !!lab);
  const savePrefs = () => { try { storage?.setItem(TICK_PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* ignore */ } };

  let ticks = 0;
  const doTick = (x, y, what) => {
    try { tick(prefs.style, x, y); } catch (e) { return; }
    ticks++;
    if (lab) lab.setStatus('iPhone ticks sent', `${ticks} (last: ${what}, ${prefs.style === 'input' ? 'input click' : 'label trick'})`);
  };

  const onEvent = (event, what) => {
    const e = env();
    const p = patternFor(event, settings, e);
    if (p) {
      try { nav.vibrate([...p]); } catch (err) { return; } // blocked or broken: stay silent
      if (lab) lab.setStatus('last vibration', `[${p.join(', ')}] ms on ${what}`);
      return;
    }
    if (tickFor(event, settings, e)) {
      const g = typeof orbit.geometry === 'function' ? orbit.geometry() : null;
      doTick(g?.hx ?? 0, g?.hy ?? 0, what);
    }
  };

  let prev = orbit.mood;
  orbit.on('land', ({ height, byUser }) => onEvent({ type: 'land', height, byUser }, 'landing'));
  orbit.on('mood', ({ mood }) => {
    const was = prev;
    prev = mood;
    onEvent({ type: 'mood', mood, prev: was }, 'Combo');
  });

  // Touch ticks: a passive listener next to (not instead of) Orbit's and the gestures branch's own.
  // No preventDefault and no overlay, so it never steals a touch.
  const c = orbit.canvas;
  if (c && typeof c.addEventListener === 'function') {
    let bottomInset = null;
    addEventListener('resize', () => { bottomInset = null; });
    const pending = new Set();
    c.addEventListener('pointerdown', ev => {
      if (ev.pointerType !== 'touch') return;
      const e = env();
      if (!canTickIos(e)) return;
      if (bottomInset === null) bottomInset = measureBottomInset();
      const r = c.getBoundingClientRect();
      const event = {
        type: 'touch', pointerType: ev.pointerType, x: ev.clientX, y: ev.clientY,
        cx: ev.clientX - r.left, cy: ev.clientY - r.top,
        w: innerWidth, h: innerHeight, bottomInset, geo: orbit.geometry(),
      };
      if (!tickFor(event, settings, e)) return;
      if (prefs.moment === 'up') pending.add(ev.pointerId);
      else doTick(ev.clientX, ev.clientY, 'touch');
    }, { passive: true });
    c.addEventListener('pointerup', ev => {
      if (pending.delete(ev.pointerId)) doTick(ev.clientX, ev.clientY, 'touch, on lift');
    }, { passive: true });
    c.addEventListener('pointercancel', ev => { pending.delete(ev.pointerId); }, { passive: true });
  }

  if (!lab) return; // learners: nothing on screen
  const e0 = env();
  const s = detectSupport({ hasVibrate: e0.canVibrate, hasSwitch: e0.hasSwitch });
  lab.setStatus('vibrate API', s.vibrate);
  lab.setStatus('native switch', s.switch);
  lab.setStatus('android vibration', 'untested (no Android phone)');
  lab.setStatus('iPhone ticks', canTickIos(e0) ? 'used here (switch trick)' : 'not used here (needs no vibrate API + native switch)');
  const node = buildLabSection({ lab, prefs, savePrefs, tickNow: (x, y) => tick(prefs.style, x, y) });
  if (node) lab.addSection('Haptics test (iPhone)', node);
}

// One light tap for a page's own moment (the dive's card reaching the walls): a 10 ms vibration where
// the phone has one, the iPhone switch tick where it doesn't, else nothing. Says which it used.
export function buzzOnce({ nav = typeof navigator !== 'undefined' ? navigator : null, hasSwitch = detectSwitch, tick = domTick } = {}) {
  try {
    if (canVibrateOn(nav)) { nav.vibrate([...PATTERNS.land]); return 'vibrate'; }
    if (hasSwitch()) { tick('label'); return 'tick'; }
  } catch (e) { /* blocked or broken: stay silent */ }
  return null;
}

// The home-bar zone is the bottom safe-area inset. Measured with a throwaway probe, then removed.
function measureBottomInset() {
  try {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none';
    document.body.append(probe);
    const h = probe.offsetHeight || 0;
    probe.remove();
    return h;
  } catch (e) { return 0; }
}

// ---------- the two ways to set the tick off (DOM) ----------

// "Input click": a real native switch, about 1 px and almost transparent, placed under the finger,
// clicked directly, then removed in the same moment (it's never painted). Falls back to the label trick.
// "Label trick": the ios-haptics way, a display:none <label> around a switch, clicked from code.
function domTick(style, x, y) {
  if (style === 'input') {
    try { inputTick(x, y); return; } catch (e) { /* fall back below */ }
  }
  labelTick();
}

function inputTick(x, y) {
  const px = v => (Number.isFinite(v) ? Math.round(v) : 0);
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.setAttribute('aria-hidden', 'true');
  input.tabIndex = -1;
  input.style.cssText = `position:fixed;left:${px(x)}px;top:${px(y)}px;width:1px;height:1px;margin:0;padding:0;opacity:0.01;pointer-events:none`;
  document.body.append(input);
  try { input.click(); } finally { input.remove(); }
}

function labelTick() {
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.append(input);
  document.body.append(label);
  try { label.click(); } finally { label.remove(); }
}

// ---------- the lab's iPhone section (DOM, lab only) ----------
function buildLab({ lab, prefs, savePrefs, tickNow }) {
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    n.append(...kids);
    return n;
  };
  const counts = { tap: 0, code: 0 };
  const report = () => lab.setStatus('haptics test', `A tapped ${counts.tap}× · B ran ${counts.code}×`);

  // A. A real, visible native switch. Named with aria-labelledby, not a <label>, so only a finger
  // on the switch itself flips it.
  const realSwitch = el('input', { type: 'checkbox', switch: '', id: 'hapticTapSwitch', 'aria-labelledby': 'hapticTapName' });
  const tapCount = el('span', { class: 'lab-haptic-count' }, 'not tapped yet');
  realSwitch.addEventListener('change', () => {
    counts.tap++;
    tapCount.textContent = `switched ${counts.tap}×`;
    report();
  });
  const rowA = el('div', { class: 'lab-haptic-row' },
    el('span', { class: 'lab-haptic-label' },
      el('strong', { id: 'hapticTapName' }, 'A · Tick on tap'), el('span', {}, 'Tap the switch itself')),
    realSwitch, tapCount);

  // B. A normal button whose code sets the tick off, using the tick style picked below.
  const codeCount = el('span', { class: 'lab-haptic-count' }, 'not pressed yet');
  const codeBtn = el('button', { type: 'button', class: 'lab-replay' }, 'Tick from code');
  codeBtn.addEventListener('click', () => {
    const r = codeBtn.getBoundingClientRect();
    try { tickNow(r.left + r.width / 2, r.top + r.height / 2); } catch (e) { return; }
    counts.code++;
    codeCount.textContent = `code ran ${counts.code}× (${prefs.style === 'input' ? 'input click' : 'label trick'})`;
    report();
  });
  const rowB = el('div', { class: 'lab-haptic-row' },
    el('span', { class: 'lab-haptic-label' },
      el('strong', {}, 'B · Tick from code'), el('span', {}, 'Uses the tick style below')),
    codeBtn, codeCount);

  // Pickers for how (style) and when (moment) Orbit's touch tick is set off.
  const picker = (title, key, options) => {
    const btns = options.map(([value, label]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(prefs[key] === value) }, label);
      b.addEventListener('click', () => {
        prefs[key] = value;
        savePrefs();
        btns.forEach((x, i) => x.setAttribute('aria-pressed', String(options[i][0] === value)));
      });
      return b;
    });
    return el('div', { class: 'lab-haptic-pick' },
      el('span', { class: 'lab-haptic-label' }, el('strong', {}, title)),
      el('div', { class: 'lab-pills', role: 'group', 'aria-label': title }, ...btns));
  };

  const hint = el('p', { class: 'lab-haptic-hint' },
    'Silent mode off. iOS decides how strong a tick is; the two tick styles are just two ways to set it off, so feel which one comes through better. ',
    'Counters only prove the code ran. They are not a haptic.');
  return el('div', { class: 'lab-haptic' }, hint, rowA, rowB,
    picker('Tick style', 'style', [['label', 'Label trick'], ['input', 'Input click']]),
    picker('Tick moment (touch on Orbit)', 'moment', [['down', 'Finger down'], ['up', 'Finger lift']]));
}
