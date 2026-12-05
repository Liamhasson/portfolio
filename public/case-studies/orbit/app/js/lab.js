// Liam's lab. Loaded only when the URL has ?lab, so a learner never gets any of this.
import { saveSettings } from './settings.js';
import { createFpsMeter } from './fps.js';

const EVERYDAY = [['calm','Calm'],['search','Searching'],['think','Thinking'],['combo','Combo'],['explain','Explain'],['proud','Proud'],['sleep','Sleeping']];
const STRUGGLE = [['wrong','1 Wrong'],['focus','2 Again'],['stuck','3 Stuck'],['shelter','4 Still stuck'],['recovered','5 Got it']];
const STYLES = [['halo','Halo'],['burst','Burst'],['wave','Stadium wave']];
const ORIGINAL = [['interactive','Interactive'],['blur','Motion blur'],['goo','Merge when close'],['mouth','Mouth'],['cycle','Cycle moods']];
const NEW = [['tilt','Tilt'],['shake','Shake'],['haptics','Haptics'],['iosTickTouch','iPhone tick on touch'],['iosTickLand','iPhone tick on landing'],['longPress','Long press'],['flick','Flick a sphere'],['stroke','Stroke'],['gazeOnTouch','Gaze on touch'],['backToLive','Follow pill says "Back to live"'],['offerDeeper','Offer Go deeper after the class']];

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const kid of kids) n.append(kid);
  return n;
};

function safeLocalStorage() {
  try { return window.localStorage; } catch (e) { return null; }
}

export function mountLab({ orbit, settings }) {
  const storage = safeLocalStorage();
  const save = () => saveSettings(storage, settings);

  // ---------- mood and style pills ----------
  const moodBtns = [];
  const pills = (items, onPick, list) => el('div', { class: 'lab-pills' },
    ...items.map(([key, label]) => {
      const b = el('button', { type: 'button', 'aria-pressed': 'false', 'data-key': key, onclick: () => onPick(key) }, label);
      list.push(b);
      return b;
    }));
  const styleBtns = [];
  const syncPressed = () => {
    moodBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.key === orbit.mood)));
    styleBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.key === orbit.proudStyle)));
  };
  const pickMood = m => { settings.cycle = false; save(); orbit.setMood(m); syncAll(); };
  const pickStyle = s => { orbit.setProudStyle(s); syncAll(); };

  // ---------- switches ----------
  const boxes = {};
  const switches = items => el('div', { class: 'lab-toggles' },
    ...items.map(([key, label]) => {
      const input = el('input', { type: 'checkbox', onchange: () => { settings[key] = input.checked; save(); } });
      input.checked = !!settings[key];
      boxes[key] = input;
      return el('label', { class: 'lab-toggle' }, input, el('span', { 'aria-hidden': 'true' }), label);
    }));
  const syncBoxes = () => { for (const [k, input] of Object.entries(boxes)) input.checked = !!settings[k]; };
  const syncAll = () => { syncPressed(); syncBoxes(); };

  // ---------- status ----------
  const statusList = el('dl', { class: 'lab-status' });
  const statusRows = new Map();
  function setStatus(key, text) {
    let row = statusRows.get(key);
    if (!row) {
      row = { dt: el('dt', {}, key), dd: el('dd') };
      statusRows.set(key, row);
      statusList.append(row.dt, row.dd);
    }
    row.dd.textContent = text;
  }

  // ---------- panel ----------
  const section = (title, ...kids) => el('section', { class: 'lab-section' }, el('h2', {}, title), ...kids);
  const extra = el('div');
  const closeBtn = el('button', { type: 'button', class: 'lab-close', onclick: () => toggle(false) }, 'Close');
  const panel = el('div', { class: 'lab-panel', id: 'labPanel', role: 'dialog', 'aria-label': 'Lab', hidden: '' },
    el('div', { class: 'lab-head' }, el('strong', {}, 'Lab'), closeBtn),
    section('Everyday', pills(EVERYDAY, pickMood, moodBtns)),
    section('Struggle arc', pills(STRUGGLE, pickMood, moodBtns)),
    section('Proud style',
      el('div', { class: 'lab-row' },
        pills(STYLES, pickStyle, styleBtns),
        el('button', { type: 'button', class: 'lab-replay', onclick: () => orbit.replay() }, 'Replay'))),
    section('Original', switches(ORIGINAL)),
    section('New', switches(NEW)),
    extra,
    section('Status', statusList),
  );

  const openBtn = el('button', {
    type: 'button', class: 'lab-btn', 'aria-label': 'Open lab', 'aria-expanded': 'false', 'aria-controls': 'labPanel',
    onclick: () => toggle(panel.hidden),
  });
  openBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';

  // While the sheet is open, the stage ends at its top edge (styles.css, html.lab-open), so Orbit
  // and his line stay visible above it. The sheet's height is followed as the screen changes.
  const root = document.documentElement;
  const fitStage = () => {
    root.style.setProperty('--lab-sheet', panel.hidden ? '0px' : `${Math.round(panel.getBoundingClientRect().height)}px`);
  };
  if (window.ResizeObserver) new ResizeObserver(fitStage).observe(panel);
  else window.addEventListener('resize', fitStage);

  function toggle(open) {
    panel.hidden = !open;
    root.classList.toggle('lab-open', open);
    fitStage();
    openBtn.setAttribute('aria-expanded', String(open));
    if (open) { syncAll(); closeBtn.focus(); } else openBtn.focus();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) toggle(false); });

  // ---------- FPS badge ----------
  const badge = el('div', { class: 'lab-fps', 'aria-hidden': 'true' }, '-- fps');
  const meter = createFpsMeter();
  let shownAt = 0;
  orbit.on('frame', ({ now }) => {
    meter.tick(now);
    if (now - shownAt < 500) return;
    shownAt = now;
    const { fps, slow } = meter.stats();
    badge.textContent = `${fps} fps · ${slow} slow`;
    badge.classList.toggle('bad', fps < 55 || slow > 0);
  });

  orbit.on('mood', () => { syncAll(); save(); }); // e.g. a tap that wakes him also stops Cycle
  document.body.append(openBtn, badge, panel);
  syncAll();

  // ---------- Class (SPEC-CLASS §6.4): built when the class flow hands over its controls ----------
  // api: { jumps: [[stepId, label]], jump(id), playMistakes(), restart(), home(), setSpeed(v) }
  function addClass(api) {
    const speeds = [[1, '1×'], [2, '2×'], [Infinity, 'Instant']];
    const speedBtns = speeds.map(([v, label]) => el('button', {
      type: 'button', 'aria-pressed': String(v === 1),
      onclick: () => { api.setSpeed(v); speedBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(speeds[i][0] === v))); },
    }, label));
    const act = (label, fn) => el('button', { type: 'button', class: 'lab-replay', onclick: fn }, label);
    const sub = text => el('p', { class: 'lab-sub' }, text);
    extra.before(section('Class',
      el('div', { class: 'lab-row' },
        act('Play it with 3 mistakes', () => api.playMistakes()),
        act('Restart', () => api.restart()),
        act('Home', () => api.home())),
      sub('Draw speed'),
      el('div', { class: 'lab-pills' }, ...speedBtns),
      sub('Jump to'),
      el('div', { class: 'lab-pills lab-jumps' }, ...api.jumps.map(([id, label]) => el('button', { type: 'button', onclick: () => api.jump(id) }, label)))));
  }

  return {
    addSection(title, node) { extra.append(section(title, node)); },
    addClass,
    setStatus,
  };
}
