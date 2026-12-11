// The UK class: "A long and illustrious history" (Life in the UK Guide, chapter 3), taught as one
// drawn timeline of cause and effect (countries-and-handbook.md §3; spec-home-class.md, round-2 fix 1).
//
// Facts: ONLY from work/researcher/history-facts.md, in our own words (Q3). Each beat and question
// names the fact ids it rests on (H01, H02 ...). Those facts are graded `secondary` (a third-party
// copy of the Guide) and still need checking against a printed Guide (Q8).
//
// Ids: the lesson id and every test question id are stable once shipped. Saved wrong answers are
// keyed `${id}:${questionId}` (ownership.md), so q1–q5 must never be renamed.
//
// Shape (js/klass.js, round 2):
// - order opens on the guess (a question, so klass.start() asks it), then five beats, then q1–q5.
// - The guess is picked from four answers, or "Not sure" (Liam, 19 Nov 2026: no typing; it was typed
//   before, task 4, D37). It is never graded. flow.js writes her pick on the board and calls back to it
//   at h02 (guess.callback). 'own' stays for old links that type a guess.
// - q1–q5 sit in lesson.questions (one refute-then-retry each, on the board) and, the same objects,
//   in after.test.questions, which state.homeModel reads to count due answers on home.
// - lookBack on a question: the beat whose sketch answers it. The review on home ("Try them")
//   draws that sketch again before asking (lessons/review.js).

// ---------- the five test questions (Life in the UK format: one right answer of four) ----------
const Q = {
  // H02 (AD 410), with H01 (AD 43), H03 (789) and H04 (1066) as the other dates
  q1: {
    id: 'q1', fact: ['H01', 'H02', 'H03', 'H04'],
    text: 'When did the Roman army leave Britain?',
    again: 'So when did the army leave?',
    choices: [
      { id: 'ad43', label: 'AD 43', match: ['43'], no: 'Not AD 43.', refute: "That's when Rome came for real, under Claudius." },
      { id: 'ad410', label: 'AD 410', right: true, match: ['410'] },
      { id: 'y789', label: '789', match: ['789'], no: 'Not 789.', refute: "That's when the Vikings started raiding." },
      { id: 'y1066', label: '1066', match: ['1066'], no: 'Not 1066.', refute: "That's Hastings, the Normans." },
    ],
    right: 'Yes. AD 410.',
    recovered: 'There it is.',
    answer: 'It was AD 410, after about 400 years of Roman rule.',     // H01 effect: "about 400 years of Roman rule"
    lookBack: 'h02',
    lookAgain: 'AD 410: the army goes home.',
    // second wrong: a way to hold it (H01 effect: about 400 years of Roman rule; H02: AD 410)
    analogy: 'AD 43, plus about 400 years of Rome, lands near 410.',
  },
  // H02 (the reason), against H01 (Boudicca), H03 (Vikings), H02 (Saxons came after)
  q2: {
    id: 'q2', fact: ['H01', 'H02', 'H03'],
    text: 'Why did the Roman army leave Britain?',
    again: 'Why did the army go, then?',
    choices: [
      { id: 'boudicca', label: "Boudicca's revolt drove it out", match: ['boudicca', 'revolt'], no: 'Not Boudicca.', refute: 'She fought the invasion, and Rome stayed anyway.' },
      { id: 'vikings', label: 'The Vikings drove it out', match: ['vikings', 'viking'], no: 'Not the Vikings.', refute: 'They only started raiding in 789.' },
      { id: 'empire', label: 'Rome needed its army elsewhere', right: true, match: ['empire', 'defend', 'elsewhere'] },
      { id: 'saxons', label: 'The Saxons defeated it', match: ['saxons', 'saxon'], no: 'Not the Saxons.', refute: 'They came after the army had gone home.' },
    ],
    right: 'Yes. It was needed elsewhere.',
    recovered: 'There it is.',
    answer: 'Rome needed its soldiers to defend the rest of the empire.',
    lookBack: 'h02',
    lookAgain: 'AD 410: Rome needed its soldiers elsewhere in the empire.',
    // second wrong: an everyday picture of H02's cause (soldiers needed elsewhere)
    analogy: 'Like a team pulling players back to defend its own goal.',
  },
  // H03 (Alfred), with H04 (William, Harold) and H05 (John)
  q3: {
    id: 'q3', fact: ['H03', 'H04', 'H05'],
    text: 'Which king united the Anglo-Saxon kingdoms and defeated the Vikings?',
    again: 'Which king beat the Vikings?',
    choices: [
      { id: 'william', label: 'William of Normandy', match: ['william'], no: 'Not William.', refute: 'He came in 1066, against the Saxons.' },
      { id: 'alfred', label: 'Alfred', right: true, match: ['alfred'] },
      { id: 'harold', label: 'Harold', match: ['harold'], no: 'Not Harold.', refute: 'He was the king who lost at Hastings.' },
      { id: 'john', label: 'John', match: ['john'], no: 'Not John.', refute: 'He came later: Magna Carta, 1215.' },
    ],
    right: 'Yes. Alfred.',
    recovered: 'There it is.',
    answer: 'It was King Alfred.',
    lookBack: 'h03',
    lookAgain: '789: the Vikings raid, and Alfred unites the kingdoms against them.',
    // second wrong: H03's effect (the threat pushed the kingdoms together under Alfred)
    analogy: 'The raids pushed the kingdoms together, and Alfred led them.',
  },
  // H04 (last successful invasion), against H01 (Rome), H03 (Vikings), H08 (the Armada)
  q4: {
    id: 'q4', fact: ['H01', 'H03', 'H04', 'H08'],
    text: 'Which was the last successful foreign invasion of England?',
    again: 'So which was the last one that worked?',
    choices: [
      { id: 'roman', label: 'The Roman invasion of AD 43', match: ['roman', 'romans', '43'], no: 'Not the Romans.', refute: 'Theirs worked, but someone came later and won too.' },
      { id: 'viking', label: 'The Viking raids from 789', match: ['viking', 'vikings', '789'], no: 'Not the Vikings.', refute: 'Alfred defeated them.' },
      { id: 'norman', label: 'The Norman invasion of 1066', right: true, match: ['norman', 'normans', '1066'] },
      { id: 'armada', label: 'The Spanish Armada of 1588', match: ['armada', 'spanish', '1588'], no: 'Not the Armada.', refute: 'England defeated it.' },
    ],
    right: 'Yes. 1066.',
    recovered: 'There it is.',
    answer: 'The Normans, in 1066. Nobody has invaded and won since.',
    lookBack: 'h04',
    lookAgain: '1066: William of Normandy beats Harold at Hastings.',
    // second wrong: H01, H04 and H08 in one line (Rome won, the Normans won last, the Armada lost)
    analogy: 'Rome won. The Normans won, in 1066. The Armada lost.',
  },
  // H05 (Magna Carta), against H05's effect (Parliament grew later), H14 (1707)
  q5: {
    id: 'q5', fact: ['H05', 'H14'],
    text: 'What did Magna Carta set down in 1215?',
    again: 'What did it set down, then?',
    choices: [
      { id: 'parliament', label: 'Parliament would choose the king', match: ['parliament', 'choose'], no: 'Not that.', refute: 'Parliament grew later, and Magna Carta helped it grow.' },
      { id: 'law', label: 'Even the king was under the law', right: true, match: ['law', 'under the law'] },
      { id: 'union', label: 'England and Scotland became one kingdom', match: ['scotland', 'union'], no: 'Not that.', refute: 'That was much later, in 1707.' },
      { id: 'vote', label: 'Every adult could vote', match: ['vote', 'votes', 'voting'], no: 'Not that.', refute: 'It was about the king\'s power, not votes.' },
    ],
    right: 'Yes. Even the king.',
    recovered: 'There it is.',
    answer: 'It said even the king was under the law.',
    lookBack: 'h05',
    lookAgain: '1215: even the king is under the law.',
    // second wrong: an everyday picture of H05 (the king bound by the law)
    analogy: 'Like a referee who must follow the same rules as the players.',
  },
};
const IDS = ['q1', 'q2', 'q3', 'q4', 'q5'];

// ---------- the in-class questions (Liam, 18 Nov 2026: questions through the class, not a test at the end) ----------
// One per moment, asked one moment later (after the next sketch, so she recalls it instead of reading
// it off the board; the last one at the wrap). "What happened / why" checks, not the test's format:
// the five test questions above are the mock test now, her choice, at the end. Same refute-then-retry
// as before (js/klass.js). Ids c1–c5 are stable once shipped (saved wrong answers are keyed by them).
const C = {
  // H01: Caesar's try in 55 BC failed; in AD 43 Claudius took almost all of Britain
  c1: {
    id: 'c1', fact: ['H01'],
    text: 'Back to AD 43. How much of Britain did Rome take?',
    again: 'How much did Rome take in AD 43?',
    choices: [
      { id: 'corner', label: 'A small corner in the south', match: ['corner', 'small', 'south'], no: 'Not a corner.', refute: 'Claudius took almost all of it.' },
      { id: 'most', label: 'Almost all of it', right: true, match: ['almost all', 'all', 'most'] },
      { id: 'none', label: 'None: the invasion failed', match: ['none', 'failed', 'nothing'], no: 'It didn\'t fail.', refute: 'That was Caesar, in 55 BC.' },
    ],
    right: 'Yes. Almost all of it.',
    recovered: 'There it is.',
    answer: 'Almost all of Britain, under Emperor Claudius.',
    lookBack: 'h01',
    lookAgain: 'AD 43: Rome invades and takes almost all of Britain.',
    analogy: 'Caesar\'s try in 55 BC failed. Claudius\'s, in AD 43, worked.',
  },
  // H02: after the army left, Jutes, Angles and Saxons came; Anglo-Saxon kingdoms by about AD 600
  c2: {
    id: 'c2', fact: ['H02', 'H04'],
    text: 'Back to AD 410. Who came to Britain after the Roman army left?',
    again: 'Who came after the army left?',
    choices: [
      { id: 'normans', label: 'The Normans', match: ['normans', 'norman'], no: 'Not the Normans.', refute: 'They came much later, in 1066.' },
      { id: 'saxons', label: 'Angles, Saxons and Jutes', right: true, match: ['saxons', 'saxon', 'angles', 'jutes', 'anglo'] },
      { id: 'nobody', label: 'Nobody: it stayed empty', match: ['nobody', 'empty', 'no one'], no: 'It didn\'t stay empty.', refute: 'Tribes from northern Europe came in.' },
    ],
    right: 'Yes. Angles, Saxons and Jutes.',
    recovered: 'There it is.',
    answer: 'Angles, Saxons and Jutes, from northern Europe.',
    lookBack: 'h02',
    lookAgain: 'AD 410: the army leaves, and Saxons come in.',
    analogy: 'Rome left a gap, and tribes from northern Europe moved in.',
  },
  // H03: the raids pushed the separate kingdoms together under King Alfred
  c3: {
    id: 'c3', fact: ['H01', 'H03'],
    text: 'Back to 789. What did the Viking raids push the Anglo-Saxon kingdoms to do?',
    again: 'What did the raids push the kingdoms to do?',
    choices: [
      { id: 'split', label: 'Split into more kingdoms', match: ['split', 'more kingdoms', 'divide'], no: 'Not split.', refute: 'The threat did the opposite.' },
      { id: 'unite', label: 'Unite under King Alfred', right: true, match: ['unite', 'united', 'alfred', 'together'] },
      { id: 'rome', label: 'Ask Rome to come back', match: ['rome', 'romans'], no: 'Not Rome.', refute: 'Rome had been gone for nearly 400 years.' },
    ],
    right: 'Yes. Together, under Alfred.',
    recovered: 'There it is.',
    answer: 'They united under King Alfred, and he defeated the Vikings.',
    lookBack: 'h03',
    lookAgain: '789: the Vikings raid, and the kingdoms unite under Alfred.',
    analogy: 'Neighbours team up when trouble comes. Alfred led them.',
  },
  // H04: William of Normandy beat Harold, who was killed
  c4: {
    id: 'c4', fact: ['H04', 'H05'],
    text: 'Back to 1066. What happened to King Harold at Hastings?',
    again: 'What happened to Harold?',
    choices: [
      { id: 'won', label: 'He won and stayed king', match: ['won', 'stayed'], no: 'He didn\'t win.', refute: 'William of Normandy did.' },
      { id: 'killed', label: 'He was killed, and William won', right: true, match: ['killed', 'died', 'william'] },
      { id: 'carta', label: 'He signed Magna Carta', match: ['magna', 'carta', 'signed'], no: 'Not Harold.', refute: 'That was King John, in 1215.' },
    ],
    right: 'Yes. Killed, and William won.',
    recovered: 'There it is.',
    answer: 'Harold was killed, and William of Normandy won.',
    lookBack: 'h04',
    lookAgain: '1066: William of Normandy beats Harold, who is killed.',
    analogy: 'Harold went into Hastings as king. William came out as king.',
  },
  // H05: his nobles forced King John to accept it
  c5: {
    id: 'c5', fact: ['H03', 'H05'],
    text: 'Last one. Who made King John accept Magna Carta?',
    again: 'Who made King John accept it?',
    choices: [
      { id: 'parliament', label: 'Parliament', match: ['parliament'], no: 'Not Parliament.', refute: 'Parliament grew later, partly because of it.' },
      { id: 'nobles', label: 'His nobles', right: true, match: ['nobles', 'barons', 'lords'] },
      { id: 'vikings', label: 'The Vikings', match: ['vikings', 'viking'], no: 'Not the Vikings.', refute: 'Their raids began in 789, long before.' },
    ],
    right: 'Yes. His own nobles.',
    recovered: 'There it is.',
    answer: 'His own nobles forced him to accept it.',
    lookBack: 'h05',
    lookAgain: '1215: King John\'s nobles force him to accept Magna Carta.',
    analogy: 'The king\'s own nobles pushed back, and he had to accept.',
  },
};
const CIDS = ['c1', 'c2', 'c3', 'c4', 'c5'];

// ---------- Teach Orbit (only after a strong class): he gets things wrong, she puts him right ----------
// No model judges free text, so Orbit plays the student honestly: he says something wrong about a
// moment, and she picks the fix. Facts: H02, H04, H05.
const TEACH = {
  intro: 'Your turn. I\'ll get some of it wrong. Put me right.',
  why: 'Explaining something to someone else is one of the best ways to make it stick.',
  items: [
    { id: 't1', at: 'h02', claim: 'So in AD 410 Rome left because Boudicca beat its army. Right?',
      fix: { id: 'fix', label: 'No. Rome needed its army elsewhere', match: ['no', 'elsewhere', 'empire', 'defend'] },
      agree: { id: 'agree', label: 'Yes, that\'s right', match: ['yes', 'right'] },
      thanks: 'Ah. Boudicca fought the invasion, and Rome stayed. Got it.',
      oops: 'Hm, no. Rome needed its army to defend the empire.' },
    { id: 't2', at: 'h04', claim: 'And at Hastings in 1066, Harold beat William. Yes?',
      fix: { id: 'fix', label: 'No. William won, and Harold was killed', match: ['no', 'william', 'killed'] },
      agree: { id: 'agree', label: 'Yes', match: ['yes'] },
      thanks: 'William won. Harold was killed. Noted.',
      oops: 'Wait, other way round: William won, Harold was killed.' },
    { id: 't3', at: 'h05', claim: 'Then Magna Carta let King John make any law he liked.',
      fix: { id: 'fix', label: 'No. Even the king was under the law', match: ['no', 'under the law', 'law'] },
      agree: { id: 'agree', label: 'Yes', match: ['yes'] },
      thanks: 'The opposite, then. Even the king was under the law.',
      oops: 'Hm, no: it said even the king was under the law.' },
  ],
  done: 'Three for three. You can teach this.',
  doneSome: 'Thanks. I needed that.',
};

export const UK_HISTORY = {
  id: 'uk-history',
  title: 'A long and illustrious history',
  edition: 'Life in the United Kingdom: A Guide for New Residents, 3rd edition',

  // Board question 1: a committed guess before anything is taught (St. Hilaire, Chan & Ahn 2024).
  // Typed, never marked. Facts: H01 (AD 43; Boudicca resisted), H02 (AD 410; Angles, Saxons and
  // Jutes came after), H03 (Vikings raid from 789).
  guess: {
    id: 'guess',
    board: 'Why did the Romans leave?',
    // H01 (about 400 years of Roman rule), H02 (AD 410); in parts: the note, the question, the nudge
    text: { lead: 'Rome ruled Britain for about 400 years.', aside: "A guess. It isn't marked." },
    free: false,
    predict: true,
    // her four answers to pick from (and 'unsure'); 'own' only for a typed guess from an old link
    choices: [
      { id: 'boudicca', label: "Boudicca's revolt", match: ['boudicca', 'revolt', 'iceni', 'rebellion', 'rebels'] },
      { id: 'army', label: 'Rome needed its army elsewhere', match: ['army', 'soldiers', 'elsewhere', 'empire', 'needed', 'defend'] },
      { id: 'vikings', label: 'The Vikings drove them out', match: ['vikings', 'viking'] },
      { id: 'saxons', label: 'The Saxons beat them', match: ['saxons', 'saxon', 'angles', 'jutes'] },
      { id: 'own', label: 'Her own guess' },
      { id: 'unsure', label: 'Not sure' },
    ],
    // said when she commits. {guess}: her words, short.
    after: "Hold on to that. Let's find out.",
    afterUnsure: "Fair. Let's find out.",
    empty: 'Any guess will do. One word is fine.',
    // what Orbit writes on the board under the question
    boardLine: 'You: {guess}',
    boardUnsure: 'You: not sure yet',
    callbackAt: 'h02',
    // at h02, small, under the beat's own line. Honest: he can't judge free text, so he compares, never grades.
    callback: {
      army: 'You said "{guess}". Compare.',
      boudicca: 'You said "{guess}". She fought, but Rome stayed.',
      vikings: 'You said "{guess}". They came much later.',
      saxons: 'You said "{guess}". Compare.',
      own: 'You said "{guess}". Compare.',
      unsure: 'Here is the answer.',
    },
  },

  // in-class questions, each one moment later; the last at the wrap. The test questions q1–q5 are not
  // in the class any more: they are the mock test, her choice, after it (Liam, 18 Nov 2026).
  order: ['guess', 'h01', 'h02', 'c1', 'h03', 'c2', 'h04', 'c3', 'h05', 'c4', 'wrap', 'c5'],

  // Five beats, one cause leading to the next. art: js/lessons/history-art.js.
  beats: {
    h01: { n: 1, fact: 'H01', art: 'rome_lands', note: 'AD 43: Rome *invades*.',
      cue: 'Rome *lands*.', recap: 'Rome, landing.',
      says: { lead: 'In AD 43, Rome took almost all of Britain.' } },
    h02: { n: 2, fact: 'H02', art: 'rome_leaves', note: 'AD 410: the army *leaves*.', ring: true,
      cue: 'Rome *leaves*.', recap: 'Rome, leaving.',
      says: { lead: 'The army went home to defend the empire. Saxons came after.' } },
    h03: { n: 3, fact: 'H03', art: 'longship', note: '789: *Vikings* raid.',
      cue: 'The *raids*.', recap: 'The raids.',
      says: { lead: 'Vikings raided. King Alfred united the kingdoms and beat them.' } },
    h04: { n: 4, fact: 'H04', art: 'hastings', note: '1066: the *Normans* win.',
      cue: 'A battle at *Hastings*.', recap: 'A battle at Hastings.',   // H04
      says: { lead: 'William of Normandy beat King Harold at Hastings.', body: 'Harold was killed. Nobody has invaded and won since.' } },
    h05: { n: 5, fact: 'H05', art: 'charter', note: '1215: *Magna Carta*.', ring: true,
      cue: 'A *charter* with a seal.', recap: 'A charter with a seal.',
      says: { lead: 'Even the king was under the law.', body: 'King John\'s nobles forced him to accept it.' } },
    // the span read back, then the questions. No sketch: a handwritten line under the timeline.
    // Only dates (H01–H05); no claim that one led to the next (the sheet marks its chain as inference).
    wrap: { n: 6, art: null, note: '*AD 43* to 1215.',
      says: { lead: 'Five moments, AD 43 to 1215.' } },
  },


  questions: { ...C, ...Q },
  teach: TEACH,

  // The fuller version of each moment (Liam, 22 Nov 2026: the class stays light; the detail is here, in
  // Notes, where she chooses to read it). Facts: H01–H05.
  notes: [
    { at: 'h01', title: 'AD 43: Rome invades.', line: 'Rome took almost all of Britain under Emperor Claudius. Some fought back, like Boudicca of the Iceni.' },
    { at: 'h02', title: 'AD 410: the army leaves.', line: 'Rome needed its soldiers to defend the rest of its empire. Angles, Saxons and Jutes came after.' },
    { at: 'h03', title: '789: Vikings raid.', line: 'From 789, Vikings from Denmark and Norway raided the separate kingdoms. King Alfred united them and beat the Vikings.' },
    { at: 'h04', title: '1066: the Normans win.', line: 'William of Normandy beat King Harold at Hastings, and Harold was killed. Nobody has invaded England and won since.' },
    { at: 'h05', title: '1215: Magna Carta.', line: 'King John\'s nobles forced him to accept Magna Carta: even the king was under the law.' },
  ],

  // after the last question
  end: {
    line: "That's the class. Round two on the ones that got you?",
    allRight: "All five, first go. Fine, you don't need me anymore.",
    // after "Correct your mistakes"
    fixedAll: 'All put right.',
    fixedSome: 'Better. The rest are still on the list if you want them.',
    reviewMissed: "That's the lot. Want another go at the ones that got you?",
    reviewDone: 'All right this time. Practise again whenever you like.',
  },

  after: {
    test: {
      seconds: 300,              // only if she times it (untimed by default): a minute a question
      blurb: '{n} questions, the way the real Life in the UK Test asks them.',
      questions: IDS.map(id => Q[id]),
    },
  },

  // the home router (flow.js): typed words that mean "this class"
  // in this class (H01–H05)
  topicWords: ['history', 'romans', 'roman', 'rome', 'claudius', 'caesar', 'boudicca', 'iceni', 'saxons', 'saxon', 'anglo saxons',
    'jutes', 'angles', 'vikings', 'viking', 'alfred', 'normans', 'norman', 'hastings', '1066', 'william', 'harold', 'magna carta',
    'king john', 'kings', 'monarchy'],
  // history from the same chapter that this class doesn't reach yet (H06–H18): the class starts, and Orbit says so
  laterWords: ['tudors', 'tudor', 'black death', 'bosworth', 'wars of the roses', 'armada', 'elizabeth', 'stuarts', 'stuart',
    'civil war', 'cromwell', 'glorious revolution', 'bill of rights', 'act of union', 'culloden', 'jacobites', 'slave trade',
    'slavery', 'wilberforce', 'nhs', 'welfare state', 'attlee', 'victorian', 'industrial revolution'],
};
