// Draws a compiled drawing onto a canvas at a given progress. This is all a frame does: fade the washes in, then
// walk each bucket's runs up to `p`, one canvas stroke per bucket. A finished drawing (p = 1) reuses a Path2D
// built once per bucket.

const HAS_PATH2D = typeof Path2D !== 'undefined';

function trace(path, b, p) {
  const { xyt, start, runs } = b;
  for (let r = 0; r < runs; r++) {
    let o = start[r];
    const end = start[r + 1];
    let x = xyt[o], y = xyt[o + 1], t = xyt[o + 2];
    if (t >= p) break;                        // runs are in the order they start: nothing later is visible yet
    path.moveTo(x, y);
    for (o += 3; o < end; o += 3) {
      const x1 = xyt[o], y1 = xyt[o + 1], t1 = xyt[o + 2];
      if (t1 <= p) { path.lineTo(x1, y1); x = x1; y = y1; t = t1; continue; }
      const f = (p - t) / (t1 - t);           // the pencil's tip: part of the way along this step
      path.lineTo(x + (x1 - x) * f, y + (y1 - y) * f);
      break;
    }
  }
}

function outline(path, xy) {
  path.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) path.lineTo(xy[i], xy[i + 1]);
  path.closePath();
}

/**
 * Paint a compiled drawing. `look(part)` returns { color, alpha = 1, width = 1 } (the last two multiply) for a
 * bucket or a wash. Leaves the canvas state as it found it; the caller's globalAlpha is respected.
 */
export function paint(ctx, compiled, progress, look) {
  const p = Math.max(0, Math.min(1, progress));
  if (!(p > 0)) return;
  ctx.save();
  const ga = ctx.globalAlpha;
  for (const w of compiled.washes) {
    if (w.t0 >= p) continue;
    const l = look(w), k = Math.min(1, (p - w.t0) / (w.t1 - w.t0));
    ctx.fillStyle = l.color;
    ctx.globalAlpha = ga * Math.min(1, w.alpha * (l.alpha ?? 1)) * k * (2 - k);   // rubbed in: quick at first, then settling
    if (HAS_PATH2D) { if (!w.path) outline(w.path = new Path2D(), w.xy); ctx.fill(w.path); }
    else { ctx.beginPath(); outline(ctx, w.xy); ctx.fill(); }
  }
  ctx.lineCap = 'butt'; ctx.lineJoin = 'bevel';
  for (const b of compiled.buckets) {
    if (b.t0 >= p) continue;
    const l = look(b);
    ctx.strokeStyle = l.color;
    ctx.globalAlpha = ga * Math.min(1, b.alpha * (l.alpha ?? 1));
    ctx.lineWidth = b.width * (l.width ?? 1);
    if (p >= 1 && HAS_PATH2D) {
      if (!b.path) trace(b.path = new Path2D(), b, 2);
      ctx.stroke(b.path);
    } else {
      ctx.beginPath();
      trace(ctx, b, p >= 1 ? 2 : p);
      ctx.stroke();
    }
  }
  ctx.restore();
}
