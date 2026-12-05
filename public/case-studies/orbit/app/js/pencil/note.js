// Handwritten lines. "*word*" marks the one bolder key word (it may be a short phrase). The words are laid out
// once (wrapped to a width), then written on left to right, line by line; the key word is underlined by hand last.
// Readability comes first: the letters themselves are the font, crisp, with no wobble.
//
// For an equation (Go deeper): "_12" writes 12 as a subscript (smaller, lower), and "→{light}" is an arrow the
// pencil draws, with "light" written small above it. The font is never asked for ₂ or → (Caveat may not have them).
import { rng, hash, roughLine } from './hand.js';
import { compileMarks } from './compile.js';
import { paint } from './paint.js';

export const FONT = 'Caveat';
const INK = '#dfe2ee', ACCENT = '#ff8a4c';

// writing time, in letters: a space, a new line, an underline, a drawn arrow
const SPACE = 0.6, BREAK = 2, UNDER = 5, ARROW = 3;
const SUB = 0.62;                  // a subscript's size, against the letters
const ARROW_W = 1.6, LABEL = 0.5;  // the arrow's length and its label's size, in letter sizes
const fontOf = (key, size) => `${key ? 700 : 500} ${Math.round(size * 100) / 100}px ${FONT}, cursive`;

/**
 * Text to words, each a list of runs { text, key, group, sub, arrow, label }. Stars, "_" and "{…}" are removed;
 * `group` numbers each key phrase; `sub` marks subscript digits; an `arrow` run is drawn, `label` written above it.
 */
export function parseNote(text) {
  const words = [], chars = [...String(text ?? '')];
  let cur = null, key = false, group = 0, sub = false;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '*') { key = !key; if (key) group++; continue; }
    if (ch === '_') { sub = true; continue; }
    if (sub && !/[0-9]/.test(ch)) sub = false;           // a subscript is the digits right after "_"
    if (/\s/.test(ch)) { cur = null; continue; }
    if (!cur) words.push(cur = { runs: [] });
    if (ch === '→') {
      let label = '';
      if (chars[i + 1] === '{') {
        const end = chars.indexOf('}', i + 2);
        if (end > 0) { label = chars.slice(i + 2, end).join(''); i = end; }
      }
      cur.runs.push({ text: '→', key, group: key ? group : 0, sub: false, arrow: true, label });
      continue;
    }
    const last = cur.runs.at(-1);
    if (last && !last.arrow && last.key === key && last.group === (key ? group : 0) && last.sub === sub) last.text += ch;
    else cur.runs.push({ text: ch, key, group: key ? group : 0, sub, arrow: false, label: '' });
  }
  return words;
}
const unitsOf = run => (run.arrow ? ARROW : run.text.length);

/**
 * Lay a line of handwriting out. Returns the note drawNote takes:
 * { w, h, size, lineHeight, baseline, lines, underlines, units }. w and h are its box in CSS px, from (0, 0).
 */
export function layoutNote(ctx, text, { size = 24, maxWidth = 300 } = {}) {
  const words = parseNote(text);
  const lineHeight = Math.round(size * 1.25), baseline = Math.round(size * 0.84);
  const lines = [[]];
  let x = 0, w = 0, units = 0;
  ctx.save();
  ctx.font = fontOf(false, size);
  const space = ctx.measureText(' ').width;
  for (const word of words) {
    let ww = 0;
    for (const run of word.runs) {
      if (run.arrow) { run.w = Math.round(size * ARROW_W); run.adv = [0, run.w]; ww += run.w; continue; }
      ctx.font = fontOf(run.key, run.sub ? size * SUB : size);
      run.adv = [0];   // where each letter ends, so a word can be written on letter by letter without moving
      for (let i = 1; i <= run.text.length; i++) run.adv.push(ctx.measureText(run.text.slice(0, i)).width);
      run.w = run.adv[run.text.length];
      ww += run.w;
    }
    let line = lines[lines.length - 1];
    if (line.length) {
      if (x + ww > maxWidth) { lines.push(line = []); x = 0; units += BREAK; }
      else units += SPACE;
    }
    for (const run of word.runs) {
      const n = unitsOf(run);
      line.push({ text: run.text, key: run.key, group: run.group, sub: run.sub, arrow: run.arrow, label: run.label, x, w: run.w, adv: run.adv, u0: units, u1: units + n });
      units += n;
      x += run.w;
    }
    w = Math.max(w, x);
    x += space;
  }
  ctx.restore();

  // the key word's underline: one per key phrase per line, drawn after the writing. A single confident stroke
  // (no second strand coming and going: under a word that reads as a dashed line), then a lighter return.
  const underlines = [], seed = hash(`${text}|${size}`);
  lines.forEach((line, li) => {
    let open = null;
    const close = () => {
      if (!open) return;
      const R = rng(seed + underlines.length * 97 + 1), y = li * lineHeight + baseline + size * 0.17;
      const a = [open.x0 - size * 0.04, y + (R() - 0.5) * size * 0.05], b = [open.x1 + size * 0.06, y - size * 0.03 + (R() - 0.5) * size * 0.05];
      const marks = [
        { pts: roughLine(a, b, R, [0.5, 2.5], 0.8), layer: 'detail', alpha: 1.15, accent: true, tag: null, bold: true },
        { pts: roughLine([a[0] + (b[0] - a[0]) * 0.12, a[1] + 1.1], [b[0], b[1] + 0.9], R, [0, 1.5], 0.8), layer: 'detail', alpha: 0.7, accent: true, tag: null, bold: false },
      ];
      underlines.push({ line: li, x0: open.x0, x1: open.x1, y, compiled: compileMarks(marks, seed + underlines.length), u0: 0, u1: 0 });
      open = null;
    };
    for (const run of line) {
      if (run.key && open && open.group === run.group) open.x1 = run.x + run.w;
      else { close(); if (run.key) open = { group: run.group, x0: run.x, x1: run.x + run.w }; }
    }
    close();
  });
  for (const u of underlines) { units += 1; u.u0 = units; units += UNDER; u.u1 = units; }

  // a drawn arrow: a shaft along the middle of the letters, then the two strokes of its head
  lines.forEach((line, li) => line.forEach(run => {
    if (!run.arrow) return;
    const R = rng(seed + 31 + Math.round(run.x)), y = li * lineHeight + baseline - size * 0.3;
    const x0 = run.x + size * 0.12, x1 = run.x + run.w - size * 0.12, hd = size * 0.24;
    run.compiled = compileMarks([
      { pts: roughLine([x0, y + 0.4], [x1, y], R, [0.3, 1.2], 0.6), layer: 'line', alpha: 1, accent: false, tag: null, bold: true },
      { pts: roughLine([x1 - hd, y - hd * 0.8], [x1 + 0.6, y], R, [0, 0.6], 0.5), layer: 'line', alpha: 1, accent: false, tag: null, bold: true },
      { pts: roughLine([x1 + 0.6, y], [x1 - hd, y + hd * 0.8], R, [0, 0.6], 0.5), layer: 'line', alpha: 1, accent: false, tag: null, bold: true },
    ], seed + 31 + Math.round(run.x));
    run.labelY = y - size * 0.22;
    run.tipY = y;
    if (run.label) {
      ctx.save(); ctx.font = fontOf(false, size * LABEL);
      run.labelW = ctx.measureText(run.label).width;
      ctx.restore();
    } else run.labelW = 0;
  }));

  return { w: Math.ceil(w), h: lines.length * lineHeight, size, lineHeight, baseline, lines, underlines, units: units || 1, text };
}

/** Seconds to write a line at a natural pace. */
export function noteDuration(text) {
  let n = 0, key = false, label = false;
  for (const ch of String(text ?? '')) {
    if (ch === '{') { label = true; continue; }
    if (ch === '}') { label = false; continue; }
    if (label || ch === '_') continue;          // an arrow's label is written within the arrow's own time
    if (ch === '*') { key = true; continue; }
    n += /\s/.test(ch) ? SPACE : ch === '→' ? ARROW : 1;
  }
  return +(0.35 + (n + (key ? UNDER : 0)) * 0.036).toFixed(3);
}

/** Write a laid-out note up to `progress` (0..1). (0, 0) is the note's top-left. */
export function drawNote(ctx, note, progress, opts = {}) {
  const p = Math.max(0, Math.min(1, progress));
  if (!(p > 0)) return;
  const ink = opts.ink ?? INK, accent = opts.accent ?? ACCENT, shown = p * note.units, size = note.size;
  ctx.save();
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  outer: for (let li = 0; li < note.lines.length; li++) {
    const y = li * note.lineHeight + note.baseline;
    for (const run of note.lines[li]) {
      if (run.u0 >= shown) break outer;
      if (run.arrow) { drawArrow(ctx, run, (shown - run.u0) / (run.u1 - run.u0), size, ink); continue; }
      const fs = run.sub ? size * SUB : size, ry = run.sub ? y + size * 0.2 : y;
      ctx.font = fontOf(run.key, fs);
      ctx.fillStyle = run.key ? accent : ink;
      if (run.u1 <= shown) { ctx.fillText(run.text, run.x, ry); continue; }
      // the word being written: shown up to the pencil's tip
      const f = shown - run.u0, n = Math.floor(f), edge = run.adv[n] + (f - n) * (run.adv[n + 1] - run.adv[n]);
      ctx.save();
      ctx.beginPath();
      ctx.rect(run.x - size * 0.2, ry - fs, edge + size * 0.2, fs * 1.5);
      ctx.clip();
      ctx.fillText(run.text, run.x, ry);
      ctx.restore();
    }
  }
  for (const u of note.underlines) {
    if (shown <= u.u0) continue;
    paint(ctx, u.compiled, (shown - u.u0) / (u.u1 - u.u0), () => ({ color: accent }));
  }
  ctx.restore();
}

// The arrow is drawn on in its turn (the first two thirds), then its label is written above it.
export const ARROW_DRAW = 0.66;   // the share of the arrow's time spent on its strokes (js/pencil.js follows it)
function drawArrow(ctx, run, p, size, ink) {
  const t = Math.max(0, Math.min(1, p));
  if (run.compiled) paint(ctx, run.compiled, Math.min(1, t / ARROW_DRAW), () => ({ color: ink }));
  if (!run.label || t <= ARROW_DRAW) return;
  const ls = size * LABEL, f = (t - ARROW_DRAW) / (1 - ARROW_DRAW);
  ctx.font = fontOf(false, ls);
  ctx.fillStyle = ink;
  const w = run.labelW, x = run.x + (run.w - w) / 2;
  if (f >= 1) { ctx.fillText(run.label, x, run.labelY); return; }
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 2, run.labelY - ls, w * f + 2, ls * 1.5);
  ctx.clip();
  ctx.fillText(run.label, x, run.labelY);
  ctx.restore();
}
