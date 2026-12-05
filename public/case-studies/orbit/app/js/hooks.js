// Guards for feature hooks, so one broken feature can't freeze Orbit or make a sphere vanish.
export const finite = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);

const okNum = v => Number.isFinite(v);

// Runs each target filter. A filter that throws is removed (logged once); bad numbers are ignored.
export function applyFilters(filters, i, target, geo, log = m => console.warn(m)) {
  let x = target.x, y = target.y;
  for (const fn of filters) {
    try {
      const r = fn(i, { x, y }, geo);
      if (r && okNum(r.x) && okNum(r.y)) { x = r.x; y = r.y; }
    } catch (e) {
      filters.delete(fn);
      log(`Orbit: a target filter threw and was removed: ${e && e.message}`);
    }
  }
  return { x, y };
}

// Sums each force's acceleration. Same rules as applyFilters.
export function sumForces(forces, i, x, y, vx, vy, geo, log = m => console.warn(m)) {
  let ax = 0, ay = 0;
  for (const fn of forces) {
    try {
      const a = fn(i, x, y, vx, vy, geo);
      if (a && okNum(a[0]) && okNum(a[1])) { ax += a[0]; ay += a[1]; }
    } catch (e) {
      forces.delete(fn);
      log(`Orbit: a force threw and was removed: ${e && e.message}`);
    }
  }
  return [ax, ay];
}
