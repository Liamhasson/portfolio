// SAT class 3: "However, therefore" (Reading and Writing, Expression of Ideas: transitions). From
// work/product-designer/sat-transitions-class-script.md (draft 2), approved by Liam on 18 Nov 2026.
// The first SAT class beyond maths: every transition is drawn as one of four arrows (same way, turn,
// result, zoom in), tested first with the five-second test (mock/arrows-test.html). Drawings in
// js/lessons/transitions-art.js. The same flow and shape as classes 1 and 2. Our own sentences only;
// every fact is common knowledge. Ids are stable once shipped: saved answers are `sat-transitions:c1`...

const C = {
  c1: {
    id: 'c1',
    text: 'Back to the bees. Which word joins two facts that point the same way?',
    again: 'Which word points the same way?',
    choices: [
      { id: 'moreover', label: 'Moreover', right: true, match: ['moreover'] },
      { id: 'however', label: 'However', match: ['however'], no: 'Not however.', refute: 'However turns back. Both facts here point the same way.' },
      { id: 'therefore', label: 'Therefore', match: ['therefore'], no: 'Not therefore.', refute: 'Therefore needs a cause and its result.' },
    ],
    right: 'Yes. One more point, same direction.',
    recovered: 'There it is.',
    answer: 'Moreover: one more point, the same way.',
    lookBack: 's1',
    lookAgain: 'The same way: one more point.',
    analogy: 'Two good things about bees: the same way, so moreover.',
  },
  c2: {
    id: 'c2',
    text: '“The trail looked short on the map. ___, it took us five hours.” Which word fits?',
    again: 'Which word fits the trail?',
    choices: [
      { id: 'however', label: 'However', right: true, match: ['however'] },
      { id: 'example', label: 'For example', match: ['for example', 'example'], no: 'Not for example.', refute: "Five hours isn't one case of “short”." },
      { id: 'moreover', label: 'Moreover', match: ['moreover'], no: 'Not moreover.', refute: 'Moreover adds the same way. Five hours goes against “short”.' },
    ],
    right: 'Yes. Short turns into five hours.',
    recovered: 'There it is.',
    answer: 'However: short turns into five hours.',
    lookBack: 's2',
    lookAgain: 'A turn: the second goes against the first.',
    analogy: "Expected short, got long: that's a turn.",
  },
  c3: {
    id: 'c3',
    text: '“The shop ran out of bread. ___, it started baking twice a day.” Which word?',
    again: 'Which word fits the shop?',
    choices: [
      { id: 'therefore', label: 'Therefore', right: true, match: ['therefore'] },
      { id: 'however', label: 'However', match: ['however'], no: 'Not however.', refute: 'Nothing turns: running out led to baking more.' },
      { id: 'example', label: 'For example', match: ['for example', 'example'], no: 'Not for example.', refute: "Baking more isn't one case of running out." },
    ],
    right: 'Yes. Running out led to baking more.',
    recovered: 'There it is.',
    answer: 'Therefore: running out led to baking more.',
    lookBack: 's3',
    lookAgain: 'A result: the first causes the second.',
    analogy: 'Ask: did the first make the second happen? Yes: a result.',
  },
  c4: {
    id: 'c4',
    text: '“Many cities are adding bike lanes. ___, our town painted one along the river.” Which word fits?',
    again: 'Which word fits the bike lanes?',
    choices: [
      { id: 'example', label: 'For example', right: true, match: ['for example', 'example'] },
      { id: 'therefore', label: 'Therefore', match: ['therefore'], no: 'Not therefore.', refute: "Other cities didn't cause it. It's one case." },
      { id: 'however', label: 'However', match: ['however'], no: 'Not however.', refute: 'Nothing turns: the town does the same thing.' },
    ],
    right: 'Yes. One town, one case.',
    recovered: 'There it is.',
    answer: 'For example: one town, one case.',
    lookBack: 's4',
    lookAgain: 'Zoom in: one case of the big idea.',
    analogy: 'Big idea, then one case of it: zoom in.',
  },
  c5: {
    id: 'c5',
    text: '“The tent was light enough to carry. ___, it stayed dry in heavy rain.” Which word fits?',
    again: 'Which word fits the tent?',
    choices: [
      { id: 'however', label: 'However', match: ['however'], no: 'Not however.', refute: 'Light and dry are both pluses: nothing turns.' },
      { id: 'moreover', label: 'Moreover', right: true, match: ['moreover'] },
      { id: 'therefore', label: 'Therefore', match: ['therefore'], no: 'Not therefore.', refute: "Being light doesn't make a tent stay dry." },
    ],
    right: 'Yes. Two pluses, the same way.',
    recovered: 'There it is.',
    answer: 'Moreover: two pluses, the same way.',
    lookBack: 's5',
    lookAgain: "A new fact isn't a turn.",
    analogy: 'Good news, then more good news: the same way.',
  },
};

// The mock test: five SAT-format questions, our own. 64 minutes for 54 Reading and Writing questions is
// about 71 seconds each: 6 minutes for 5.
const T = [
  { id: 't1', text: '“Solar panels work best in direct sun. ___, they still make some power on cloudy days.” Which choice completes the text?',
    choices: [{ id: 'a', label: 'However', right: true }, { id: 'b', label: 'Therefore' }, { id: 'c', label: 'For example' }, { id: 'd', label: 'Similarly' }],
    lookAgain: '“Best in sun” turns into “still some power when cloudy”: a turn.' },
  { id: 't2', text: '“The recipe called for fresh basil. ___, the cook used dried basil, which worked fine.” Which choice completes the text?',
    choices: [{ id: 'a', label: 'Instead', right: true }, { id: 'b', label: 'Moreover' }, { id: 'c', label: 'For instance' }, { id: 'd', label: 'Thus' }],
    lookAgain: 'One thing in place of another: a turn.' },
  { id: 't3', text: '“The river flooded the low fields every spring. ___, farmers planted their crops on higher ground.” Which choice completes the text?',
    choices: [{ id: 'a', label: 'As a result', right: true }, { id: 'b', label: 'Nevertheless' }, { id: 'c', label: 'For example' }, { id: 'd', label: 'In addition' }],
    lookAgain: 'The floods caused the move uphill: a result.' },
  { id: 't4', text: '“Some birds travel very long distances. ___, the Arctic tern flies from the Arctic to the Antarctic and back each year.” Which choice completes the text?',
    choices: [{ id: 'a', label: 'For example', right: true }, { id: 'b', label: 'However' }, { id: 'c', label: 'Therefore' }, { id: 'd', label: 'Likewise' }],
    lookAgain: 'One bird, one case of the big idea: zoom in.' },
  { id: 't5', text: '“The library added evening hours. ___, it opened a quiet study room.” Which choice completes the text?',
    choices: [{ id: 'a', label: 'Additionally', right: true }, { id: 'b', label: 'However' }, { id: 'c', label: 'As a result' }, { id: 'd', label: 'For instance' }],
    lookAgain: 'Two new things, the same way: neither caused the other.' },
];

export const SAT_TRANSITIONS = {
  id: 'sat-transitions',
  title: 'However, therefore',
  test: 'SAT',
  board: 'sheet',

  guess: {
    id: 'guess',
    board: 'It was raining. *?*, we went for a walk.',   // "_" is a subscript mark in captions
    text: { lead: 'Which word fills the gap?', aside: 'Take a guess.' },
    free: false,
    choices: [
      { id: 'however', label: 'However' },
      { id: 'therefore', label: 'Therefore' },
      { id: 'example', label: 'For example' },
      { id: 'unsure', label: 'Not sure' },
    ],
    after: "Hold on to that. Let's find out.",
    afterUnsure: "Fair. Let's find out.",
    empty: 'Any guess will do.',
    boardLine: 'You: {guess}',
    boardUnsure: 'You: not sure yet',
    callbackAt: 's2',
    callback: {
      however: 'You picked However. It turns, like this.',
      therefore: "You picked Therefore. Rain doesn't make you walk: it turns.",
      example: "You picked For example. A walk isn't rain: it turns.",
      unsure: "Here's how to tell.",
      own: '',
    },
  },

  order: ['guess', 's1', 's2', 'c1', 's3', 'c2', 's4', 'c3', 's5', 'c4', 's6', 'c5', 'wrap'],

  beats: {
    s1: { n: 1, art: 'tr_same', note: '*Same way*: moreover, additionally.',
      says: { lead: 'The same way: one more point.', body: '“Bees pollinate crops. Moreover, they make honey.”' } },
    s2: { n: 2, art: 'tr_turn', note: 'A *turn*: however, instead.', ring: true,
      says: { lead: 'A turn: the second goes against the first.' } },
    s3: { n: 3, art: 'tr_result', note: '*Result*: therefore, thus.',
      says: { lead: 'A result: the first causes the second.', body: '“The bridge was cracked. Therefore, the city closed it.”' } },
    s4: { n: 4, art: 'tr_zoom', note: '*Zoom in*: for example, for instance.',
      says: { lead: 'Zoom in: one case of the big idea.', body: '“Some animals use tools. For example, sea otters do.”' } },
    s5: { n: 5, art: 'tr_trap', note: 'Two pluses: *same way*.', ring: true,
      says: { lead: "A new fact isn't a turn.", body: 'Cheaper, and a better camera: two pluses, the same way.' } },
    s6: { n: 6, art: 'tr_method', note: 'Name the *arrow*, then the word.',
      says: { lead: 'Name the arrow before you read the choices.', body: 'Same way, turn, result, or zoom in? Then pick.' } },
    wrap: { n: 7, art: null, note: '*Arrow* first, *word* second.',
      says: { lead: 'Every transition is an arrow.', body: 'Same way, turn, result, zoom in.' } },
  },

  questions: C,

  teach: {
    intro: "Your turn. I'll get some of it wrong. Put me right.",
    why: 'Explaining something to someone else is one of the best ways to make it stick.',
    items: [
      { id: 't1', at: 's2', claim: "However just means 'and also'. Right?",
        fix: { id: 'fix', label: 'No. However turns against the first', match: ['no', 'turn', 'against'] },
        agree: { id: 'agree', label: 'Yes', match: ['yes'] },
        thanks: 'A turn, not an also. Got it.',
        oops: "Hm, no: however turns. 'Also' carries on." },
      { id: 't2', at: 's3', claim: 'Therefore fits any two sentences in a row.',
        fix: { id: 'fix', label: 'No. Only when the first causes the second', match: ['no', 'cause'] },
        agree: { id: 'agree', label: 'Yes', match: ['yes'] },
        thanks: 'Cause first, then result. Noted.',
        oops: "Wait: therefore needs a cause. Otherwise it's just another point." },
      { id: 't3', at: 's6', claim: 'So I just pick the word that sounds the most formal.',
        fix: { id: 'fix', label: 'No. Name the arrow first, then pick', match: ['no', 'arrow'] },
        agree: { id: 'agree', label: 'Yes', match: ['yes'] },
        thanks: 'Arrow first, word second. Right.',
        oops: 'Hm, no: formal words can be wrong too. Arrow first.' },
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
      seconds: 360,
      blurb: '{n} questions, the way the real SAT asks them.',
      questions: T,
    },
  },

  notes: [
    { at: 's1', title: 'Same way.', line: 'Moreover, also, in addition, additionally, similarly, likewise: one more point the same way.' },
    { at: 's2', title: 'Turn.', line: 'However, but, instead, nevertheless: the second goes against the first.' },
    { at: 's3', title: 'Result.', line: 'Therefore, as a result, thus: the first causes the second.' },
    { at: 's4', title: 'Zoom in.', line: 'For example, for instance: one case of the big idea.' },
    { at: 's5', title: "A new fact isn't a turn.", line: 'Two pluses (or two minuses) go the same way.' },
    { at: 's6', title: 'Arrow first.', line: 'Cover the blank, name the arrow, then pick the word.' },
  ],

  topicWords: ['transition', 'transitions', 'however', 'therefore', 'moreover', 'for example', 'nevertheless', 'connecting words'],
};
