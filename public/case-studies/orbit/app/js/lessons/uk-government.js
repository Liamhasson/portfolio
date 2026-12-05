// The second Life in the UK class: "The UK government, the law and your role" (the Guide's chapter 5),
// taught as one chain of "so who decides?": the rules, the monarch, the vote, the government, and the
// powers handed down (Liam, 22 Nov 2026: "Yes, write it").
//
// Facts: ONLY from work/researcher/government-facts.md (version 2, checked twice against official
// sources), in our own words. Each beat and question names the fact ids it rests on (G01, G02 ...).
// The five moments are G01, G02, G04, G05 and G09: none has changed since 2013, so what the Guide says
// and what is true today agree. No office-holder is named (no monarch, Prime Minister or party), and no
// number the fact sheet says not to test (650 MPs, the size of the cabinet, Northern Ireland's Assembly).
// Other facts appear only as a refute, where the sheet confirms them today (G03 two Houses, G10 Cardiff
// Bay, G11 Belfast, G12 and G13 courts).
//
// Ids are stable once shipped: saved answers are `uk-government:c1`… and `uk-government:t1`….
//
// Shape: the same as the history class (lessons/uk-history.js), on the flat sheet like the SAT classes
// (it isn't a timeline): a guess picked from four, five moments, each question one moment later, the last
// at the wrap. The mock test (t1–t5) is the Life in the UK format: one right answer of four.
// Drawings: js/lessons/gov-art.js.

// ---------- the in-class questions, one per moment, asked one moment later ----------
const C = {
  // G01: not written down in one document; spread across laws, court decisions and customs
  c1: {
    id: 'c1', fact: ['G01', 'G02'],
    text: "Back to the rulebook. Where is the UK's constitution written down?",
    again: 'Where is it written down?',
    choices: [
      { id: 'one', label: 'In one founding document', match: ['one', 'document', 'founding'], no: 'Not one document.', refute: "That's the thing: there isn't one." },
      { id: 'spread', label: 'Across laws, court decisions and customs', right: true, match: ['laws', 'customs', 'court', 'across', 'spread'] },
      { id: 'speech', label: "In the monarch's speech each year", match: ['speech', 'monarch', 'king', 'queen'], no: 'Not the speech.', refute: "The government writes that speech. It isn't the rulebook." },
    ],
    right: 'Yes. Spread across lots of places.',
    recovered: 'There it is.',
    answer: 'Across laws, court decisions and long-standing customs. Not in one document.',
    lookBack: 'g1',
    lookAgain: 'No single rulebook: laws, court decisions and customs.',
    analogy: 'Like family rules: some written down, some just habit.',
  },
  // G02: the monarch appoints the Prime Minister and approves laws; decisions are the PM's and cabinet's
  c2: {
    id: 'c2', fact: ['G02', 'G05', 'G12'],
    text: 'Back to the monarch. Who makes the government\'s decisions?',
    again: 'Who makes the decisions?',
    choices: [
      { id: 'monarch', label: 'The King or Queen', match: ['king', 'queen', 'monarch'], no: 'Not the monarch.', refute: 'The monarch stays out of politics.' },
      { id: 'pm', label: 'The Prime Minister and the cabinet', right: true, match: ['prime minister', 'cabinet', 'pm'] },
      { id: 'judges', label: 'The judges', match: ['judges', 'judge', 'courts'], no: 'Not the judges.', refute: 'Judges decide court cases.' },
    ],
    right: 'Yes. The Prime Minister and the cabinet.',
    recovered: 'There it is.',
    answer: 'The Prime Minister and the cabinet.',
    lookBack: 'g2',
    lookAgain: 'The monarch appoints and approves. The government decides.',
    analogy: 'Two jobs: the monarch signs, the government decides.',
  },
  // G04: in each constituency, the candidate with the most votes wins (first past the post)
  c3: {
    id: 'c3', fact: ['G04', 'G02'],
    text: 'Back to the election. How does a candidate win a seat?',
    again: 'How is a seat won?',
    choices: [
      { id: 'half', label: 'More than half the votes across the UK', match: ['half', 'uk', 'country'], no: 'Not across the UK.', refute: 'Each seat is won on its own.' },
      { id: 'most', label: 'The most votes in their constituency', right: true, match: ['most', 'constituency', 'first past'] },
      { id: 'picked', label: 'The monarch picks the winner', match: ['monarch', 'king', 'queen', 'picks'], no: 'Not the monarch.', refute: 'The voters pick. The monarch stays out of politics.' },
    ],
    right: 'Yes. The most votes, in that constituency.',
    recovered: 'There it is.',
    answer: 'The most votes in the constituency wins. First past the post.',
    lookBack: 'g3',
    lookAgain: 'Each constituency: the most votes wins the seat.',
    analogy: 'Like a race: first over the line wins, even by a step.',
  },
  // G05: the largest party not in government is the official opposition
  c4: {
    id: 'c4', fact: ['G05', 'G03'],
    text: 'Back to the government. Who becomes the official opposition?',
    again: 'Who is the official opposition?',
    choices: [
      { id: 'largest', label: 'The largest party not in government', right: true, match: ['largest', 'not in government', 'second', 'biggest'] },
      { id: 'fewest', label: 'The party with the fewest seats', match: ['fewest', 'smallest'], no: 'Not the fewest.', refute: "It's a big party: usually the runner-up." },
      { id: 'lords', label: 'The House of Lords', match: ['lords', 'house of lords'], no: 'Not the Lords.', refute: "That's the other half of Parliament, not a party." },
    ],
    right: 'Yes. The largest party not in government.',
    recovered: 'There it is.',
    answer: 'The largest party not in government. Its leader picks a shadow cabinet.',
    lookBack: 'g4',
    lookAgain: 'The winner governs. The largest party not in government opposes.',
    analogy: 'Like a debate: one side makes the case, the other tests it.',
  },
  // G09: since 1997 some powers have been handed to Scotland, Wales and Northern Ireland; the UK
  // Parliament still makes laws on what isn't devolved
  c5: {
    id: 'c5', fact: ['G09', 'G02'],
    text: 'Last one. What did devolution do?',
    again: 'What did devolution do?',
    choices: [
      { id: 'end', label: 'It closed the UK Parliament', match: ['closed', 'ended', 'end'], no: 'It didn\'t close it.', refute: 'The UK Parliament still makes the rest.' },
      { id: 'down', label: 'Gave Scotland, Wales and Northern Ireland some powers', right: true, match: ['handed', 'powers', 'scotland', 'wales', 'northern ireland'] },
      { id: 'monarch', label: 'It gave the monarch more power', match: ['monarch', 'king', 'queen'], no: 'Not the monarch.', refute: 'The monarch stays out of politics, before and after.' },
    ],
    right: 'Yes. Some powers, handed down.',
    recovered: 'There it is.',
    answer: 'It handed some powers to Scotland, Wales and Northern Ireland.',
    lookBack: 'g5',
    lookAgain: 'Since 1997: some powers handed down.',
    analogy: 'Like head office letting branches decide some things, like schools.',
  },
};

// ---------- the mock test: the Life in the UK format, one right answer of four ----------
// One question per moment, our own wording. 45 minutes for 24 questions is under two minutes each: 5
// minutes for 5, like the history class.
const T = [
  // G01
  { id: 't1', fact: ['G01'], text: "Which of these is true of the UK's constitution?",
    choices: [{ id: 'a', label: 'It is not written down in one document', right: true }, { id: 'b', label: 'It is one document, written in 1215' },
      { id: 'c', label: 'The monarch writes a new one each year' }, { id: 'd', label: 'It is the same as the constitution of the USA' }],
    lookAgain: 'No single rulebook: laws, court decisions and long-standing customs.' },
  // G02
  { id: 't2', fact: ['G02'], text: 'The UK is a constitutional monarchy. What does that mean?',
    choices: [{ id: 'a', label: 'The monarch makes the government\'s decisions' }, { id: 'b', label: 'The monarch is head of state, but does not rule', right: true },
      { id: 'c', label: 'The monarch is elected every five years' }, { id: 'd', label: 'The monarch leads the largest party' }],
    lookAgain: 'The monarch appoints the Prime Minister and approves laws. The government decides.' },
  // G04
  { id: 't3', fact: ['G04'], text: 'How often must a General Election be held?',
    choices: [{ id: 'a', label: 'Every year' }, { id: 'b', label: 'Every ten years' },
      { id: 'c', label: 'At least every five years', right: true }, { id: 'd', label: 'Only when a new monarch is crowned' }],
    lookAgain: 'A General Election comes at least every five years.' },
  // G05
  { id: 't4', fact: ['G05'], text: 'Which party becomes the official opposition?',
    choices: [{ id: 'a', label: 'The party with the fewest seats' }, { id: 'b', label: 'The party the monarch chooses' },
      { id: 'c', label: 'The party with the most seats' }, { id: 'd', label: 'The largest party not in government', right: true }],
    lookAgain: 'The largest party not in government. Its leader picks a shadow cabinet.' },
  // G09 (and G10, G11 as the other cities)
  { id: 't5', fact: ['G09', 'G10', 'G11'], text: 'Where does the Scottish Parliament sit?',
    choices: [{ id: 'a', label: 'Edinburgh', right: true }, { id: 'b', label: 'Glasgow' }, { id: 'c', label: 'Cardiff' }, { id: 'd', label: 'Belfast' }],
    lookAgain: 'Since 1999, the Scottish Parliament has sat in Edinburgh.' },
];

// ---------- Teach Orbit (only after a strong class): he gets things wrong, she puts him right ----------
const TEACH = {
  intro: "Your turn. I'll get some of it wrong. Put me right.",
  why: 'Explaining something to someone else is one of the best ways to make it stick.',
  items: [
    { id: 't1', at: 'g2', claim: 'So the King or Queen runs the government. Right?',
      fix: { id: 'fix', label: 'No. The government decides; the monarch stays out of politics', match: ['no', 'government', 'politics'] },
      agree: { id: 'agree', label: "Yes, that's right", match: ['yes', 'right'] },
      thanks: 'Head of state, not the boss of the government. Got it.',
      oops: 'Hm, no. The Prime Minister and the cabinet decide.' },
    { id: 't2', at: 'g3', claim: 'And whoever gets the most votes across the whole UK wins.',
      fix: { id: 'fix', label: 'No. Each constituency is won on its own', match: ['no', 'constituency', 'seat'] },
      agree: { id: 'agree', label: 'Yes', match: ['yes'] },
      thanks: 'Seat by seat, then. Noted.',
      oops: 'Wait: each constituency is won on its own.' },
    { id: 't3', at: 'g5', claim: 'Since 1997, the UK Parliament makes no laws for Scotland at all.',
      fix: { id: 'fix', label: 'No. Only some powers were handed down', match: ['no', 'some', 'powers'] },
      agree: { id: 'agree', label: 'Yes', match: ['yes'] },
      thanks: 'Some powers, not all. Right.',
      oops: 'Hm, no: only some powers were handed down.' },
  ],
  done: 'Three for three. You can teach this.',
  doneSome: 'Thanks. I needed that.',
};

export const UK_GOVERNMENT = {
  id: 'uk-government',
  title: 'The UK government',   // the Guide's chapter is longer; the class covers the government only (usability round, 26 Nov 2026)
  edition: 'Life in the United Kingdom: A Guide for New Residents, 3rd edition',
  board: 'sheet',

  // A committed guess before anything is taught, picked from four (Liam, 19 Nov 2026: no typing).
  // Answered at g4 (G02, G04, G05): the monarch appoints, the election result decides who.
  guess: {
    id: 'guess',
    board: 'Who picks the Prime Minister?',
    text: { lead: "A guess first. It isn't marked." },
    free: false,
    predict: true,
    choices: [
      { id: 'monarch', label: 'The King or Queen' },
      { id: 'voters', label: 'The voters, at the election' },
      { id: 'lastpm', label: 'The last Prime Minister' },
      { id: 'judges', label: 'The judges' },
      { id: 'unsure', label: 'Not sure' },
    ],
    after: "Hold on to that. Let's find out.",
    afterUnsure: "Fair. Let's find out.",
    empty: 'Any guess will do.',
    boardLine: 'You: {guess}',
    boardUnsure: 'You: not sure yet',
    callbackAt: 'g4',
    callback: {
      monarch: 'You picked the monarch. The monarch appoints, but the election decides who.',
      voters: "You picked the voters. Here's how it works.",
      lastpm: "You picked the last Prime Minister. It's the election that decides.",
      judges: "You picked the judges. It's the election that decides.",
      unsure: "Here's the answer.",
      own: "Here's the answer.",
    },
  },

  order: ['guess', 'g1', 'g2', 'c1', 'g3', 'c2', 'g4', 'c3', 'g5', 'c4', 'wrap', 'c5'],

  // Five moments, each answering "so who decides?" for the one before. art: js/lessons/gov-art.js.
  beats: {
    g1: { n: 1, fact: 'G01', art: 'gov_rules', note: 'No *one* rulebook.',
      says: { lead: 'The rules are spread across laws, court decisions and customs.' } },
    g2: { n: 2, fact: 'G02', art: 'gov_crown', note: "The monarch *doesn't rule*.", ring: true,
      says: { lead: 'The monarch appoints the Prime Minister. The PM and cabinet decide.', body: "That's a constitutional monarchy." } },
    g3: { n: 3, fact: 'G04', art: 'gov_ballot', note: 'Elections: at least every *5 years*.',
      says: { lead: 'In each constituency, the most votes wins the seat.', body: "That's first past the post." } },
    // the guess callback is this moment's small line (flow.js), so it has no body
    g4: { n: 4, fact: 'G05', art: 'gov_benches', note: 'The *government*, and the opposition.', ring: true,
      says: { lead: 'The party with most seats governs. The largest other party opposes.' } },
    g5: { n: 5, fact: 'G09', art: 'gov_devolve', note: 'Since 1997: powers *devolved*.',
      says: { lead: 'Scotland, Wales and Northern Ireland got some powers of their own.', body: "Scotland's Parliament sits in Edinburgh." } },
    // the chain read back, then the last question. No sketch: a handwritten line.
    wrap: { n: 6, art: null, note: 'Who *decides*, in five steps.',
      says: { lead: 'The rules, the monarch, the vote, the government, devolution.' } },
  },

  questions: C,
  teach: TEACH,

  // The fuller version of each moment, in Notes (the class stays light). Facts: G01, G02, G04, G05, G09.
  notes: [
    { at: 'g1', title: 'No one rulebook.', line: "The constitution isn't written down in one document. It's spread across laws, court decisions and long-standing customs, and grew over centuries." },
    { at: 'g2', title: "The monarch doesn't rule.", line: 'The monarch is head of state but doesn\'t rule: appoints the Prime Minister, approves new laws, and stays out of politics.' },
    { at: 'g3', title: 'Elections: at least every 5 years.', line: 'A General Election comes at least every five years. In each constituency, the candidate with the most votes wins: first past the post.' },
    { at: 'g4', title: 'The government, and the opposition.', line: 'The party with most seats usually governs, and its leader picks the cabinet. The largest party not in government is the official opposition.' },
    { at: 'g5', title: 'Since 1997: powers devolved.', line: 'Since 1997, Scotland, Wales and Northern Ireland have their own elected bodies. The Scottish Parliament sits in Edinburgh. This is devolution.' },
  ],

  end: {
    line: "That's the class. Round two on the ones that got you?",
    allRight: "All five, first go. Fine, you don't need me anymore.",
    fixedAll: 'All put right.',
    fixedSome: 'Better. The rest are still on the list if you want them.',
    reviewMissed: "That's the lot. Want another go at the ones that got you?",
    reviewDone: 'All right this time. Practise again whenever you like.',
  },

  after: {
    test: {
      seconds: 300,
      blurb: '{n} questions, the way the real Life in the UK Test asks them.',
      questions: T,
    },
  },

  // the home router (lessons/router.js): typed words that mean "this class"
  topicWords: ['government', 'parliament', 'constitution', 'constitutional monarchy', 'prime minister', 'cabinet', 'opposition',
    'election', 'elections', 'general election', 'vote', 'voting', 'mp', 'mps', 'constituency', 'first past the post',
    'devolution', 'devolved', 'scottish parliament', 'your role'],
  // the same chapter, not in this class yet: the class starts, and Orbit says so
  laterWords: ['law', 'laws', 'courts', 'court', 'jury', 'juries', 'magistrates', 'police', 'speaker', 'house of lords', 'lords',
    'senedd', 'welsh parliament', 'stormont', 'electoral register', 'register to vote', 'voting age'],
};
