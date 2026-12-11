// The Path tab (Liam, 18 Nov 2026, option B): her road from today to the test date. Pure arithmetic she
// can check: the classes that are built and not done yet, a mock test before the date, and the days
// left. Never a readiness percentage and never a predicted score.
//
// pace: classes (steps) a week that count as sustainable. If what's left fits at that pace she's on
// track; if not, she's behind, and the plan says how many this week would catch her up (a plan, not a
// warning: the page shows it in orange, never red).
import { addDays, daysUntil, toISO } from './exams.js';

export const PACE = 2;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = iso => { const d = new Date(`${iso}T12:00:00`); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
// the Monday of the week that holds `iso`
function monday(iso) {
  const d = new Date(`${iso}T12:00:00`), back = (d.getDay() + 6) % 7;
  return addDays(iso, -back);
}

// The mock test (19 Nov 2026): done once she has finished one (mockAt) on or after the day she last
// finished a class (classAt). A class finished after it puts it back on the road, with the day she last
// took it (taken), because the mock test asks about everything so far.

/**
 * classes: [{ id, title, ready }] in the order to take them; done: ids finished; date: the test day or
 * null; today: a Date or 'YYYY-MM-DD'; mockAt / classAt: 'YYYY-MM-DD' or null.
 * Returns { status, daysLeft, left, thisWeek, steps, line }.
 *   status  'no-date' | 'passed' | 'waiting' | 'done' | 'on-track' | 'behind'
 *   steps   [{ id, title, kind: 'class' | 'mock' | 'test', state: 'done' | 'next' | 'later' | 'soon' | 'end', when, taken? }]
 */
export function pathPlan({ classes = [], done = [], date = null, today = new Date(), pace = PACE, mockAt = null, classAt = null } = {}) {
  const t = typeof today === 'string' ? today : toISO(today);
  const isDone = new Set(done);
  const todo = classes.filter(c => c.ready && !isDone.has(c.id));
  const anyReady = classes.some(c => c.ready);
  const mockDone = anyReady && !!mockAt && (!classAt || mockAt >= classAt);
  const left = todo.length + (anyReady && !mockDone ? 1 : 0);         // + the mock test before the date
  const daysLeft = date ? daysUntil(date, new Date(`${t}T12:00:00`)) : null;
  const weeks = daysLeft === null ? null : Math.max(1, Math.ceil(daysLeft / 7));
  const need = weeks ? left / weeks : 0;
  // waiting: classes are planned but none of them is built yet, so there is nothing to pace (not "done")
  const status = daysLeft === null ? 'no-date' : daysLeft < 0 ? 'passed' : classes.length && !anyReady ? 'waiting' : left === 0 ? 'done' : need <= pace ? 'on-track' : 'behind';
  const thisWeek = status === 'behind' ? Math.ceil(need) : Math.min(left, pace);

  // when each remaining step falls, at the pace that covers it (never slower than the sustainable one)
  const per = Math.max(pace, Math.ceil(need) || pace);
  const week0 = monday(t);
  const whenOf = k => {
    const w = Math.floor(k / per);
    if (w === 0) return 'This week';
    if (w === 1) return 'Next week';
    return `Week of ${short(addDays(week0, 7 * w))}`;
  };
  const steps = [];
  let k = 0, nextSet = false;
  for (const c of classes) {
    if (isDone.has(c.id)) { steps.push({ id: c.id, title: c.title, kind: 'class', state: 'done', when: 'Done' }); continue; }
    if (!c.ready) { steps.push({ id: c.id, title: c.title, kind: 'class', state: 'soon', when: 'Coming soon' }); continue; }
    steps.push({ id: c.id, title: c.title, kind: 'class', state: nextSet ? 'later' : 'next', when: daysLeft === null ? (nextSet ? 'Later' : 'Next') : whenOf(k) });
    nextSet = true; k++;
  }
  if (mockDone) steps.push({ id: 'mock', title: 'Mock test', kind: 'mock', state: 'done', when: 'Done', taken: mockAt });
  else if (anyReady) steps.push({ id: 'mock', title: 'Mock test', kind: 'mock', state: nextSet ? 'later' : 'next', when: daysLeft === null ? 'Before the test' : whenOf(k), ...(mockAt ? { taken: mockAt } : {}) });
  if (date) steps.push({ id: 'test', title: 'The test', kind: 'test', state: 'end', when: short(date) });

  // Orbit's voice (Liam, 19 Nov 2026, the Knowie persona): the plan is theirs together ("we"), never a
  // warning. What's left is said as what it is: classes and the mock test, not "steps".
  const n = (x, one, many) => `${x} ${x === 1 ? one : many}`;
  const word = x => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][x] || String(x);
  const what = todo.length ? [n(todo.length, 'class', 'classes'), anyReady && !mockDone ? 'the mock test' : ''].filter(Boolean).join(' and ')
    : 'just the mock test';        // with nothing else left (on-track or behind needs something left)
  const line = status === 'no-date' ? "Tell me the date and I'll plan the way there."
    : status === 'passed' ? "Your date's gone by. If it moved, tell me the new one."
      : status === 'waiting' ? "I'm still drawing these. Every other class is open."
      : status === 'done' ? "We've covered everything I've drawn so far. Practise whenever you like."
        : status === 'on-track' ? `${n(daysLeft, 'day', 'days')}, ${what} to go. ${left <= pace ? "We've got time." : `${word(pace)} a week and we're right on time.`}`
          : `${n(daysLeft, 'day', 'days')}, ${what} to go. ${word(thisWeek)} this week keeps us on time.`;
  return { status, daysLeft, left, thisWeek, steps, line };
}
