// SAT class 2: "Slope as a rate" (linear functions: slope as a rate of change, the y-intercept as the
// start). From work/product-designer/sat-slope-class-script.md, approved by Liam on 18 Nov 2026.
// The same flow and shape as class 1 (js/lessons/sat-systems.js); drawings in js/lessons/sat-art.js.
// Every number is worked through in the script's "Checked" section. Our own questions only.
// Ids are stable once shipped: saved answers are keyed `sat-slope:c1` and so on.

const C = {
  c1: {
    id: 'c1',
    text: 'Back to rise over run. Slope through (0, 1) and (3, 7)?',
    again: 'So what is the slope?',
    choices: [
      { id: 'two', label: '2', right: true, match: ['2', 'two'] },
      { id: 'three', label: '3', match: ['3', 'three'], no: 'Not 3.', refute: "That's the run. 6 ÷ 3 = 2." },
      { id: 'six', label: '6', match: ['6', 'six'], no: 'Not 6.', refute: "That's the rise. Divide by the run, 3: slope 2." },
    ],
    right: 'Yes. Up 6, across 3.',
    recovered: 'There it is.',
    answer: 'Slope 2: up 6, across 3.',
    lookBack: 's1',
    lookAgain: 'Slope is rise over run.',
    analogy: 'Up 6 while going across 3: every 1 across is 2 up.',
  },
  c2: {
    id: 'c2',
    text: 'Back to the taxi. What does the slope, 2, mean?',
    again: 'What does the 2 mean?',
    choices: [
      { id: 'permile', label: '$2 for each mile', right: true, match: ['each mile', 'per mile', 'mile'] },
      { id: 'getin', label: '$2 to get in', match: ['get in', 'fee', 'start'], no: 'Not getting in.', refute: "That's the start, $3." },
      { id: 'flipped', label: '2 miles per dollar', match: ['miles per dollar', 'per dollar'], no: 'Flipped.', refute: "It's dollars per mile: $2 each mile." },
    ],
    right: 'Yes. A rate: per mile.',
    recovered: 'There it is.',
    answer: '$2 for each mile.',
    lookBack: 's2',
    lookAgain: 'In words, slope is a rate: $2 per mile.',
    analogy: "Read the slope with 'per': $2 per mile.",
  },
  c3: {
    id: 'c3',
    text: 'Back to the start. A plumber charges C = 50 + 30h. What is the $50?',
    again: 'What is the $50?',
    choices: [
      { id: 'fee', label: 'The fee before any work', right: true, match: ['fee', 'before', 'start'] },
      { id: 'perhour', label: 'The cost per hour', match: ['per hour', 'hour'], no: 'Not per hour.', refute: 'Per hour is the number with h: $30.' },
      { id: 'hours', label: 'The cost of 50 hours', match: ['50 hours'], no: 'Not hours.', refute: '50 is dollars, at h = 0.' },
    ],
    right: 'Yes. The start, at 0 hours.',
    recovered: 'There it is.',
    answer: 'The fee before any work: C at h = 0.',
    lookBack: 's3',
    lookAgain: 'The y-intercept is the start.',
    analogy: 'Put h = 0: you pay $50 before any work.',
  },
  c4: {
    id: 'c4',
    text: 'Back to the gym. A plan costs C = 12 + 9m. What does each month add?',
    again: 'What does each month add?',
    choices: [
      { id: 'twelve', label: '$12', match: ['12'], no: 'Not $12.', refute: '12 comes once, at the start.' },
      { id: 'nine', label: '$9', right: true, match: ['9', 'nine'] },
      { id: 'twentyone', label: '$21', match: ['21'], no: 'Not $21.', refute: "That's the total after one month: 12 + 9." },
    ],
    right: 'Yes. The number with m.',
    recovered: 'There it is.',
    answer: '$9: the number with m.',
    lookBack: 's4',
    lookAgain: 'The rate is the number with the variable.',
    analogy: 'When m goes up by 1, only 9m changes: $9 more.',
  },
  c5: {
    id: 'c5',
    text: 'Back to the battery. 200 liters, draining 5 a minute. Which equation?',
    again: 'Which equation fits the tank?',
    choices: [
      { id: 'right', label: 'L = 200 − 5t', right: true, match: ['200 - 5t', '200 − 5t'] },
      { id: 'flipped', label: 'L = 5 − 200t', match: ['5 - 200t', '5 − 200t'], no: 'Flipped.', refute: '200 is the start, and −5 is the rate.' },
      { id: 'plus', label: 'L = 200 + 5t', match: ['200 + 5t'], no: 'Not +5.', refute: 'Draining goes down: the rate is −5.' },
    ],
    right: 'Yes. Start 200, down 5 a minute.',
    recovered: 'There it is.',
    answer: 'L = 200 − 5t: start 200, down 5 a minute.',
    lookBack: 's5',
    lookAgain: 'A falling line has a negative slope.',
    analogy: 'Start alone, the rate with t, and minus because it falls.',
  },
};

const T = [
  { id: 't1', text: 'What is the slope of the line through (2, 3) and (6, 11)?',
    choices: [{ id: 'a', label: '1/2' }, { id: 'b', label: '2', right: true }, { id: 'c', label: '4' }, { id: 'd', label: '8' }],
    lookAgain: 'Up 8, across 4: 8 ÷ 4 = 2.' },
  { id: 't2', text: 'A car rental costs C = 45 + 0.2m dollars for m miles. What does 0.2 represent?',
    choices: [{ id: 'a', label: 'The cost per mile', right: true }, { id: 'b', label: 'The fixed fee' }, { id: 'c', label: 'The miles driven' }, { id: 'd', label: 'The total cost' }],
    lookAgain: 'The number with the variable is the rate: $0.20 a mile.' },
  { id: 't3', text: 'A candle is 30 cm tall and burns 2 cm an hour. After how many hours is it 18 cm tall?',
    choices: [{ id: 'a', label: '4' }, { id: 'b', label: '6', right: true }, { id: 'c', label: '9' }, { id: 'd', label: '12' }],
    lookAgain: '30 − 2h = 18, so 2h = 12 and h = 6.' },
  { id: 't4', text: 'Which line has slope −3 and y-intercept 4?',
    choices: [{ id: 'a', label: 'y = −3x + 4', right: true }, { id: 'b', label: 'y = 4x − 3' }, { id: 'c', label: 'y = 3x + 4' }, { id: 'd', label: 'y = −4x + 3' }],
    lookAgain: 'The slope goes with x, the intercept alone.' },
  { id: 't5', text: 'x is 1, 3, 5 and y is 7, 13, 19. Which equation fits?',
    choices: [{ id: 'a', label: 'y = 3x + 4', right: true }, { id: 'b', label: 'y = 6x + 1' }, { id: 'c', label: 'y = 3x + 7' }, { id: 'd', label: 'y = 2x + 5' }],
    lookAgain: 'Slope 3. Then 7 = 3 + b, so b = 4.' },
];

export const SAT_SLOPE = {
  id: 'sat-slope',
  title: 'Slope as a rate',
  test: 'SAT',
  board: 'sheet',

  guess: {
    id: 'guess',
    board: 'Which number is the *slope*?',
    text: { lead: 'Taxi: $3 to get in, $2 a mile.', aside: 'Take a guess.' },
    free: false,
    choices: [
      { id: 'three', label: '3' },
      { id: 'two', label: '2' },
      { id: 'five', label: '5' },
      { id: 'unsure', label: 'Not sure' },
    ],
    after: "Hold on to that. Let's find out.",
    afterUnsure: "Fair. Let's find out.",
    empty: 'Any guess will do.',
    boardLine: 'You: {guess}',
    boardUnsure: 'You: not sure yet',
    callbackAt: 's2',
    callback: {
      two: "You said 2. That's the rate.",
      three: "You guessed 3. That's the start, coming up next.",
      five: 'You guessed 5: one mile\'s fare, start plus rate.',
      unsure: 'Now you know: 2.',
      own: '',
    },
  },

  order: ['guess', 's1', 's2', 'c1', 's3', 'c2', 's4', 'c3', 's5', 'c4', 's6', 'c5', 'wrap'],

  beats: {
    s1: { n: 1, art: 'slope_rise', note: 'Slope = *rise* over run.',
      says: { lead: 'Slope is rise over run.', body: 'Up 4, across 2: slope 2.' } },
    s2: { n: 2, art: 'slope_rate', note: 'Slope: *$2 per mile*.', ring: true,
      says: { lead: 'In words, slope is a rate: $2 per mile.' } },
    s3: { n: 3, art: 'slope_start', note: 'The start: *$3* at 0 miles.',
      says: { lead: 'The y-intercept is the start.', body: '$3 at 0 miles: the fee to get in.' } },
    s4: { n: 4, art: 'slope_gym', note: 'The rate rides *with m*.', ring: true,
      says: { lead: 'The rate is the number with the variable.', body: 'C = 15m + 40: $15 a month, $40 once.' } },
    s5: { n: 5, art: 'slope_battery', note: 'Going down: slope *−8*.',
      says: { lead: 'A falling line has a negative slope.', body: 'B = 100 − 8h: the battery loses 8% an hour.' } },
    s6: { n: 6, art: 'slope_table', note: 'From a table: *y = 3x + 5*.',
      says: { lead: 'A table works the same way.', body: 'Up 6 for every 2 across: slope 3.' } },
    wrap: { n: 7, art: null, note: '*Rate* with the variable, *start* alone.',
      says: { lead: 'Slope is the rate. The intercept is the start.', body: 'Find the number with the variable first.' } },
  },

  questions: C,

  teach: {
    intro: "Your turn. I'll get some of it wrong. Put me right.",
    why: 'Explaining something to someone else is one of the best ways to make it stick.',
    items: [
      { id: 't1', at: 's1', claim: 'Slope is where the line crosses the y-axis. Right?',
        fix: { id: 'fix', label: "No. That's the intercept. Slope is rise over run", match: ['no', 'intercept', 'rise'] },
        agree: { id: 'agree', label: 'Yes', match: ['yes'] },
        thanks: 'The start, not the slope. Got it.',
        oops: "Hm, no: that's the intercept. Slope is rise over run." },
      { id: 't2', at: 's4', claim: 'So in C = 15m + 40, the gym costs $40 a month.',
        fix: { id: 'fix', label: 'No. $15 a month, $40 once to join', match: ['no', '15'] },
        agree: { id: 'agree', label: 'Yes', match: ['yes'] },
        thanks: 'The number with m. Noted.',
        oops: 'Wait, the monthly part is 15m: $15 a month.' },
      { id: 't3', at: 's5', claim: 'And a line going down has a slope of zero.',
        fix: { id: 'fix', label: 'No. Going down means a negative slope', match: ['no', 'negative'] },
        agree: { id: 'agree', label: 'Yes', match: ['yes'] },
        thanks: 'Negative, then. Zero is flat.',
        oops: 'Hm, no: zero is flat. Going down is negative.' },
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
      seconds: 480,
      blurb: '{n} questions, the way the real SAT asks them.',
      questions: T,
    },
  },

  notes: [
    { at: 's1', title: 'Slope is rise over run.', line: 'Up 4, across 2: slope 2. Any two points give the same number.' },
    { at: 's2', title: 'Slope is a rate.', line: "Each extra mile adds $2, so the slope is $2 per mile. Rate words: per, each, every." },
    { at: 's3', title: 'The intercept is the start.', line: 'At 0 miles the fare is already $3, the fee to get in. So fare = 3 + 2m.' },
    { at: 's4', title: 'The rate rides with the variable.', line: 'C = 15m + 40: $15 a month, $40 once.' },
    { at: 's5', title: 'Falling means negative.', line: 'B = 100 − 8h loses 8% an hour: slope −8.' },
    { at: 's6', title: 'Tables work too.', line: 'y goes up 6 when x goes up 2: slope 3. At x = 0, y is 5. So y = 3x + 5.' },
  ],

  topicWords: ['slope', 'rate', 'linear function', 'intercept', 'rise over run'],
};
