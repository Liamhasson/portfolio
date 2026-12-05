// Tap-a-word help (Liam, 18 Nov 2026): for someone reading the class in their second language, the harder
// words are underlined and a tap shows a plain meaning. Pure: finds the words in a text, no DOM, so it has
// Node tests (tests/words.test.js). flow.js turns the pieces into buttons.
//
// Meanings: plain English (short, everyday words), common knowledge, written for this app. Each entry
// lists the forms that appear in the classes, so "invaded" and "invasion" both find "invade".
// case: true matches exactly as written (AD and BC, never "ad" inside a word or a sentence).

export const UK_WORDS = Object.freeze([
  { w: 'illustrious', forms: ['illustrious'], m: 'Famous and admired.' },
  { w: 'invade', forms: ['invade', 'invades', 'invaded', 'invading', 'invasion', 'invasions'], m: 'To go into a country with an army, to take it.' },
  { w: 'revolt', forms: ['revolt', 'rebellion', 'rebels'], m: 'A fight against the people in power.' },
  { w: 'empire', forms: ['empire'], m: 'Many lands ruled by one country or one ruler.' },
  { w: 'emperor', forms: ['emperor'], m: 'The ruler of an empire.' },
  { w: 'rule', forms: ['ruled', 'rule'], m: 'To control a country and make its decisions.' },
  { w: 'defend', forms: ['defend', 'defended'], m: 'To protect from an attack.' },
  { w: 'raid', forms: ['raid', 'raids', 'raided', 'raiding'], m: 'A quick attack to take things, then leave.' },
  { w: 'kingdom', forms: ['kingdom', 'kingdoms'], m: 'A land ruled by a king or a queen.' },
  { w: 'tribe', forms: ['tribe', 'tribes'], m: 'A group of families who live together and share a leader.' },
  { w: 'unite', forms: ['unite', 'united'], m: 'To join together as one.' },
  { w: 'defeat', forms: ['defeat', 'defeated'], m: 'To beat someone in a fight or a war.' },
  { w: 'battle', forms: ['battle'], m: 'A big fight between two armies.' },
  { w: 'threat', forms: ['threat'], m: 'A danger that might come.' },
  { w: 'nobles', forms: ['nobles', 'barons', 'lords'], m: 'Rich, powerful families, just below the king.' },
  { w: 'charter', forms: ['charter'], m: 'An official paper that gives rights or sets rules.' },
  { w: 'seal', forms: ['seal'], m: 'A mark pressed into wax, to show a paper is official.' },
  { w: 'force', forms: ['forced', 'force'], m: 'To make someone do something they don\'t want to do.' },
  { w: 'accept', forms: ['accept', 'accepted'], m: 'To agree to something.' },
  { w: 'monarchy', forms: ['monarchy'], m: 'Rule by a king or a queen.' },
  { w: 'Parliament', forms: ['parliament'], m: 'The place where the country\'s laws are made.' },
  { w: 'residents', forms: ['residents'], m: 'People who live in a place.' },
  { w: 'AD', forms: ['AD'], case: true, m: 'Years counted after the birth of Jesus. AD 43 is year 43.' },
  { w: 'BC', forms: ['BC'], case: true, m: 'Years counted back from before the birth of Jesus. 55 BC came before AD 43.' },
]);

// The government class (lessons/uk-government.js, 22 Nov 2026): its harder words, the same way.
// "House of Lords" is its own entry, so it never reads as the history class's "lords" (nobles).
export const GOV_WORDS = Object.freeze([
  { w: 'constitution', forms: ['constitution', 'constitutional'], m: 'The main rules for how a country is run.' },
  { w: 'custom', forms: ['customs', 'custom'], m: 'Something people have done the same way for a long time.' },
  { w: 'revolution', forms: ['revolution'], m: 'When people overthrow the whole system of power.' },
  { w: 'for good', forms: ['for good'], m: 'For ever, not just for a while.' },
  { w: 'monarch', forms: ['monarch', "monarch's"], m: 'The King or Queen.' },
  { w: 'head of state', forms: ['head of state'], m: "The country's top public figure. In the UK, the King or Queen." },
  { w: 'appoint', forms: ['appoints', 'appoint', 'appointed'], m: 'To choose someone for a job, officially.' },
  { w: 'approve', forms: ['approves', 'approve', 'approved'], m: 'To agree officially that something can go ahead.' },
  { w: 'Prime Minister', forms: ['prime minister'], m: 'The leader of the UK government.' },
  { w: 'cabinet', forms: ['cabinet'], m: 'The most senior ministers, who lead the government with the Prime Minister.' },
  { w: 'shadow cabinet', forms: ['shadow cabinet'], m: "The opposition's own team, one for each senior minister." },
  { w: 'opposition', forms: ['opposition', 'opposes'], m: 'The largest party not in government. It questions and challenges it.' },
  { w: 'General Election', forms: ['general election'], m: 'The vote across the whole UK that chooses all the MPs.' },
  { w: 'election', forms: ['election', 'elections', 'elected'], m: 'A vote to choose who will do a job.' },
  { w: 'MP', forms: ['MPs', 'MP'], case: true, m: 'Member of Parliament: the person elected for one area.' },
  { w: 'constituency', forms: ['constituency', 'constituencies'], m: 'One of the areas the UK is split into for elections. Each elects one MP.' },
  { w: 'candidate', forms: ['candidate', 'candidates'], m: 'Someone trying to be elected.' },
  { w: 'first past the post', forms: ['first past the post'], m: 'The candidate with the most votes wins, even by one.' },
  { w: 'devolution', forms: ['devolution', 'devolved'], m: 'Handing some powers from the UK government to Scotland, Wales and Northern Ireland.' },
  { w: 'House of Lords', forms: ['house of lords'], m: 'The other half of Parliament. Its members are not elected.' },
  { w: 'politics', forms: ['politics'], m: 'The work of running a country, and the arguments about how.' },
]);

// Orbit's own everyday phrases (19 Nov 2026, the Knowie voice): plain, but idioms a second-language
// reader may not know. Underlined in his lines like the class words.
export const ORBIT_WORDS = Object.freeze([
  { w: 'tripped you up', forms: ['tripped you up', 'tripped up'], m: 'Made you get it wrong.' },
  { w: 'showing off', forms: ['showing off'], m: 'Showing how good you are. Here, a joke: you got three right.' },
  { w: 'fall for', forms: ['fall for'], m: "To believe something that looks right, but isn't." },
  { w: 'round two', forms: ['round two'], m: 'A second try.' },
]);

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Split text into pieces: [{ text }] or [{ text, entry }] for a word to underline. Whole words only;
 * each entry at most once per text (the first time), so a line is never a wall of underlines.
 * `seen` (a Set of entry words) carries that across the parts of one line.
 */
export function findWords(text, entries = UK_WORDS, seen = new Set()) {
  const s = String(text || '');
  if (!s || !entries.length) return s ? [{ text: s }] : [];
  const forms = entries.flatMap(e => e.forms.map(f => ({ f, e }))).sort((a, b) => b.f.length - a.f.length);
  const re = new RegExp(`(?<![A-Za-z'-])(${forms.map(x => esc(x.f)).join('|')})(?![A-Za-z'-])`, 'gi');
  const out = [];
  let at = 0, m;
  while ((m = re.exec(s))) {
    const hit = forms.find(x => (x.e.case ? x.f === m[1] : x.f.toLowerCase() === m[1].toLowerCase()));
    if (!hit || seen.has(hit.e.w)) continue;
    seen.add(hit.e.w);
    if (m.index > at) out.push({ text: s.slice(at, m.index) });
    out.push({ text: m[1], entry: hit.e });
    at = m.index + m[1].length;
  }
  if (at < s.length) out.push({ text: s.slice(at) });
  return out;
}

// The SAT's maths words (22 Nov 2026, the beginner warm-up): for someone new to algebra, tappable in Orbit's
// lines, the mock test and the notes. Plain meanings, common knowledge. On when she calls Algebra "New to
// me" or "Still tricky" in onboarding; the same switch turns them off.
export const MATH_WORDS = Object.freeze([
  { w: 'equation', forms: ['equation', 'equations'], m: 'A rule with an equals sign: both sides are the same amount.' },
  { w: 'solution', forms: ['solution', 'solutions'], m: 'Numbers that make the equation true.' },
  { w: 'pair', forms: ['pair', 'pairs'], m: 'Two numbers together, x first, then y. Like (2, 5).' },
  { w: 'slope', forms: ['slope'], m: 'How steep a line is: how much y goes up when x goes up by 1.' },
  { w: 'parallel', forms: ['parallel'], m: 'Lines that never meet. They stay the same distance apart.' },
  { w: 'infinitely many', forms: ['infinitely many'], m: 'So many they never run out.' },
  { w: 'y-axis', forms: ['y-axis'], m: 'The line up the side of the grid. Every point on it has x = 0.' },
]);

/** The word list for a test, or [] when it has none. */
export const wordsFor = testId => (testId === 'uk-litu' ? [...UK_WORDS, ...GOV_WORDS, ...ORBIT_WORDS] : testId === 'us-sat' ? MATH_WORDS : []);

// Equations stay on one line (usability round, 26 Nov 2026: "y = 3x" ended a line and "− 2" began the
// next). The spaces around an operator become no-break spaces when both sides look like maths: a number,
// a letter or a term like 3x or kx. Prose never gets them, since it has no " = " or "3 + 4". Pure.
const MATH_TOKEN = /^[([−-]*(\d+(\.\d+)?|\d*[a-z]{1,2}\d*)[)\],.?:;]*$/i;
export function keepMath(text) {
  if (typeof text !== 'string' || !/ [=+−×<>≤≥-] /.test(text)) return text;
  return text.replace(/(\S+) ([=+−×<>≤≥-]) (?=(\S+))/g, (m, a, op, b) =>
    op === '=' || (MATH_TOKEN.test(a) && MATH_TOKEN.test(b)) ? `${a}\u00A0${op}\u00A0` : m);
}
