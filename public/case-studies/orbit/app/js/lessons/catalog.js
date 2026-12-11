// What Orbit offers, as data: the tests on the first-run picker and the classes on home.
// Words are drafts until the Brand Designer signs them off (spec-home-class.md, Round-2 fixes).
//
// 18 Nov 2026 (Liam): the SAT leads; Life in the UK stays as a second test. Other countries' entrance
// exams and citizenship tests show as coming soon, so it's clear they're considered. Nothing is saved
// when she picks a test that isn't ready. kind: 'entrance' (university entrance) or 'citizenship'.
export const TESTS = Object.freeze([
  { id: 'us-sat', name: 'SAT', country: 'United States', kind: 'entrance', ready: true, blurb: 'Math, and Reading and Writing',
    // the SAT Weekend dates still open in the 2026–27 school year, each with its registration deadline and
    // its late one (also the last day for changes; extra fee). College Board, sat/dates-deadlines, checked
    // 18 Nov 2026. Update this list each school year.
    dates: ['2026-12-05', '2027-03-06', '2027-05-01', '2027-06-05'],
    deadlines: {
      '2026-12-05': { reg: '2026-11-20', late: '2026-11-24' },
      '2027-03-06': { reg: '2027-02-19', late: '2027-02-23' },
      '2027-05-01': { reg: '2027-04-16', late: '2027-04-20' },
      '2027-06-05': { reg: '2027-05-21', late: '2027-05-25' },
    },
    register: 'https://satsuite.collegeboard.org/sat/registration',
    practice: 'https://bluebook.collegeboard.org/students/download-bluebook',
    scored: true, areas: true },
  // GOV.UK, life-in-the-uk-test (checked 18 Nov 2026): 24 questions in 45 minutes, £50, booked online at
  // least 3 days ahead, the name on the booking must match the ID exactly
  { id: 'uk-litu', name: 'Life in the UK Test', country: 'United Kingdom', kind: 'citizenship', ready: true,
    blurb: '24 questions about life in the UK', words: true, areas: true, book: { url: 'https://www.gov.uk/life-in-the-uk-test', ahead: 3, fee: '£50' } },
  { id: 'us-act', name: 'ACT', country: 'United States', kind: 'entrance', ready: false },
  { id: 'il-pet', name: 'Psychometric Entrance Test', country: 'Israel', kind: 'entrance', ready: false },
  { id: 'kr-csat', name: 'CSAT (Suneung)', country: 'South Korea', kind: 'entrance', ready: false },
  { id: 'cn-gaokao', name: 'Gaokao', country: 'China', kind: 'entrance', ready: false },
  { id: 'in-jee', name: 'JEE Main', country: 'India', kind: 'entrance', ready: false },
  { id: 'in-neet', name: 'NEET', country: 'India', kind: 'entrance', ready: false },
  { id: 'br-enem', name: 'ENEM', country: 'Brazil', kind: 'entrance', ready: false },
  { id: 'tr-yks', name: 'YKS', country: 'Turkey', kind: 'entrance', ready: false },
  { id: 'jp-common', name: 'Common Test', english: 'University admissions', country: 'Japan', kind: 'entrance', ready: false },
  { id: 'de-abitur', name: 'Abitur', country: 'Germany', kind: 'entrance', ready: false },
  { id: 'fr-bac', name: 'Baccalauréat', country: 'France', kind: 'entrance', ready: false },
  { id: 'au-atar', name: 'ATAR', country: 'Australia', kind: 'entrance', ready: false },
  { id: 'de-einb', name: 'Einbürgerungstest', english: 'Citizenship test', country: 'Germany', kind: 'citizenship', ready: false },
  { id: 'fr-civic', name: 'Examen civique', english: 'Civic exam', country: 'France', kind: 'citizenship', ready: false },
]);
export const testById = id => TESTS.find(t => t.id === id) || null;
// The two doors on the first screen (Liam, 18 Nov 2026, onboarding B): her goal first, then only that
// goal's tests. Moving country first: it is the door the old list hid (row 14 of 16).
export const KINDS = Object.freeze([
  { id: 'citizenship', title: 'Citizenship', door: "I'm moving to a new country", doorSub: 'Citizenship and settlement tests',
    ask: 'Which country are you settling in?', heading: 'Your country', more: 'Another country' },
  { id: 'entrance', title: 'University entrance', door: "I'm getting into university", doorSub: 'Entrance exams, like the SAT',
    ask: 'Which test are you taking?', heading: 'Your test', more: 'Another test' },
]);
export const kindById = id => KINDS.find(k => k.id === id) || null;

// The SAT's skill areas: College Board's own eight (four in Math, four in Reading and Writing), with plain
// words under each. She taps the ones she came for, in her order (state.js focus); the rest wait.
export const SAT_AREAS = Object.freeze([
  { id: 'algebra', section: 'Math', name: 'Algebra', sub: 'Lines, equations, systems' },
  { id: 'advanced-math', section: 'Math', name: 'Advanced Math', sub: 'Quadratics, exponents, functions' },
  { id: 'data', section: 'Math', name: 'Problem-Solving and Data Analysis', sub: 'Percents, ratios, charts' },
  { id: 'geometry', section: 'Math', name: 'Geometry and Trigonometry', sub: 'Angles, triangles, circles' },
  { id: 'information', section: 'Reading and Writing', name: 'Information and Ideas', sub: 'What a text says, and the evidence' },
  { id: 'craft', section: 'Reading and Writing', name: 'Craft and Structure', sub: 'Word meaning, purpose, two texts' },
  { id: 'expression', section: 'Reading and Writing', name: 'Expression of Ideas', sub: 'Transitions, joining ideas' },
  { id: 'conventions', section: 'Reading and Writing', name: 'Standard English Conventions', sub: 'Punctuation and grammar' },
]);
// Life in the UK: the official Guide's four chapters after the introduction, as the subjects she rates
// (Liam, 19 Nov 2026). Names shortened from the chapter titles; the words under each are the classes' own.
export const UK_AREAS = Object.freeze([
  { id: 'history', section: 'The Guide', name: 'History', sub: 'A long and illustrious history' },
  { id: 'values', section: 'The Guide', name: 'Values and principles', sub: 'Rights, duties, tolerance' },
  { id: 'society', section: 'The Guide', name: 'Society today', sub: 'Customs, sport, the arts' },
  { id: 'government', section: 'The Guide', name: 'Government and the law', sub: 'Parliament, voting, courts' },
]);
const AREAS_BY_TEST = { 'us-sat': SAT_AREAS, 'uk-litu': UK_AREAS };
export const areasFor = testId => AREAS_BY_TEST[testId] || [];
export const areaById = id => SAT_AREAS.find(a => a.id === id) || UK_AREAS.find(a => a.id === id) || null;

// Where she is with each subject (Liam, 19 Nov 2026: "show Orbit what subjects he needs to work on, and
// what level he is in each, so Orbit can personalize the starting point"). The same words as the skill
// scale everywhere else, plus "New to me". It grades the subject, never her.
export const LEVELS = Object.freeze([
  { v: 0, label: 'New to me' },
  { v: 1, label: 'Still tricky' },
  { v: 2, label: 'Getting there' },
  { v: 3, label: 'Got it' },
]);
export const levelLabel = v => (LEVELS.find(l => l.v === v) || {}).label || null;
/**
 * Her order from her levels: every subject she hasn't "got", the newest to her first (New to me, Still
 * tricky, then the ones she didn't rate, then Getting there); ties keep the test's own order. "Got it"
 * goes to the end (roadFor's later: open any time, never locked). Nothing rated, or only "Got it": [] (the
 * test's own order).
 */
export function orderFromLevels(testId, levels = {}) {
  const areas = areasFor(testId), L = levels || {};
  const rated = areas.filter(a => Number.isInteger(L[a.id]));
  if (!rated.length) return [];
  const rank = a => (Number.isInteger(L[a.id]) ? (L[a.id] >= 2 ? L[a.id] + 0.5 : L[a.id]) : 1.5);
  return areas.map((a, i) => ({ a, i })).filter(x => L[x.a.id] !== 3)
    .sort((x, y) => rank(x.a) - rank(y.a) || x.i - y.i).map(x => x.a.id);
}

// Home: each test's classes; the built ones first, the rest as "coming soon" (G4).
// Life in the UK chapter titles: lifein.uk.com/en/test/handbook (secondary; no primary contents page found).
// SAT topics: College Board's own skill names (Math: Algebra, Advanced Math, Problem-Solving and Data
// Analysis, Geometry and Trigonometry; Reading and Writing: Expression of Ideas, Craft and Structure).
export const CLASSES = Object.freeze([
  { id: 'sat-systems', test: 'us-sat', section: 'Math', area: 'algebra', title: 'Where two lines meet', sub: 'Systems of equations', ready: true },
  { id: 'sat-slope', test: 'us-sat', section: 'Math', area: 'algebra', title: 'Slope as a rate', sub: 'Linear functions', ready: true },
  { id: 'sat-quadratics', test: 'us-sat', section: 'Math', area: 'advanced-math', title: 'Where a curve turns', sub: 'Quadratics', ready: false },
  { id: 'sat-percent', test: 'us-sat', section: 'Math', area: 'data', title: 'Percent, both ways', sub: 'Ratios and percentages', ready: false },
  { id: 'sat-transitions', test: 'us-sat', section: 'Reading and Writing', area: 'expression', title: 'However, therefore', sub: 'Transitions', ready: true },
  { id: 'uk-history', test: 'uk-litu', section: 'The Guide', area: 'history', title: 'A long and illustrious history', sub: 'AD 43 to 1215, as one timeline', ready: true },
  { id: 'uk-values', test: 'uk-litu', section: 'The Guide', area: 'values', title: 'The values and principles of the UK', sub: 'Rights, duties, tolerance', ready: false },
  { id: 'uk-society', test: 'uk-litu', section: 'The Guide', area: 'society', title: 'A modern, thriving society', sub: 'Customs, sport, the arts', ready: false },
  { id: 'uk-government', test: 'uk-litu', section: 'The Guide', area: 'government', title: 'The UK government', sub: 'From the rulebook to devolution', ready: true },
]);
export const classById = id => CLASSES.find(c => c.id === id) || null;
export const classesFor = testId => CLASSES.filter(c => c.test === testId);

/**
 * Her road through a test with skill areas (the SAT), in her order. focus: area ids she tapped, first
 * thing first. Returns { mine: [{ area, classes }], later: [{ area, classes }] }: her areas in her order,
 * then every other area in College Board's order. Nothing picked: every area is hers, in that order.
 * Unknown area ids are skipped. A test without areas: one group of all its classes, nothing later.
 */
export function roadFor(testId, focus = []) {
  const all = classesFor(testId);
  const t = testById(testId);
  if (!t || !t.areas) return { mine: [{ area: null, classes: all }], later: [] };
  const areas = areasFor(testId), known = new Set(areas.map(a => a.id));
  const picked = [...new Set((focus || []).filter(id => known.has(id)))];
  const group = id => ({ area: areaById(id), classes: all.filter(c => c.area === id) });
  const order = picked.length ? picked : areas.map(a => a.id);
  return { mine: order.map(group), later: picked.length ? areas.map(a => a.id).filter(id => !picked.includes(id)).map(group) : [] };
}
