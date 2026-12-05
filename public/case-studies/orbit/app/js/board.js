// The board (SPEC-CLASS §3.3, §6.1): one big sheet under Orbit, where the class is drawn.
//
// World coordinates are CSS px on the sheet. Each beat is a "block": one sketch with its handwritten
// line under it. Blocks are laid along a trail that drifts mostly down and sometimes sideways, and
// once a block is placed it never moves and is never erased: the view (a camera) drifts instead.
//
// A finished block is rendered once into its own bitmap and from then on only blitted. Only the
// block being drawn is redrawn per frame, and when nothing changes the canvas isn't touched at all.
//
// The pencil renderer and the drawings are the art builder's (js/pencil.js, js/lessons/tree-art.js)
// and are only used through the contract in SPEC-CLASS §6.3.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const clamp01 = x => clamp(x, 0, 1);

// ---------- pure layout ----------
export const PAD = 30;          // margin around a block's bitmap: pencil strokes and the ring reach past the box
const OVERVIEW_PAD = 40;        // air around the whole board in the overview
const RING_OUT = 20;            // the circled line's ring reaches up to 17 px past the box sideways, 12 above and below
const NOTE_GAP = 12;            // between a sketch and its handwritten line
const GAP_Y = 120, GAP_X = 64;  // air between blocks, going down and going sideways
const AIR = 40;                 // no two blocks closer than this
const SIDE_LIMIT = 400;         // the trail never wanders further than this from the middle
// After the first block: down, down, right, down, down, left, and round again.
const DRIFT = ['down', 'down', 'right', 'down', 'down', 'left'];
const SWAY = [0, 26, -18, 8, 22, -24, 12];   // a little sideways play on the way down

// A block from its sketch size (or null: words only) and the measured handwritten line.
export function blockFor(art, note, ring = false) {
  if (!art) return { w: note.w, h: note.h, sketch: null, note: { x: 0, y: 0, w: note.w, h: note.h }, ring };
  const w = Math.max(art.w, note.w), y = art.h + NOTE_GAP;
  return {
    w, h: y + note.h,
    sketch: { x: (w - art.w) / 2, y: 0, w: art.w, h: art.h },
    note: { x: (w - note.w) / 2, y, w: note.w, h: note.h },
    ring,
  };
}

const overlaps = (a, b, m) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;

// Where the next block goes: { x, y } of its top-left corner. placed: the blocks already on the
// sheet ({ x, y, w, h }), in order. index: how many came before. Never overlaps anything.
export function nextSlot(placed, size, index) {
  if (!placed.length) return { x: -size.w / 2, y: 0 };
  const prev = placed[placed.length - 1], pcx = prev.x + prev.w / 2;
  let dir = DRIFT[(index - 1) % DRIFT.length];
  const sideways = sign => pcx + sign * (prev.w / 2 + GAP_X + size.w / 2);
  let cx, y;
  if (dir !== 'down') {
    let sign = dir === 'right' ? 1 : -1;
    if (Math.abs(sideways(sign)) > SIDE_LIMIT) sign = -sign;           // would wander off: go the other way
    if (Math.abs(sideways(sign)) > SIDE_LIMIT) dir = 'down';
    else { cx = sideways(sign); y = prev.y + Math.max(60, prev.h * 0.5); }
  }
  if (dir === 'down') {
    cx = clamp(pcx + SWAY[index % SWAY.length], -SIDE_LIMIT, SIDE_LIMIT);
    y = prev.y + prev.h + GAP_Y;
  }
  const slot = { x: cx - size.w / 2, y, w: size.w, h: size.h };
  for (let guard = 0; guard < 100; guard++) {
    let pushed = false;
    for (const p of placed) if (overlaps(slot, p, AIR)) { slot.y = p.y + p.h + AIR; pushed = true; }
    if (!pushed) break;
  }
  return { x: slot.x, y: slot.y };
}

// How much the view shrinks so a block fits the part of the screen the board can use. Never
// enlarges (the drawings are sized for a phone), and never so far that the handwriting drops under
// 22 px (SPEC-CLASS §5: readability beats charm). If it still doesn't fit, focusPoint() keeps the
// handwritten line in view and lets the top of the sketch go under the top bar.
export const MIN_ZOOM = 22 / 24;
export function fitZoom(block, region, { min = MIN_ZOOM, pad = RING_OUT } = {}) {
  const rw = region.right - region.left, rh = region.bottom - region.top;
  return clamp(Math.min(1, rw / (block.w + 2 * pad), rh / (block.h + 2 * pad)), min, 1);
}

// The world point the camera centres on to show a block: its middle, or, when it is too tall for the
// region at this zoom, the point that puts its bottom (the handwritten line and its ring) just
// inside the bottom of the region.
export function focusPoint(block, region, zoom, pad = RING_OUT) {
  const rh = region.bottom - region.top, x = block.x + block.w / 2;
  if ((block.h + 2 * pad) * zoom <= rh) return { x, y: block.y + block.h / 2, zoom };
  return { x, y: block.y + block.h + pad - rh / 2 / zoom, zoom };
}

// World point -> screen point. The camera's point sits at the centre of the region.
export function toScreen(wx, wy, cam, region) {
  return {
    x: (region.left + region.right) / 2 + (wx - cam.x) * cam.zoom,
    y: (region.top + region.bottom) / 2 + (wy - cam.y) * cam.zoom,
  };
}

// ---------- following the class (the Follow pill) ----------
// Is the beat the class is on in view, with the camera where it is heading (cam: { x, y, zoom })?
// A block that fits must be inside the region (a little slack for the ring and rounding). A block
// too tall for the region counts when its bottom, the handwritten line, is in view: that is how
// focusPoint() shows it.
export function beatInView(block, region, cam, tol = 24) {
  // (no objects made: this runs every frame)
  const cx = (region.left + region.right) / 2, cy = (region.top + region.bottom) / 2, z = cam.zoom;
  const ax = cx + (block.x - cam.x) * z, ay = cy + (block.y - cam.y) * z;
  const bx = cx + (block.x + block.w - cam.x) * z, by = cy + (block.y + block.h - cam.y) * z;
  const sideways = ax >= region.left - tol && bx <= region.right + tol;
  const tall = (block.h + 2 * RING_OUT) * z > region.bottom - region.top;
  if (tall) return sideways && by <= region.bottom + tol && by >= region.top + (region.bottom - region.top) / 3;
  return sideways && ay >= region.top - tol && by <= region.bottom + tol;
}
// Following = the view is not held by her finger, and it is on (or heading to) the class's beat.
// Not following (she looked back, or the view is off the beat for any other reason): the Follow
// pill shows. No beat yet (an empty board): nothing to follow, so no pill.
export function isFollowing({ held, block, region, cam }) {
  if (!block) return true;
  return !held && beatInView(block, region, cam);
}

// How far she can drag the view: the box around everything drawn, plus some slack.
export function panBounds(items, slack = 80) {
  if (!items.length) return null;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const it of items) {
    minX = Math.min(minX, it.x); maxX = Math.max(maxX, it.x + it.w);
    minY = Math.min(minY, it.y); maxY = Math.max(maxY, it.y + it.h);
  }
  return { minX: minX - slack, maxX: maxX + slack, minY: minY - slack, maxY: maxY + slack };
}

// The drifting view: a critically damped spring on x, y and zoom, solved exactly per step.
// A drag (pan) moves it at once and holds it until it is aimed again.
export function createCamera({ reduce = false } = {}) {
  const omega = reduce ? 16 : 5;     // reduced motion: a quick soft step instead of a drift
  const cam = {
    x: 0, y: 0, zoom: 1, moving: false, held: false,
    snap(p) { cam.x = to.x = p.x; cam.y = to.y = p.y; cam.zoom = to.zoom = p.zoom ?? cam.zoom; vel.x = vel.y = vel.zoom = 0; cam.moving = false; cam.held = false; },
    aim(p) {
      to.x = p.x; to.y = p.y; to.zoom = p.zoom ?? to.zoom;
      cam.held = false;
      cam.moving = cam.x !== to.x || cam.y !== to.y || cam.zoom !== to.zoom;
    },
    // moves the view and where it is heading by the same amount, at once (the screen under it moved)
    shift(dx, dy) { cam.x += dx; cam.y += dy; to.x += dx; to.y += dy; },
    pan(dx, dy, bounds) {
      cam.x += dx; cam.y += dy;
      if (bounds) { cam.x = clamp(cam.x, bounds.minX, bounds.maxX); cam.y = clamp(cam.y, bounds.minY, bounds.maxY); }
      vel.x = vel.y = vel.zoom = 0;
      cam.held = true; cam.moving = false;
    },
    step(dt) {
      if (!cam.moving || cam.held || !(dt > 0)) return false;
      const e = Math.exp(-omega * dt);
      let far = false;
      for (const k of KEYS) {
        const d = cam[k] - to[k], c = vel[k] + omega * d;
        cam[k] = to[k] + (d + c * dt) * e;
        vel[k] = (vel[k] - c * omega * dt) * e;
        const tol = k === 'zoom' ? 0.0005 : 0.05;
        if (Math.abs(cam[k] - to[k]) > tol || Math.abs(vel[k]) > tol * 10) far = true;
      }
      if (!far) { for (const k of KEYS) { cam[k] = to[k]; vel[k] = 0; } cam.moving = false; }
      return true;
    },
    get target() { return to; },
  };
  const KEYS = ['x', 'y', 'zoom'];
  const to = { x: 0, y: 0, zoom: 1 }, vel = { x: 0, y: 0, zoom: 0 };
  return cam;
}

// Drawing over time: a short wait (the view is still arriving), the sketch, the handwritten line,
// then the ring around the line. Seconds; speed 2 = twice as fast, 0.6 = the slow pace.
export function timeline({ sketch = 0, note = 0, ring = 0, delay = 0 }, speed = 1) {
  const t = { delay: delay / speed, sketch: sketch / speed, note: note / speed, ring: ring / speed };
  t.total = t.delay + t.sketch + t.note + t.ring;
  return t;
}
const part = (u, len) => (len > 0 ? clamp01(u / len) : 1);
export function phaseAt(tl, t, out = {}) {
  const u = t - tl.delay;
  out.sketch = part(u, tl.sketch);
  out.note = part(u - tl.sketch, tl.note);
  out.ring = part(u - tl.sketch - tl.note, tl.ring);
  out.done = t >= tl.total;
  return out;
}

// ---------- the board itself ----------
export const NOTE_SIZE = 24, NOTE_WIDTH = 300;
export const CAP_MIN = 12;      // the smallest a caption's handwriting is ever drawn on screen, px (task 4 r5)
const RING_S = 0.7, START_DELAY_S = 0.35, FADE_S = 0.25, EMPHASIS_S = 0.7;
const INK = '#dfe2ee', ACCENT = '#ff8a4c';

// pencil: the js/pencil.js module. art: the ART map. onDone(id): a block finished drawing.
export function createBoard({ canvas, pencil, art, reduce = false, onDone = () => {}, makeCanvas = () => document.createElement('canvas') }) {
  const ctx = canvas.getContext('2d');
  const opts = { ink: INK, accent: ACCENT };
  const cam = createCamera({ reduce });
  const items = [];                    // blocks on the sheet, in the order they were drawn
  const byId = new Map();
  let w = 0, h = 0, dpr = 1, newSize = null;
  let region = { left: 0, top: 0, right: 0, bottom: 0 };
  let live = null;                     // the block being drawn
  let focusId = null;
  let away = false;                    // the view was sent to another sketch (lookAt): not following
  let overviewOn = false;              // zoomed out to the whole board
  const tip = { x: 0, y: 0 };
  let dirty = true;
  let fades = null;
  let floor = NaN;                     // nothing is drawn below this (screen px); flow.js sets it to the top of his line
  const captionRects = [], sketchRects = [];   // what the last frame drew, in screen px (for checks)                    // the soft edges of the board's part of the screen (made when it changes)
  let speed = 1;                       // the lab's draw speed: 1, 2 or Infinity (instant)
  const phase = { sketch: 0, note: 0, ring: 0, done: false };
  const pen = { x: 0, y: 0 };

  const sizeOf = it => (it.spec ? { w: it.spec.w, h: it.spec.h } : null);

  // Renders a finished block into its own bitmap, once.
  function bake(it, emphasis) {
    const bmp = makeCanvas();
    bmp.width = Math.ceil((it.w + 2 * PAD) * dpr); bmp.height = Math.ceil((it.h + 2 * PAD) * dpr);
    const b = bmp.getContext('2d');
    b.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
    paint(b, it, 1, 1, 1, emphasis);
    return bmp;
  }
  // Draws a block with its top-left at the origin: sketch, handwritten line, ring.
  function paint(c, it, pSketch, pNote, pRing, emphasis) {
    if (it.block.sketch && pSketch > 0) {
      c.save(); c.translate(it.block.sketch.x, it.block.sketch.y);
      pencil.drawSketch(c, it.spec, pSketch, emphasis ? { ...opts, emphasis } : opts);
      c.restore();
    }
    if (pNote > 0) {
      c.save(); c.translate(it.block.note.x, it.block.note.y);
      pencil.drawNote(c, it.note, pNote, opts);
      c.restore();
    }
    if (it.block.ring && pRing > 0) {
      c.save(); c.translate(it.block.note.x, it.block.note.y);
      pencil.drawRing(c, it.block.note.w, it.block.note.h, pRing, opts);
      c.restore();
    }
  }

  // A caption on its own, at k (CSS px per world px), centred under its block, top where it was.
  function drawCaption(it, sx, sy, z, k, alpha) {
    const nb = it.block.note, cx = sx + (nb.x + nb.w / 2) * z, top = sy + nb.y * z, cw = nb.w * k, ch = nb.h * k;
    // moved sideways off any other block's sketch it would sit on (the trail puts blocks side by side), kept on screen
    let nx = cx - cw / 2;
    const rcx = (region.left + region.right) / 2, rcy = (region.top + region.bottom) / 2;
    for (const o of items) {
      if (o === it || !o.block.sketch) continue;
      const s = o.block.sketch, ox = rcx + (o.x + s.x - cam.x) * z, oy = rcy + (o.y + s.y - cam.y) * z, ow = s.w * z, oh = s.h * z;
      if (!(nx < ox + ow + 4 && ox - 4 < nx + cw && top < oy + oh && oy < top + ch)) continue;
      nx = ox + ow / 2 > cx ? ox - 4 - cw : ox + ow + 4;
    }
    nx = Math.max(4, Math.min(w - 4 - cw, nx));
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * nx, dpr * top);
    pencil.drawNote(ctx, it.note, 1, opts);
    if (it.block.ring) pencil.drawRing(ctx, nb.w, nb.h, 1, opts);
    ctx.restore();
    captionRects.push({ id: it.id, x: nx, y: top, w: nb.w * k, h: nb.h * k, px: NOTE_SIZE * k });
  }

  function aimAt(it) {
    cam.aim(focusPoint(it, region, fitZoom(it, region)));
    dirty = true;
  }
  // The whole board in view: everything drawn, zoomed out to fit the board's part of the screen.
  function aimOverview() {
    const b = panBounds(items, 0);
    if (!b) return false;
    const bw = b.maxX - b.minX, bh = b.maxY - b.minY, rw = region.right - region.left, rh = region.bottom - region.top;
    const zoom = clamp(Math.min(rw / (bw + 2 * OVERVIEW_PAD), rh / (bh + 2 * OVERVIEW_PAD)), 0.08, 1);
    cam.aim({ x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2, zoom });
    dirty = true;
    return true;
  }
  // The pencil's point on the block being drawn (block px), into `tip`; null if there is none
  // (finished, between parts, or a pencil without tips).
  function liveTip() {
    if (!live) return null;
    phaseAt(live.tl, live.t, phase);
    if (phase.done) return null;
    const bl = live.block;
    let p = null, box = null;
    if (bl.sketch && phase.sketch > 0 && phase.sketch < 1 && pencil.sketchTip) { p = pencil.sketchTip(live.spec, phase.sketch, tip); box = bl.sketch; }
    else if (phase.note > 0 && phase.note < 1 && pencil.noteTip) { p = pencil.noteTip(live.note, phase.note, tip); box = bl.note; }
    else if (bl.ring && phase.ring > 0 && phase.ring < 1 && pencil.ringTip) { p = pencil.ringTip(bl.note.w, bl.note.h, phase.ring, tip); box = bl.note; }
    if (!p) return null;
    tip.x = live.x + box.x + p.x; tip.y = live.y + box.y + p.y;
    return tip;
  }
  // A small pencil at the point being drawn: a graphite body leaning up to the right, a sharpened
  // wooden cone, and the point in orange. Screen px. (Watching a drawing helps understanding when
  // something visibly does the drawing: Fiorella & Mayer 2016.)
  function drawPencil(x, y) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(154,161,189,0.95)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + 9, y - 9); ctx.lineTo(x + 30, y - 30); ctx.stroke();
    ctx.fillStyle = 'rgba(223,226,238,0.95)';
    ctx.beginPath(); ctx.moveTo(x + 1.2, y - 1.2); ctx.lineTo(x + 11.6, y - 6.4); ctx.lineTo(x + 6.4, y - 11.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ACCENT;
    ctx.beginPath(); ctx.arc(x + 1.6, y - 1.6, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  function finishLive() {
    if (!live) return false;
    const it = live; live = null;
    it.bitmap = bake(it, it.emphasis);
    it.fade = reduce ? 0 : 1;          // reduced motion: it appears finished, with a short fade
    dirty = true;
    onDone(it.id);
    return true;
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    captionRects.length = 0; sketchRects.length = 0;
    const rcx = (region.left + region.right) / 2, rcy = (region.top + region.bottom) / 2, z = cam.zoom;
    for (const it of items) {
      const sx = rcx + (it.x - cam.x) * z, sy = rcy + (it.y - cam.y) * z;
      if (sx - PAD * z > w || sy - PAD * z > h || sx + (it.w + PAD) * z < 0 || sy + (it.h + PAD) * z < 0) continue;
      if (it.bitmap) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = it.fade;
        const bx = sx - PAD * z, by = sy - PAD * z, bw = (it.w + 2 * PAD) * z, bh = (it.h + 2 * PAD) * z;
        const nb = it.block.note, sk = it.block.sketch;
        // Captions are never drawn smaller than CAP_MIN px on screen (SPEC-CLASS §5, task 4 r5): zoomed out,
        // the sketch keeps the board's zoom and its caption is drawn on its own at a readable size.
        const k = Math.max(z, CAP_MIN / NOTE_SIZE), big = k > z + 1e-4;
        if (sk) sketchRects.push({ id: it.id, x: sx + sk.x * z, y: sy + sk.y * z, w: sk.w * z, h: sk.h * z });
        if (big || (it.noteA < 1 && sk)) {
          // task 4 r4: the caption holding a question's answer is hidden while she answers (D57).
          const cut = sk ? sy + (nb.y - 14) * z : by;          // above the caption and its ring (the ring reaches 12 px above it)
          if (sk) { ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, cut - by); ctx.clip(); ctx.drawImage(it.bitmap, bx, by, bw, bh); ctx.restore(); }
          if (it.noteA > 0.01) {
            if (big) drawCaption(it, sx, sy, z, k, it.fade * it.noteA);
            else {
              ctx.save(); ctx.globalAlpha = it.fade * it.noteA; ctx.beginPath(); ctx.rect(bx, cut, bw, by + bh - cut); ctx.clip();
              ctx.drawImage(it.bitmap, bx, by, bw, bh); ctx.restore();
              captionRects.push({ id: it.id, x: sx + nb.x * z, y: sy + nb.y * z, w: nb.w * z, h: nb.h * z, px: NOTE_SIZE * z });
            }
          }
        } else {
          ctx.drawImage(it.bitmap, bx, by, bw, bh);
          captionRects.push({ id: it.id, x: sx + nb.x * z, y: sy + nb.y * z, w: nb.w * z, h: nb.h * z, px: NOTE_SIZE * z });
        }
        if (it.over) { ctx.globalAlpha = it.fade * it.over.a; ctx.drawImage(it.over.bitmap, sx - PAD * z, sy - PAD * z, (it.w + 2 * PAD) * z, (it.h + 2 * PAD) * z); }
        ctx.globalAlpha = 1;
      } else if (it === live) {
        phaseAt(it.tl, it.t, phase);
        ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * sx, dpr * sy);
        paint(ctx, it, phase.sketch, phase.note, phase.ring, it.emphasis);
        const t = liveTip();
        if (t) drawPencil(rcx + (t.x - cam.x) * z, rcy + (t.y - cam.y) * z);
      }
    }
    // Earlier sketches fade out before they would run under the top bar, or under Orbit and his line.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    if (!fades) fades = [fadeFill(region.top - 8, region.top + 24, 1, 0), fadeFill(region.bottom - 28, region.bottom, 0, 1)];
    if (fades[0]) { ctx.fillStyle = fades[0]; ctx.fillRect(0, 0, w, region.top + 24); }
    // gone by the bottom of the region (Orbit's top), so nothing of the board shows behind him mid-move (task 4 r5)
    if (fades[1]) { ctx.fillStyle = fades[1]; ctx.fillRect(0, region.bottom - 28, w, h - region.bottom + 28); }
    // a hard floor (the top of Orbit's line, from flow.js): nothing of the board is ever drawn over his words,
    // even mid-move while the region and the camera are still catching up (task 4 r5)
    if (Number.isFinite(floor) && floor < h) { ctx.fillStyle = '#000'; ctx.fillRect(0, floor, w, h - floor); }
    ctx.globalCompositeOperation = 'source-over';
  }
  function fadeFill(y0, y1, a0, a1) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    if (!g) return null;
    g.addColorStop(0, `rgba(0,0,0,${a0})`); g.addColorStop(1, `rgba(0,0,0,${a1})`);
    return g;
  }

  return {
    camera: cam,
    get items() { return items; },
    get drawing() { return !!live; },
    // the beat the class is on, and whether the view is on it (see isFollowing)
    get focusId() { return focusId; },
    get following() {
      const it = byId.get(focusId);
      return !it || (!cam.held && !away && beatInView(it, region, cam.target));
    },
    get overviewing() { return overviewOn; },
    setFloor(y) { const f = Number.isFinite(y) ? y : NaN; if (f !== floor && !(Number.isNaN(f) && Number.isNaN(floor))) { floor = f; dirty = true; } },
    get drawn() { return { captions: captionRects.map(r => ({ ...r })), sketches: sketchRects.map(r => ({ ...r })) }; },
    // Hide the caption of one block (id), or none (null). Every other caption is shown. (task 4 r4, D57)
    hideNote(id) {
      for (const it of items) it.noteTo = it.id === id && it.block.sketch ? 0 : 1;
      dirty = true;
    },
    noteShown: id => { const it = byId.get(id); return it ? it.noteA : null; },
    // Zoom out to the whole board. False if nothing is drawn yet.
    overview() {
      if (!items.length) return false;
      overviewOn = true; away = false;
      return aimOverview();
    },
    // The sketch at a screen point (for a tap in the overview), or null.
    itemAt(x, y) {
      const rcx = (region.left + region.right) / 2, rcy = (region.top + region.bottom) / 2, z = cam.zoom;
      const wx = cam.x + (x - rcx) / z, wy = cam.y + (y - rcy) / z, m = 12 / z;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (wx >= it.x - m && wx <= it.x + it.w + m && wy >= it.y - m && wy <= it.y + it.h + m) return it.id;
      }
      return null;
    },
    // Glide to an earlier sketch to look at it. The class stays on its own beat, so this is
    // "looking back" (Follow brings the view home).
    lookAt(id) {
      const it = byId.get(id);
      if (!it) return;
      overviewOn = false;
      away = id !== focusId;
      aimAt(it);
    },
    // Where the sketch being drawn is on screen right now (into `out`), or null if none is.
    liveRect(out) {
      if (!live) return null;
      const cx = (region.left + region.right) / 2, cy = (region.top + region.bottom) / 2, z = cam.zoom;
      out.left = cx + (live.x - cam.x) * z; out.top = cy + (live.y - cam.y) * z;
      out.right = out.left + live.w * z; out.bottom = out.top + live.h * z;
      return out;
    },
    // Follow: back to the beat the class is on (the view glides; she let go of it).
    follow() { const it = byId.get(focusId); overviewOn = false; away = false; if (it) aimAt(it); },
    get speed() { return speed; },
    set speed(v) { speed = v; if (live) { if (!Number.isFinite(v)) finishLive(); else live.tl = timeline(live.dur, v * live.pace); } },

    // called from a ResizeObserver; applied at the start of the next frame so there's no blank flash
    setSize(sz) { newSize = sz; dirty = true; },
    // the part of the screen the board can use (between the top bar and Orbit)
    setRegion(r) {
      if (r.left === region.left && r.top === region.top && r.right === region.right && r.bottom === region.bottom) return;
      // The camera's point sits at the centre of the region, so a new region would slide the whole
      // sheet. Shift the camera the other way: what is on screen stays exactly where it is.
      const z = cam.zoom || 1;
      cam.shift(((r.left + r.right) - (region.left + region.right)) / 2 / z, ((r.top + r.bottom) - (region.top + region.bottom)) / 2 / z);
      region = { ...r };
      fades = null;
      dirty = true;
      // Then move the view only if the sketch in focus no longer fits (Orbit moved up into it, say).
      if (overviewOn) { aimOverview(); return; }
      const it = byId.get(focusId);
      if (!it || cam.held || away) return;
      const to = cam.target, want = focusPoint(it, region, fitZoom(it, region));
      const top = (region.top + region.bottom) / 2 + (it.y - to.y) * to.zoom, left = (region.left + region.right) / 2 + (it.x - to.x) * to.zoom;
      const m = RING_OUT * to.zoom, tall = (it.h + 2 * RING_OUT) * to.zoom > region.bottom - region.top;
      const fits = want.zoom === to.zoom && (tall ? Math.abs(want.y - to.y) < 0.5 : top >= region.top + m)
        && top + it.h * to.zoom <= region.bottom - m && left >= region.left + m && left + it.w * to.zoom <= region.right - m;
      if (!fits) aimAt(it);
    },

    // Puts a new block on the sheet at the next spot on the trail and starts drawing it.
    // b: { id, art, note, ring, pace } from the class step. instant: already finished (the lab's jump).
    add(b, { instant = false } = {}) {
      if (byId.has(b.id)) return byId.get(b.id);
      const spec = b.art ? art[b.art] : null;
      const note = pencil.layoutNote(ctx, b.note, { size: NOTE_SIZE, maxWidth: NOTE_WIDTH });
      const block = blockFor(spec, note, !!b.ring);
      const slot = nextSlot(items, block, items.length);
      const pace = b.pace === 'slow' ? 0.6 : 1;
      const dur = { sketch: spec ? pencil.sketchDuration(spec) : 0, note: pencil.noteDuration(b.note), ring: b.ring ? RING_S : 0, delay: START_DELAY_S };
      const it = {
        id: b.id, spec, note, block, x: slot.x, y: slot.y, w: block.w, h: block.h,
        pace, dur, tl: timeline(dur, (Number.isFinite(speed) ? speed : 1) * pace), t: 0,
        bitmap: null, fade: 1, over: null, emphasis: null, noteA: 1, noteTo: 1,
      };
      if (live) finishLive();
      items.push(it); byId.set(it.id, it);
      live = it;
      if (instant || reduce || !Number.isFinite(speed)) finishLive();
      if (instant) it.fade = 1;
      dirty = true;
      return it;
    },
    has: id => byId.has(id),

    // The view glides to a block (and lets go of a drag).
    focus(id, { snap = false } = {}) {
      const it = byId.get(id);
      if (!it) return;
      focusId = id;
      overviewOn = false; away = false;
      if (snap) cam.snap(focusPoint(it, region, fitZoom(it, region)));
      else aimAt(it);
      dirty = true;
    },
    // The view drifts on to blank sheet: 'down' past the last sketch, 'up' back above the first.
    drift(dir) {
      focusId = null;
      const span = ((newSize ? newSize.height : h) / Math.max(cam.zoom, 0.6)) * 1.15;
      const b = panBounds(items, 0);
      if (!b) return;
      cam.aim({ x: cam.target.x, y: dir === 'up' ? b.minY - span : b.maxY + span, zoom: cam.target.zoom });
      dirty = true;
    },
    // Tap on the board: the sketch being drawn is finished at once. True if there was one.
    finish: finishLive,

    // An old sketch drawn over again with something picked out (the smoke, in orange).
    // Nothing is erased: the new drawing fades in on top of the old one.
    emphasise(id, emphasis) {
      const it = byId.get(id);
      if (!it || it.emphasis === emphasis) return;
      it.emphasis = emphasis;
      if (it === live) return;
      it.over = { bitmap: bake(it, emphasis), a: reduce ? 1 : 0 };
      dirty = true;
    },

    // One finger drags the view to look back. dx, dy in screen px.
    pan(dx, dy) {
      const b = panBounds(items, 120);
      if (!b) return;
      overviewOn = false;
      cam.pan(-dx / cam.zoom, -dy / cam.zoom, b);
      dirty = true;
    },

    // Wipes the sheet (only when it is out of view: leaving for home, or starting over).
    clear() {
      items.length = 0; byId.clear(); live = null; focusId = null; overviewOn = false; away = false;
      cam.snap({ x: 0, y: 0, zoom: 1 });
      dirty = true;
    },

    // Where the pencil roughly is on screen right now (so Orbit can watch it), or null.
    penPoint() {
      if (!live) return null;
      const rcx0 = (region.left + region.right) / 2, rcy0 = (region.top + region.bottom) / 2;
      const t = liveTip();
      if (t) { pen.x = rcx0 + (t.x - cam.x) * cam.zoom; pen.y = rcy0 + (t.y - cam.y) * cam.zoom; return pen; }
      if (phase.done || pencil.sketchTip) return null;   // a real pencil between parts: no tip. A stand-in: a guess below
      phaseAt(live.tl, live.t, phase);
      const rcx = (region.left + region.right) / 2, rcy = (region.top + region.bottom) / 2, z = cam.zoom;
      const inSketch = live.block.sketch && phase.sketch < 1;
      const box = inSketch ? live.block.sketch : live.block.note;
      const p = inSketch ? phase.sketch : phase.note;
      pen.x = rcx + (live.x + box.x + box.w * (0.15 + 0.7 * p) - cam.x) * z;
      pen.y = rcy + (live.y + box.y + box.h * 0.5 - cam.y) * z;
      return pen;
    },

    // Once per frame, with real seconds. Returns true if it drew.
    frame(dt) {
      if (newSize) {
        ({ width: w, height: h, dpr } = newSize); newSize = null;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        dirty = true;
      }
      if (!(dt > 0)) dt = 0;
      if (cam.step(dt)) dirty = true;
      for (const it of items) if (it.noteA !== it.noteTo) {
        it.noteA = reduce ? it.noteTo : it.noteTo > it.noteA ? Math.min(it.noteTo, it.noteA + dt / 0.25) : Math.max(it.noteTo, it.noteA - dt / 0.12);
        dirty = true;
      }
      if (live) {
        live.t += dt; dirty = true;
        if (live.t >= live.tl.total) finishLive();
      }
      for (const it of items) {
        if (it.fade < 1) { it.fade = Math.min(1, it.fade + dt / FADE_S); dirty = true; }
        if (it.over) {
          it.over.a = Math.min(1, it.over.a + dt / EMPHASIS_S); dirty = true;
          if (it.over.a >= 1) { it.bitmap = it.over.bitmap; it.over = null; }
        }
      }
      if (!dirty) return false;
      dirty = false;
      draw();
      return true;
    },
  };
}

// Waits for the handwriting font, so lines are measured in the font they are drawn in. A blocked
// or slow font can't hang the class: after the timeout it goes on with the fallback.
export function fontsReady(fonts, family, { ms = 1500, size = NOTE_SIZE } = {}) {
  if (!fonts || typeof fonts.load !== 'function') return Promise.resolve(false);
  const load = Promise.all([fonts.load(`500 ${size}px "${family}"`), fonts.load(`700 ${size}px "${family}"`)])
    .then(r => r.every(list => list && list.length > 0), () => false);
  return Promise.race([load, new Promise(res => setTimeout(() => res(false), ms))]);
}
