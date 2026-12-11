// What typing on home does (task 4, option A, D39). An honest keyword router, not a chat: it looks
// for known words and opens the matching screen. Anything else gets a plain line saying what Orbit
// teaches so far. Nothing here pretends to understand a sentence. Pure, so tests/router.test.js covers it.
//
// Returns one of:
//   { to: 'class', id, later }   start that class. later: the words were about a part of its chapter
//                                the class doesn't reach yet (Tudors and after; courts, juries), so
//                                Orbit says so first.
//   { to: 'test', id }           a test's coming-soon screen (Germany, France)
//   { to: 'topic', id }          a chapter's coming-soon screen
//   { to: 'none' }               nothing matched: the honest line
import { UK_HISTORY } from './uk-history.js';
import { UK_GOVERNMENT } from './uk-government.js';

const words = text => ` ${String(text ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
const has = (hay, list) => list.some(w => hay.includes(` ${words(w).trim()} `));

const TESTS = [
  { id: 'de-einb', words: ['germany', 'german', 'deutschland', 'einburgerung', 'einburgerungstest', 'einbuergerungstest', 'leben in deutschland'] },
  { id: 'fr-civic', words: ['france', 'french', 'civique', 'examen civique', 'civic exam', 'naturalisation'] },
];
const TOPICS = [
  { id: 'uk-values', words: ['values', 'principles', 'values and principles'] },
  { id: 'uk-society', words: ['society', 'modern thriving society', 'customs', 'traditions', 'sport', 'sports', 'arts', 'festivals'] },
];

export function route(text) {
  const hay = words(text);
  if (!hay.trim()) return { to: 'none' };
  // another country's test first: "the German history test" is about Germany, not UK history
  for (const t of TESTS) if (has(hay, t.words)) return { to: 'test', id: t.id };
  // the two Life in the UK classes; "constitutional monarchy" is the government class, not the kings
  const gov = has(hay, UK_GOVERNMENT.topicWords);
  if (has(hay, UK_HISTORY.topicWords) && !(gov && has(hay, ['constitutional monarchy']))) return { to: 'class', id: UK_HISTORY.id, later: false };
  if (gov) return { to: 'class', id: UK_GOVERNMENT.id, later: false };
  if (has(hay, UK_HISTORY.laterWords)) return { to: 'class', id: UK_HISTORY.id, later: true };
  if (has(hay, UK_GOVERNMENT.laterWords)) return { to: 'class', id: UK_GOVERNMENT.id, later: true };
  for (const t of TOPICS) if (has(hay, t.words)) return { to: 'topic', id: t.id };
  return { to: 'none' };
}
