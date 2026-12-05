// Frame-rate meter for the lab badge: average fps and slow frames over the last few seconds.
// Gaps over pauseMs are a paused page (tab hidden, phone locked), not a slow frame, so they're skipped.
export function createFpsMeter({ windowMs = 5000, slowMs = 20, pauseMs = 500 } = {}) {
  const gaps = []; // { t, gap } – one per frame after the first
  let last = null;
  return {
    tick(now) {
      if (last !== null && now - last <= pauseMs) gaps.push({ t: now, gap: now - last });
      last = now;
      while (gaps.length && gaps[0].t < now - windowMs) gaps.shift();
    },
    stats() {
      if (!gaps.length) return { fps: 0, slow: 0 };
      let sum = 0, slow = 0;
      for (const g of gaps) { sum += g.gap; if (g.gap > slowMs) slow++; }
      return { fps: sum > 0 ? Math.round(gaps.length / (sum / 1000)) : 0, slow };
    },
  };
}
