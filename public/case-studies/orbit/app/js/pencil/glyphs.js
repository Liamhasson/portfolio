// Numbers and a few letters for a sketch, written by the pencil (the graphs of the SAT class need
// "(1, 3)", "y = 2x + 1" and "$5" inside the drawing, where the handwritten caption can't go).
// Each glyph is one or two single strokes in a box 1 tall (0 the top of a digit, 1 the baseline), so the
// visible pencil writes them like everything else, stroke by stroke. Only what the classes use.
import { path, place } from './kit.js';

// width, then strokes (M/L/Q/C, absolute in the box)
const G = {
  '0': [0.6, 'M 0.3 0 C 0.05 0 0 0.35 0 0.5 C 0 0.7 0.1 1 0.3 1 C 0.5 1 0.6 0.7 0.6 0.5 C 0.6 0.3 0.5 0 0.3 0'],
  '1': [0.4, 'M 0.08 0.2 L 0.3 0 L 0.3 1'],
  '2': [0.6, 'M 0.05 0.25 C 0.05 0.05 0.3 0 0.4 0.05 C 0.6 0.15 0.55 0.4 0.4 0.55 L 0 1 L 0.6 1'],
  '3': [0.6, 'M 0.05 0.1 C 0.2 -0.02 0.55 0 0.55 0.22 C 0.55 0.4 0.4 0.45 0.25 0.47 C 0.45 0.47 0.6 0.6 0.6 0.75 C 0.6 1 0.2 1.02 0.03 0.88'],
  '4': [0.62, 'M 0.45 1 L 0.45 0 L 0 0.68 L 0.62 0.68'],
  '5': [0.6, 'M 0.55 0 L 0.1 0 L 0.05 0.42 C 0.2 0.35 0.55 0.35 0.58 0.65 C 0.6 0.95 0.3 1.02 0.03 0.9'],
  '6': [0.62, 'M 0.5 0.03 C 0.2 0 0.02 0.3 0.02 0.62 C 0.02 0.9 0.2 1 0.32 1 C 0.5 1 0.6 0.85 0.6 0.68 C 0.6 0.5 0.45 0.4 0.3 0.4 C 0.15 0.4 0.05 0.5 0.03 0.6'],
  '7': [0.6, 'M 0 0 L 0.6 0 L 0.2 1'],
  '8': [0.6, 'M 0.3 0.47 C 0.05 0.42 0.05 0.02 0.3 0 C 0.55 0.02 0.55 0.42 0.3 0.47 C 0 0.52 0 1 0.3 1 C 0.6 1 0.6 0.52 0.3 0.47'],
  '9': [0.6, 'M 0.55 0.35 C 0.5 0.5 0.1 0.5 0.05 0.3 C 0 0.1 0.2 0 0.32 0 C 0.5 0 0.58 0.15 0.58 0.35 L 0.5 1'],
  x: [0.45, 'M 0 0.45 L 0.45 1', 'M 0.45 0.45 L 0 1'],
  y: [0.48, 'M 0 0.45 L 0.23 0.85', 'M 0.48 0.45 L 0.15 1.25'],
  a: [0.45, 'M 0.42 0.55 C 0.3 0.4 0 0.42 0 0.72 C 0 1 0.3 1.02 0.42 0.8', 'M 0.42 0.45 L 0.42 1'],
  m: [0.58, 'M 0 1 L 0 0.45', 'M 0 0.58 C 0.05 0.4 0.26 0.4 0.28 0.56 L 0.28 1', 'M 0.28 0.56 C 0.31 0.4 0.52 0.4 0.56 0.56 L 0.56 1'],
  h: [0.42, 'M 0 0 L 0 1', 'M 0 0.62 C 0.08 0.45 0.38 0.42 0.4 0.62 L 0.4 1'],
  s: [0.42, 'M 0.4 0.5 C 0.3 0.4 0.05 0.42 0.05 0.58 C 0.05 0.75 0.4 0.7 0.4 0.87 C 0.4 1.02 0.1 1.02 0 0.92'],
  '(': [0.3, 'M 0.25 -0.05 C 0.02 0.25 0.02 0.75 0.25 1.05'],
  ')': [0.3, 'M 0.05 -0.05 C 0.28 0.25 0.28 0.75 0.05 1.05'],
  ',': [0.2, 'M 0.1 0.9 L 0.05 1.12'],
  '=': [0.5, 'M 0 0.52 L 0.5 0.52', 'M 0 0.76 L 0.5 0.76'],
  '+': [0.5, 'M 0.25 0.4 L 0.25 0.9', 'M 0 0.65 L 0.5 0.65'],
  '−': [0.45, 'M 0 0.65 L 0.45 0.65'],
  // the beginner warm-up (22 Nov 2026): times smaller than the letter x, a check mark, a question mark
  '×': [0.42, 'M 0.06 0.5 L 0.36 0.82', 'M 0.36 0.5 L 0.06 0.82'],
  '✓': [0.62, 'M 0 0.62 L 0.2 0.92 L 0.62 0.12'],
  '?': [0.45, 'M 0.03 0.22 C 0.05 0 0.42 -0.02 0.42 0.22 C 0.42 0.42 0.22 0.45 0.22 0.68', 'M 0.21 0.92 L 0.23 0.95'],
  '÷': [0.45, 'M 0 0.65 L 0.45 0.65', 'M 0.21 0.43 L 0.24 0.45', 'M 0.21 0.86 L 0.24 0.88'],
  C: [0.6, 'M 0.56 0.12 C 0.42 -0.03 0.05 0 0.03 0.5 C 0.02 0.95 0.4 1.05 0.58 0.88'],
  '$': [0.5, 'M 0.45 0.15 C 0.3 0.05 0.02 0.1 0.05 0.32 C 0.1 0.5 0.5 0.45 0.5 0.7 C 0.52 0.92 0.15 0.95 0 0.85', 'M 0.25 -0.08 L 0.25 1.08'],
  ' ': [0.3],
};
G['-'] = G['−'];
const GAP = 0.12;   // between letters, in glyph heights

/** How wide `text` is when written `size` px tall. */
export function textWidth(text, size) {
  let w = 0;
  for (const ch of String(text)) w += ((G[ch] || G[' '])[0] + GAP) * size;
  return Math.max(0, w - GAP * size);
}

/**
 * `text` written by the pencil with its top-left at (x, y), `size` px tall (digits and capitals' height).
 * o: the strokes' options (accent, fine...). align: 'left' | 'right' | 'center' (x is then that edge or middle).
 */
export function write(text, x, y, size = 14, o = {}, align = 'left') {
  const w = textWidth(text, size);
  let cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  const out = [];
  for (const ch of String(text)) {
    const g = G[ch] || G[' '];
    const [gw, ...strokes] = g;
    if (strokes.length) out.push(...place(strokes.map(d => path(d, { passes: 1, ...o })), { x: cx, y, s: size }));
    cx += (gw + GAP) * size;
  }
  return out;
}
