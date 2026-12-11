// Tells Orbit when his canvas really changes size. Uses a ResizeObserver on the element itself
// (so the canvas follows its own box, e.g. when the lab sheet shrinks the stage), and falls back
// to the window's resize event on browsers without one. Calls onSize only when the width, height
// or pixel ratio actually changed, never per frame.
export function watchSize(el, onSize, {
  win = typeof window !== 'undefined' ? window : undefined,
  RO = win && win.ResizeObserver,
} = {}) {
  let last = null;
  const measure = () => {
    const r = el.getBoundingClientRect();
    const dpr = Math.min((win && win.devicePixelRatio) || 1, 2); // capped at 2x (SPEC §8)
    if (last && last.width === r.width && last.height === r.height && last.dpr === dpr) return;
    last = { width: r.width, height: r.height, dpr };
    onSize({ ...last });
  };
  measure();

  if (RO) {
    const ro = new RO(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }
  if (win && win.addEventListener) {
    win.addEventListener('resize', measure);
    return () => win.removeEventListener('resize', measure);
  }
  return () => {};
}
