// Calendar-day helpers and the spacing share, used by js/state.js.
// Round 2 removed the exam folders (store, subjects, date quick picks, Orbit's save lines and the
// per-class planned reviews): no user source asked for them (P1). Saved state lives in js/state.js.
//
// Dates are plain calendar days, 'YYYY-MM-DD' in her own time zone, so "tomorrow" is tomorrow
// where she is, whatever the clock says in UTC.

const DAY = 86400000;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ---------- dates ----------
const pad = n => String(n).padStart(2, '0');
export function toISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
// 'YYYY-MM-DD' -> days since 1970 (UTC arithmetic on the calendar date: no clock changes, no time zones)
function dayNumber(iso) {
  const m = typeof iso === 'string' && ISO.exec(iso);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null; // 2026-13-45
  return t / DAY;
}
const fromDayNumber = n => new Date(n * DAY).toISOString().slice(0, 10);
export const isDate = iso => dayNumber(iso) !== null;

export function addDays(iso, n) {
  const d = dayNumber(iso);
  return d === null ? null : fromDayNumber(d + n);
}
export function daysUntil(iso, today = new Date()) {
  const d = dayNumber(iso);
  return d === null ? null : d - dayNumber(toISO(today));
}
// "Fri 20 Nov", or "Tue 5 Jan 2027" when it isn't this year
export function dateLabel(iso, today = new Date()) {
  const d = dayNumber(iso);
  if (d === null) return '';
  const t = new Date(d * DAY);
  const year = t.getUTCFullYear() === today.getFullYear() ? '' : ` ${t.getUTCFullYear()}`;
  return `${WEEKDAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}${year}`;
}
// ---------- spacing ----------
// The gap follows the spacing research (Cepeda et al. 2008): the best gap is about 20–40 % of the
// time to the test when the test is a week away, and a smaller share when it is further off (about
// 5–10 % at a year). Share of the time left, by days to the test (straight lines between these points).
// No time left (today, or gone by): 0, so nothing can be planned from it.
const SHARE = [[7, 0.30], [35, 0.20], [70, 0.15], [365, 0.08]];
export function share(n) {
  if (!(n >= 1)) return 0;
  if (n <= SHARE[0][0]) return SHARE[0][1];
  for (let i = 1; i < SHARE.length; i++) {
    const [n1, s1] = SHARE[i], [n0, s0] = SHARE[i - 1];
    if (n <= n1) return s0 + (s1 - s0) * (n - n0) / (n1 - n0);
  }
  return SHARE[SHARE.length - 1][1];
}
// The review dates for a test on `iso`, studied today. None when there's no room (no date, today,
// tomorrow, gone by). One for a short horizon; two from a week out, the second spaced from the first
// by the same rule. Always at least a day apart and before the test day.
export function reviewDates(iso, today = new Date()) {
  const n = daysUntil(iso, today);
  if (n === null || n < 2) return [];
  const t = toISO(today);
  const d1 = Math.min(n - 1, Math.max(1, Math.round(n * share(n))));
  if (n < 7) return [addDays(t, d1)];
  const left = n - d1, d2 = d1 + Math.max(1, Math.round(left * share(left)));
  return d2 < n ? [addDays(t, d1), addDays(t, d2)] : [addDays(t, d1)];
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// "today", "tomorrow", "Saturday" (within the week), else "Thu 19 Nov"
// "today", "tomorrow", "Saturday" (within the week), else "Thu 19 Nov"
export function reviewLine(iso, today = new Date()) {
  const n = daysUntil(iso, today);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n !== null && n > 1 && n < 7) return DAYS[new Date(dayNumber(iso) * DAY).getUTCDay()];
  return dateLabel(iso, today);
}
