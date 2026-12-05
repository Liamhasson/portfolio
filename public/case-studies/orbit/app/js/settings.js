// Liam's lab switches. Only the lab (?lab) reads and writes the stored copy;
// everyone else always gets the defaults.
export const DEFAULTS = Object.freeze({
  interactive: true, blur: true, goo: true, mouth: false, cycle: false,
  tilt: true, shake: true, haptics: true, iosTickTouch: true, iosTickLand: false,
  longPress: true, flick: true, stroke: true, gazeOnTouch: true,
  backToLive: false,   // the Follow pill says "Back to live" instead (a label Liam can compare)
  offerDeeper: true,   // after the class Orbit offers Go deeper; off: it is only on "Again?"
  follow: true,        // his spheres trail and bounce when he moves, as in the first Orbit (Orbit lab, 27 Nov)
  field: true,         // his spheres: one action per mood, depth, blur, split and merge (js/field.js; Liam's OK, 28 Nov 2026)
  eyes: true,          // expressive eyes: full, never clipped; darts, varied blinks (js/eyes.js; Liam's OK, 28 Nov 2026)
});

export const STORAGE_KEY = 'orbit.lab.settings.v1';
// the switches the lab shows (js/lab.js ORIGINAL and NEW): only these are kept. Anything else always comes
// from DEFAULTS, so a setting the lab has no switch for can't get stuck off on one phone (field, eyes, follow)
export const LAB_KEYS = Object.freeze(['interactive', 'blur', 'goo', 'mouth', 'cycle', 'tilt', 'shake', 'haptics', 'iosTickTouch', 'iosTickLand', 'longPress', 'flick', 'stroke', 'gazeOnTouch', 'backToLive', 'offerDeeper']);

export function loadSettings(storage, useStored) {
  const out = { ...DEFAULTS };
  if (!useStored || !storage) return out;
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) || '{}');
    for (const k of LAB_KEYS) {
      if (typeof saved?.[k] === 'boolean') out[k] = saved[k];
    }
  } catch (e) { /* blocked or broken storage: defaults */ }
  return out;
}

export function saveSettings(storage, settings) {
  if (!storage) return;
  try {
    const clean = {};
    for (const k of LAB_KEYS) clean[k] = !!settings[k];
    storage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch (e) { /* storage unavailable: nothing to do */ }
}
