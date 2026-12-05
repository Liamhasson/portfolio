// The live character page's data: which moods it offers, in what order,
// and the small rules behind its pills and its idle moment. Pure, so it is tested in node.
import { MOODS } from './orbit.js';

export const EVERYDAY = [['calm', 'Calm'], ['search', 'Searching'], ['think', 'Thinking'], ['combo', 'Combo'], ['explain', 'Explain'], ['proud', 'Proud'], ['sleep', 'Sleeping']];
export const STRUGGLE = [['wrong', 'Wrong'], ['focus', 'Again'], ['stuck', 'Stuck'], ['shelter', 'Still stuck'], ['recovered', 'Got it']];
export const PROUD_STYLES = [['halo', 'Halo'], ['burst', 'Burst'], ['wave', 'Stadium wave']];
export const IDLE_AFTER_MS = 8000;

export function nextProudStyle(cur) {
  const i = PROUD_STYLES.findIndex(([s]) => s === cur);
  return i < 0 ? PROUD_STYLES[0][0] : PROUD_STYLES[(i + 1) % PROUD_STYLES.length][0];
}

// A mood to play when nobody has touched the page for a while: never the resting
// ones (calm, sleep) and never the one that just played.
export function idlePick(last, rand = Math.random) {
  const left = MOODS.filter((m) => m !== 'calm' && m !== 'sleep' && m !== last);
  return left[Math.min(left.length - 1, Math.floor(rand() * left.length))];
}

// Inside an iframe (the case study's embed), or a parent we are not allowed to read.
export function isEmbedded(win) {
  try { return win.top !== win; } catch { return true; }
}

// The Moves row: how he travels in the app, each one played on this page (js/moves.js). He has two
// spots here, 'home' (where he stands, like Today) and 'down' (low, like his spot in a class).
export const MOVES = [['jumpIn', 'Jump in'], ['backOut', 'Back out'], ['closer', 'Come closer'], ['glide', 'Glide']];

// What a tap plays, from wherever he is. A jump that would start from the wrong spot first glides
// him there, so a tap always shows the move it names.
export function planMove(move, where) {
  const other = where === 'home' ? 'down' : 'home';
  switch (move) {
    case 'jumpIn': return where === 'home' ? [{ kind: 'jump', to: 'down' }] : [{ kind: 'glide', to: 'home' }, { kind: 'jump', to: 'down' }];
    case 'backOut': return where === 'down' ? [{ kind: 'jump', to: 'home' }] : [{ kind: 'glide', to: 'down' }, { kind: 'jump', to: 'home' }];
    case 'closer': return [{ kind: 'closer' }];
    case 'glide': return [{ kind: 'glide', to: other }];
    default: return [];
  }
}
