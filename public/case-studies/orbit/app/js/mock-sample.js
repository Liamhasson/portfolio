// A sample of the real Life in the UK mock (Lab 2, 27 Nov 2026): 10 questions to judge the feel, in the
// real test's four formats (one of four; TRUE or FALSE; which of two statements is correct; which TWO).
// Written only from the fact sheets (work/researcher/history-facts.md, government-facts.md), and only
// from facts the built classes teach, so everything asked is taught somewhere in the app. Each
// question names its fact. Wrong options are real-sounding mix-ups, never jokes. Liam reviews them
// before the full pool (24 a run) is written.
//
// The real test: 24 questions in 45 minutes, pass at 75% (18 of 24), per GOV.UK. The sample keeps the
// pace: 10 questions in 19 minutes.
export const SAMPLE_MOCK = {
  id: 'life-in-the-uk-sample',
  test: 'Life in the UK Test',
  title: 'Mock test',
  seconds: 19 * 60,
  pass: 0.75,
  questions: [
    // H01: Caesar's attempt in 55 BC failed; Claudius led the invasion of AD 43
    { id: 'm01', kind: 'one', fact: ['H01'],
      text: 'Who led the Roman invasion of Britain in AD 43?',
      choices: [
        { id: 'claudius', label: 'Emperor Claudius', right: true },
        { id: 'caesar', label: 'Julius Caesar' },
        { id: 'alfred', label: 'King Alfred' },
        { id: 'william', label: 'William, Duke of Normandy' },
      ] },
    // H01: some tribes resisted, for example Boudicca of the Iceni
    { id: 'm02', kind: 'truefalse', fact: ['H01'],
      text: 'Is the statement below TRUE or FALSE?',
      statement: 'Boudicca of the Iceni fought against the Romans.',
      choices: [{ id: 'true', label: 'TRUE', right: true }, { id: 'false', label: 'FALSE' }] },
    // H02: the settlers' languages (Jutes, Angles, Saxons) are the base of modern English
    { id: 'm03', kind: 'which', fact: ['H02'],
      text: 'Which of these statements is correct?',
      choices: [
        { id: 'saxon', label: 'The languages of the Anglo-Saxon settlers are the base of modern English.', right: true },
        { id: 'latin', label: 'Latin, the language of the Romans, is the base of modern English.' },
      ] },
    // H03: the Vikings came from Denmark and Norway
    { id: 'm04', kind: 'one', fact: ['H03'],
      text: 'Where did the Vikings come from?',
      choices: [
        { id: 'dk-no', label: 'Denmark and Norway', right: true },
        { id: 'normandy', label: 'Normandy' },
        { id: 'rome', label: 'Rome' },
        { id: 'ireland', label: 'Ireland' },
      ] },
    // H04: William ordered the Domesday survey of land and people
    { id: 'm05', kind: 'truefalse', fact: ['H04'],
      text: 'Is the statement below TRUE or FALSE?',
      statement: 'After 1066, William ordered the Domesday survey of land and people.',
      choices: [{ id: 'true', label: 'TRUE', right: true }, { id: 'false', label: 'FALSE' }] },
    // H05: even the king was under the law; it limited his right to raise taxes or change laws alone
    { id: 'm06', kind: 'two', fact: ['H05'],
      text: 'Which TWO did Magna Carta establish in 1215?',
      choices: [
        { id: 'law', label: 'Even the king was under the law', right: true },
        { id: 'tax', label: "Limits on the king's right to raise taxes", right: true },
        { id: 'vote', label: 'Every adult could vote' },
        { id: 'scot', label: 'England and Scotland became one kingdom' },
      ] },
    // G01: the constitution is not set out in one document
    { id: 'm07', kind: 'one', fact: ['G01'],
      text: 'Which of these describes the UK\'s constitution?',
      choices: [
        { id: 'uncodified', label: 'It is not written down in one single document', right: true },
        { id: 'magna', label: 'It is a single document signed in 1215' },
        { id: 'pm', label: 'Each new Prime Minister writes it again' },
        { id: 'monarch', label: 'Only the monarch can change it' },
      ] },
    // G02: the monarch opens each new session of Parliament with a speech written by the government
    { id: 'm08', kind: 'truefalse', fact: ['G02'],
      text: 'Is the statement below TRUE or FALSE?',
      statement: 'The monarch writes the speech that opens each new session of Parliament.',
      choices: [{ id: 'true', label: 'TRUE' }, { id: 'false', label: 'FALSE', right: true }] },
    // G04: if an MP dies or resigns, a by-election fills the seat
    { id: 'm09', kind: 'which', fact: ['G04'],
      text: 'Which of these statements is correct?',
      choices: [
        { id: 'empty', label: 'If an MP dies or resigns, the seat stays empty until the next General Election.' },
        { id: 'by', label: 'If an MP dies or resigns, a by-election is held to fill the seat.', right: true },
      ] },
    // G05: the cabinet holds senior ministers such as the Chancellor of the Exchequer and the Home Secretary
    { id: 'm10', kind: 'two', fact: ['G05'],
      text: 'Which TWO are members of the cabinet?',
      choices: [
        { id: 'chancellor', label: 'The Chancellor of the Exchequer', right: true },
        { id: 'home', label: 'The Home Secretary', right: true },
        { id: 'opp', label: 'The Leader of the Opposition' },
        { id: 'monarch', label: 'The monarch' },
      ] },
  ],
};
