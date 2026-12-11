// SAT class 1: "Where two lines meet" (systems of two linear equations in two variables, an SAT Algebra
// skill). Written from work/product-designer/sat-systems-class-script.md, approved by Liam on 18 Nov 2026.
//
// The same teaching flow as the history class (js/lessons/uk-history.js): a committed guess, six moments
// drawn live on a graph board (js/lessons/sat-art.js, the flat sheet, not the timeline camera), a question
// about each moment one moment later (none about the algebra moment), no test at the end; then "What
// next?" with the mock test (our own SAT-style questions, never College Board's), Correct your mistakes
// and Teach Orbit. Every number here is worked through in the script's "Checked" section.
//
// Ids are stable once shipped: saved answers are keyed `sat-systems:c1` and so on. The moments are s1–s6
// (not m1–m6: js/klass.js keeps those for the tree class's struggle steps).

const C = {
  c1: {
    id: 'c1',
    text: 'Back to y = 2x + 1. Which point is on that line?',
    again: 'Which point is on y = 2x + 1?',
    choices: [
      { id: 'p25', label: '(2, 5)', right: true, match: ['2 5', '2,5'] },
      { id: 'p52', label: '(5, 2)', match: ['5 2', '5,2'], no: 'Not (5, 2).', refute: 'x comes first: x = 5 gives 11.' },
      { id: 'p02', label: '(0, 2)', match: ['0 2', '0,2'], no: 'Not (0, 2).', refute: 'x = 0 gives y = 1.' },
    ],
    right: 'Yes. 2 × 2 + 1 = 5.',
    recovered: 'There it is.',
    answer: '(2, 5): 2 × 2 + 1 = 5.',
    lookBack: 's1',
    lookAgain: 'Every point on the line is an answer.',
    analogy: 'x across, then y up. x = 2 gives (2, 5).',
  },
  c2: {
    id: 'c2',
    text: 'Back to the two lines. What does the point where they cross tell you?',
    again: 'What does the crossing tell you?',
    choices: [
      { id: 'both', label: 'The x and y that make both true', right: true, match: ['both', 'both true', 'solution'] },
      { id: 'axis', label: 'Where each line crosses the y-axis', match: ['axis', 'intercept'], no: 'Not the y-axis.', refute: "That's where x = 0." },
      { id: 'steep', label: 'Which line is steeper', match: ['steeper', 'steep', 'slope'], no: 'Not the steepness.', refute: "That's the slope." },
    ],
    right: 'Yes. One pair, both equations.',
    recovered: 'There it is.',
    answer: 'The crossing is the x and y that make both equations true.',
    lookBack: 's2',
    lookAgain: 'Only the crossing is on both lines: (1, 3).',
    analogy: 'Each line is one equation. Only the crossing is on both.',
  },
  c3: {
    id: 'c3',
    text: 'y = 3x + 2 and y = 3x − 5. How many solutions?',
    again: 'So how many solutions?',
    choices: [
      { id: 'one', label: 'Exactly one', match: ['one', '1'], no: 'Not one.', refute: 'Same slope, 3. They never cross.' },
      { id: 'none', label: 'None', right: true, match: ['none', 'no solution', 'zero', '0'] },
      { id: 'many', label: 'Infinitely many', match: ['infinitely', 'infinite', 'many'], no: 'Not infinitely many.', refute: 'That needs the same line twice.' },
    ],
    right: 'Yes. Parallel, so none.',
    recovered: 'There it is.',
    answer: 'None: same slope, different start, so they never cross.',
    lookBack: 's4',
    lookAgain: 'Same slope, new start: the lines never meet.',
    analogy: 'Two cars, same speed, one ahead: the gap never closes.',
  },
  c4: {
    id: 'c4',
    text: 'y = x + 3 and 3y = 3x + 9. How many solutions?',
    again: 'How many solutions, then?',
    choices: [
      { id: 'none', label: 'None', match: ['none', 'no solution', 'zero'], no: 'Not none.', refute: 'Divide the second by 3: the same line.' },
      { id: 'many', label: 'Infinitely many', right: true, match: ['infinitely', 'infinite', 'many'] },
      { id: 'one', label: 'Exactly one', match: ['one', '1'], no: 'Not one.', refute: 'One needs different slopes.' },
    ],
    right: 'Yes. Same line twice.',
    recovered: 'There it is.',
    answer: 'Infinitely many: 3y = 3x + 9 is y = x + 3 again.',
    lookBack: 's5',
    lookAgain: 'One equation times a number is the same line: every point works.',
    analogy: 'One equation times a number: the same line in disguise.',
  },
  c5: {
    id: 'c5',
    text: 'In the ticket problem, what does a + s = 10 count?',
    again: 'What does a + s = 10 count?',
    choices: [
      { id: 'money', label: 'The money taken', match: ['money', 'dollars', 'cost'], no: 'Not the money.', refute: 'The money is 5a + 3s = 38.' },
      { id: 'tickets', label: 'The number of tickets', right: true, match: ['tickets', 'number', 'how many'] },
      { id: 'adults', label: 'Only the adult tickets', match: ['adult', 'adults'], no: 'Not only adults.', refute: 'a + s is all the tickets.' },
    ],
    right: 'Yes. Adults plus students: 10 tickets.',
    recovered: 'There it is.',
    answer: 'The number of tickets: adults plus students.',
    lookBack: 's6',
    lookAgain: 'One equation per fact: how many tickets, and how much money.',
    analogy: 'One equation per fact: how many, and how much.',
  },
};

// The mock test: five SAT-style questions of our own, four choices each (the SAT's own format)
const T = [
  { id: 't1', text: 'Which (x, y) solves the system y = 3x − 2 and y = x + 4?',
    choices: [{ id: 'a', label: '(3, 7)', right: true }, { id: 'b', label: '(7, 3)' }, { id: 'c', label: '(2, 6)' }, { id: 'd', label: '(−3, 1)' }],
    lookAgain: 'Set them equal: x = 3, then y = 7.' },
  { id: 't2', text: 'x + y = 12 and x − y = 4. What is x?',
    choices: [{ id: 'a', label: '4' }, { id: 'b', label: '6' }, { id: 'c', label: '8', right: true }, { id: 'd', label: '16' }],
    lookAgain: 'Add the two equations: 2x = 16, so x = 8 (and y = 4).' },
  { id: 't3', text: 'How many solutions: y = −2x + 5 and 4x + 2y = 10?',
    choices: [{ id: 'a', label: 'Zero' }, { id: 'b', label: 'Exactly one' }, { id: 'c', label: 'Exactly two' }, { id: 'd', label: 'Infinitely many', right: true }],
    lookAgain: 'Halve the second: y = −2x + 5. The same line.' },
  { id: 't4', text: 'For which k does y = kx + 3 and y = 6x − 1 have no solution?',
    choices: [{ id: 'a', label: '−6' }, { id: 'b', label: '1/6' }, { id: 'c', label: '3' }, { id: 'd', label: '6', right: true }],
    lookAgain: 'No solution means same slope, different start: k = 6.' },
  { id: 't5', text: 'A café sells muffins for $2 and coffees for $3. Sara buys 7 items for $17. How many coffees?',
    choices: [{ id: 'a', label: '2' }, { id: 'b', label: '3', right: true }, { id: 'c', label: '4' }, { id: 'd', label: '5' }],
    lookAgain: 'm + c = 7 and 2m + 3c = 17: c = 3.' },
];

export const SAT_SYSTEMS = {
  id: 'sat-systems',
  title: 'Where two lines meet',
  test: 'SAT',
  board: 'sheet',                        // a graph board drawn live (not the history class's timeline camera)

  // a committed guess before anything is taught (never marked); picked from bubbles
  guess: {
    id: 'guess',
    board: 'How many answers can two equations *share*?',
    text: { lead: 'y = 2x + 1 and y = −x + 4.', aside: 'Take a guess.' },
    free: false,
    choices: [
      { id: 'one', label: 'Exactly one' },
      { id: 'none', label: 'None' },
      { id: 'many', label: 'Infinitely many' },
      { id: 'depends', label: 'It depends' },
      { id: 'unsure', label: 'Not sure' },     // a beginner shouldn't have to pretend (22 Nov 2026)
    ],
    after: "Hold on to that. Let's find out.",
    afterUnsure: "Fair. Let's find out.",
    empty: 'Any guess will do.',
    boardLine: 'You: {guess}',
    boardUnsure: 'You: not sure yet',
    callbackAt: 's5',
    callback: {
      depends: 'You said it depends. It does: one, none, or infinitely many.',
      one: 'You guessed one. Often, but not always.',
      none: 'You guessed none. Sometimes, when the lines are parallel.',
      many: "You guessed infinitely many. Only when it's the same line twice.",
      own: '',
      unsure: '',
    },
  },

  // the in-class questions one moment later (none about s3, the algebra: the mock test checks it twice)
  order: ['guess', 's1', 's2', 'c1', 's3', 'c2', 's4', 's5', 'c3', 's6', 'c4', 'wrap', 'c5'],

  beats: {
    s1: { n: 1, art: 'sat_line', note: 'Every point is an *answer*.',
      says: { lead: 'A line is every answer.', body: 'x = 0 gives 1, x = 1 gives 3, x = 2 gives 5.' } },
    s2: { n: 2, art: 'sat_cross', note: 'Both true where they *cross*.', ring: true,
      says: { lead: 'The solution is where they cross.', body: 'Only (1, 3) is on both lines.' } },
    s3: { n: 3, art: 'sat_algebra', note: 'Set them equal: *x = 1*.',
      says: { lead: 'Or set them equal.', body: '2x + 1 = −x + 4, so x = 1.' } },
    s4: { n: 4, art: 'sat_parallel', note: 'Same slope, new start: *none*.', ring: true,
      says: { lead: 'Same slope. They never meet.', body: 'Both rise by 2, always 4 apart.' } },
    s5: { n: 5, art: 'sat_same', note: 'One line, twice: *infinitely* many.',
      says: { lead: 'Same line twice: every point works.' } },
    s6: { n: 6, art: 'sat_tickets', note: '10 tickets, $38: *4 adult*.',
      says: { lead: 'Words into two lines: a + s = 10, 5a + 3s = 38.', body: 'They cross at a = 4.' } },
    wrap: { n: 7, art: null, note: '*One*, *none*, or *infinitely* many.',
      says: { lead: 'One, none, or infinitely many.', body: 'Check the slopes first.' } },
  },

  questions: C,

  // The basics, before the guess (Liam, 22 Nov 2026: "prepare the user as if they have a complete beginner
  // level in mathematics"). Three moments, one idea each, about a minute: what an equation is, what (x, y)
  // means, and how you know a pair is right (put the numbers in, both sides match). One small try. It
  // plays for "New to me" in Algebra and is offered for "Still tricky" or no level (flow.js); it hands
  // over to s1, which draws many pairs as a line, and c1 checks it, so nothing here is asked twice.
  basics: {
    order: ['w1', 'w1q', 'w2', 'w3'],
    beats: {
      w1: { n: 0, art: 'basics_rule', note: 'Pick x, the rule gives *y*.',
        says: { lead: 'An equation is a rule: pick x, get y.', body: 'x = 2 gives 2 × 2 + 1 = 5.' } },
      w2: { n: 0, art: 'basics_pair', note: '(2, 5): *x* first, then y.',
        says: { lead: 'A pair is (x, y). x always comes first.', body: '(2, 5): 2 across, then 5 up.' } },
      w3: { n: 0, art: 'basics_check', note: 'Both sides match: *true*.', ring: true,
        says: { lead: 'A solution is a pair that makes it true.', body: '5 = 2 × 2 + 1. Both sides match.' } },
    },
    questions: {
      w1q: {
        id: 'w1q', warmup: true,             // a try, never saved as a mistake or a skill
        text: 'Your turn. In y = 2x + 1, what is y when x = 3?',
        again: 'x = 3. What is y?',
        choices: [
          { id: 'six', label: '6', no: 'Not 6.', refute: '6 is 2 × 3. Then add the 1.' },
          { id: 'seven', label: '7', right: true },
          { id: 'eight', label: '8', no: 'Not 8.', refute: '2 × 3 is 6, and 6 + 1 is 7.' },
        ],
        right: 'Yes. 2 × 3 + 1 = 7.',
        recovered: 'There it is.',
        answer: '7: 2 × 3 + 1 = 7.',
        lookBack: 'w1',
        lookAgain: 'Multiply x by 2, then add 1.',
        analogy: 'A recipe: double it, then add one. 6, then 7.',
      },
    },
  },

  teach: {
    intro: "Your turn. I'll get some of it wrong. Put me right.",
    why: 'Explaining something to someone else is one of the best ways to make it stick.',
    items: [
      { id: 't1', at: 's4', claim: 'Two lines with the same slope always cross once. Right?',
        fix: { id: 'fix', label: 'No. Same slope, new start: they never cross', match: ['no', 'never'] },
        agree: { id: 'agree', label: 'Yes', match: ['yes'] },
        thanks: 'Never, then. Noted.',
        oops: 'Hm, no: same slope and a different start means they never meet.' },
      { id: 't2', at: 's2', claim: 'So the solution is where a line crosses the y-axis.',
        fix: { id: 'fix', label: "No. It's where the two lines cross", match: ['no', 'cross', 'each other'] },
        agree: { id: 'agree', label: 'Yes', match: ['yes'] },
        thanks: 'Each other, not the axis. Got it.',
        oops: 'Wait. The solution is where the lines cross each other.' },
      { id: 't3', at: 's5', claim: "And if one equation is the other times 2, there's no solution.",
        fix: { id: 'fix', label: 'No. Same line: infinitely many', match: ['no', 'same line', 'infinitely'] },
        agree: { id: 'agree', label: 'Yes', match: ['yes'] },
        thanks: 'Same line in disguise. Right.',
        oops: 'Hm, no: times 2 gives the same line, so every point works.' },
    ],
    done: 'Three for three. You can teach this.',
    doneSome: 'Thanks. I needed that.',
  },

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
      seconds: 480,                // only if she times it: the SAT's pace, about 95 seconds a Math question
      blurb: '{n} questions, the way the real SAT asks them.',
      questions: T,
    },
  },

  // the notes cards on home (built later): one per moment
  notes: [
    { at: 's1', title: 'A line is every answer.', line: 'Each pair (x, y) that makes y = 2x + 1 true is a point, and every one sits on the line.' },
    { at: 's2', title: 'The solution is the crossing.', line: 'Where two lines cross is the pair that makes both true.' },
    { at: 's3', title: 'Or set them equal.', line: 'Two "y =" equations: set the right sides equal, solve for x, then y.' },
    { at: 's4', title: 'Same slope, new start: none.', line: 'Parallel lines start 4 apart and stay 4 apart. Setting them equal gives 1 = −3: never true, so no solution.' },
    { at: 's5', title: 'Same line twice: infinitely many.', line: 'Halve 2y = 4x + 2 and you get y = 2x + 1 again. One is a multiple of the other, so every point works.' },
    { at: 's6', title: 'Words into two lines.', line: 'One equation per fact (how many, how much). On test day, graph both in Desmos and read the crossing.' },
  ],

  topicWords: ['sat', 'systems', 'system of equations', 'linear', 'equations', 'lines', 'algebra', 'slope'],
};
