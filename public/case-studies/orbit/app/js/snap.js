// snap.js: a still picture of part of the page, for the wave to bend.
//
// The method of libraries.dev/waves (distortion-waves, MIT, by Jakub Antalik): copy the DOM into an
// SVG <foreignObject> with each element's computed style written in, canvases as images and the web
// fonts embedded, then load that SVG as an image. Only what differs from a plain element of the same
// kind is written, to keep the picture small and quick to load.

const XH = 'http://www.w3.org/1999/xhtml', SVGNS = 'http://www.w3.org/2000/svg';
// properties that never change how a still picture looks
const SKIP = /^(?:animation|transition|cursor$|pointer-events$|user-select$|-webkit-user-|touch-action$|will-change$|caret-|-webkit-tap-highlight|scroll-|overscroll-|view-|anchor-|position-anchor|position-try|position-area|-webkit-touch-callout|interactivity$|field-sizing$)/;
const LEAVE_OUT = new Set(['script', 'style', 'link', 'meta', 'template', 'noscript', 'iframe', 'head', 'title']);

// what a plain element of each kind looks like, measured once in an empty frame
let sandbox = null;
const plain = new Map();
function plainStyle(tag) {
  if (plain.has(tag)) return plain.get(tag);
  if (!sandbox) {
    sandbox = document.createElement('iframe');
    sandbox.setAttribute('aria-hidden', 'true'); sandbox.tabIndex = -1;
    sandbox.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;border:0;visibility:hidden;pointer-events:none';
    document.body.appendChild(sandbox);
    const d = sandbox.contentDocument; d.open(); d.write('<!doctype html><html><head></head><body></body></html>'); d.close();
  }
  const d = sandbox.contentDocument, el = d.createElement(tag);
  d.body.appendChild(el);
  const cs = sandbox.contentWindow.getComputedStyle(el), out = {};
  for (let i = 0; i < cs.length; i++) out[cs[i]] = cs.getPropertyValue(cs[i]);
  el.remove();
  plain.set(tag, out);
  return out;
}

function styleText(cs, base, extra = '') {
  let s = '';
  for (let i = 0; i < cs.length; i++) {
    const p = cs[i];
    if (p.startsWith('--') || SKIP.test(p)) continue;
    const v = cs.getPropertyValue(p);
    if (v !== base[p]) s += `${p}:${v};`;
  }
  return s + extra;
}

// ::before and ::after, as real elements
function pseudo(src, which) {
  const cs = getComputedStyle(src, which), c = cs.content;
  if (!c || c === 'none' || c === 'normal') return null;
  const el = document.createElementNS(XH, 'span');
  el.setAttribute('style', styleText(cs, plainStyle('span')));
  const text = c.match(/^["'](.*)["']$/);
  if (text) el.textContent = text[1];
  return el;
}

let canvases = [];
function copy(src, hide) {
  if (src.nodeType === 3) return document.createTextNode(src.data);
  if (src.nodeType !== 1) return null;
  const tag = src.localName;
  if (LEAVE_OUT.has(tag) || src.hasAttribute('data-snap-skip')) return null;
  const cs = getComputedStyle(src);
  if (cs.display === 'none') return null;
  if (src.namespaceURI === SVGNS) {
    const out = src.cloneNode(true);
    out.setAttribute('style', `${out.getAttribute('style') || ''};color:${cs.color};width:${cs.width};height:${cs.height}`);
    return out;
  }
  let out, kind = tag;
  if (tag === 'canvas') {
    // an empty box here; the canvas itself is drawn onto the picture afterwards (Safari leaves images
    // inside these pictures out)
    out = document.createElementNS(XH, 'div'); kind = 'div';
    canvases.push(src);
  } else if (tag === 'input' && !src.value && src.placeholder) {
    // an empty field shows its placeholder, in the placeholder's own colour
    out = document.createElementNS(XH, 'div'); kind = 'div';
    const ph = document.createElementNS(XH, 'span');
    const pc = getComputedStyle(src, '::placeholder').color;               // Safari can't say: the field's colour, dimmed
    ph.setAttribute('style', `color:${pc};white-space:nowrap;${pc === cs.color ? 'opacity:.55;' : ''}`);
    ph.textContent = src.placeholder;
    out.setAttribute('style', styleText(cs, plainStyle('div'), 'display:flex;align-items:center;overflow:hidden;'));
    out.appendChild(ph);
    return out;
  } else if (tag === 'img') {
    out = document.createElementNS(XH, 'img');
    try {
      const c = document.createElement('canvas'); c.width = src.naturalWidth || 1; c.height = src.naturalHeight || 1;
      c.getContext('2d').drawImage(src, 0, 0); out.setAttribute('src', c.toDataURL());
    } catch { /* another origin without CORS: left out */ }
  } else {
    out = document.createElementNS(XH, tag);
  }
  if (tag === 'input' || tag === 'textarea' || tag === 'button') {
    for (const a of ['type', 'placeholder', 'disabled']) if (src.hasAttribute(a)) out.setAttribute(a, src.getAttribute(a));
    if (tag === 'input') out.setAttribute('value', src.value);
    if (tag === 'textarea') out.textContent = src.value;
  }
  out.setAttribute('style', styleText(cs, plainStyle(kind), hide.has(src) ? 'visibility:hidden;' : ''));
  if (tag === 'canvas' || tag === 'img' || tag === 'input' || tag === 'textarea') return out;
  const before = pseudo(src, '::before'); if (before) out.appendChild(before);
  for (const ch of src.childNodes) { const c = copy(ch, hide); if (c) out.appendChild(c); }
  const after = pseudo(src, '::after'); if (after) out.appendChild(after);
  return out;
}

// The page's web fonts, embedded once (only the Latin sets), so the picture's text matches the page.
let fonts = null;
const asDataURL = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => r(null); f.readAsDataURL(blob); });
export function embedFonts() {
  if (fonts) return fonts;
  fonts = (async () => {
    let css = '';
    for (const l of document.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis"]')) {
      try { css += await (await fetch(l.href)).text(); } catch { /* offline: the picture uses fallbacks */ }
    }
    const blocks = css.split(/(?=\/\* )/).filter(b => /^\/\* latin \*\//.test(b));
    const out = await Promise.all(blocks.map(async b => {
      const m = b.match(/url\((https:[^)]+)\)/);
      if (!m) return '';
      try { const data = await asDataURL(await (await fetch(m[1])).blob()); return data ? b.replace(m[1], data) : ''; } catch { return ''; }
    }));
    return out.join('\n');
  })();
  return fonts;
}

// A picture of `root` as it sits on the screen, `w` x `h` CSS px at `scale`. hide: elements left as
// empty space (her answer, which stays sharp above the wave). Resolves to a canvas.
export async function snap(root, { w, h, scale = 1, hide = [], background = null } = {}) {
  const css = await embedFonts();
  const r = root.getBoundingClientRect(), body = getComputedStyle(document.body);
  canvases = [];
  const node = copy(root, new Set(hide));
  const drawn = canvases; canvases = [];
  const s = node.getAttribute('style') || '';
  node.setAttribute('style', `${s}position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;transform:none;`);
  const frame = document.createElementNS(XH, 'div');
  frame.setAttribute('style', `position:relative;width:${w}px;height:${h}px;overflow:hidden;background:${background || body.backgroundColor};` + (scale !== 1 ? `transform:scale(${scale});transform-origin:0 0;` : ''));
  const style = document.createElementNS(XH, 'style'); style.textContent = css;
  frame.appendChild(style);
  frame.appendChild(node);
  const pw = Math.round(w * scale), ph = Math.round(h * scale);
  const xml = new XMLSerializer().serializeToString(frame);
  const svg = `<svg xmlns="${SVGNS}" width="${pw}" height="${ph}"><foreignObject x="0" y="0" width="${pw}" height="${ph}">${xml}</foreignObject></svg>`;
  const img = new Image();
  img.decoding = 'async';
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  // the picture, with the page's canvases drawn in where they sit
  const out = document.createElement('canvas'); out.width = pw; out.height = ph;
  const c = out.getContext('2d');
  c.drawImage(img, 0, 0, pw, ph);
  for (const cv of drawn) {
    const b = cv.getBoundingClientRect();
    if (cv.width && cv.height && !hide.includes(cv)) try { c.drawImage(cv, b.left * scale, b.top * scale, b.width * scale, b.height * scale); } catch { /* tainted: left out */ }
  }
  return out;
}
