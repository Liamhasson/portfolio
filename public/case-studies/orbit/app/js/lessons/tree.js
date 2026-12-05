// The class "How does a tree grow?" as data (SPEC-CLASS §4). No logic here: js/klass.js walks it.
// Orbit's struggle lines are his round-1 mood lines, taken from orbit.js so they can't drift.
// In a handwritten note, *word* marks the one bolder key word.
import { LINES } from '../orbit.js';

export const TREE = {
  id: 'tree',
  title: 'How does a tree grow?',

  // The board opens (SPEC-CLASS §3.2)
  ask: 'What do you want to learn?',
  placeholder: 'e.g. how a tree grows',
  suggestion: 'How does a tree grow?',
  onlyThis: "I've only got one class ready in this prototype: how a tree grows. Let's do that one.",
  topicWords: ['tree', 'trees', 'plant', 'plants', 'photosynthesis', 'leaf', 'leaves', 'wood', 'forest', 'seed', 'seeds', 'root', 'roots', 'willow'],

  // The class runs in this order. b = a beat (one sketch + one handwritten line), q = a question.
  order: ['b0', 'b1', 'b2', 'guess', 'b3', 'b4', 'b5', 'q1', 'b6', 'q2', 'b7'],

  beats: {
    b0: { n: 0, art: null, note: 'How does a tree *grow*?', ring: true, says: LINES.explain },
    // Captions stay short: a few words, one line on a phone (SPEC-CLASS §11: words next to a moving
    // picture work best when brief). Whatever doesn't fit moves into what Orbit says.
    b1: { n: 1, art: 'seed', note: 'A *seed*. Lighter than a paperclip.' },
    b2: { n: 2, art: 'tree', note: 'Years later: *tonnes* of wood.' },
    b3: { n: 3, art: 'leaf_sun', note: 'Leaves catch *light*: the energy.' },
    b4: { n: 4, art: 'roots_water', note: 'Roots pull up *water*.' },
    b5: { n: 5, art: 'leaf_air', note: 'Pores let in *air*: carbon dioxide.' },
    b6: { n: 6, art: 'sugar', note: 'Light turns water and air into *sugar*.', says: 'Oxygen is the leftover. The tree builds itself out of that sugar.' },
    b7: { n: 7, art: 'tree_air', note: 'A tree is built mostly out of *air*.', ring: true },
    // the three struggle sketches (SPEC-CLASS §4.1). `after`: what he says when he asks again.
    // After the willow he names the belief and refutes it, without giving the answer away (§11).
    m1: { n: 6, art: 'pot_scale', note: 'In 5 years: tree +*74 kg*, soil −57 g.', after: "Most people say soil. It can't be: the soil lost only 57 g." },
    m2: { n: 6, art: 'weigh_three', note: "You can't weigh *light*.", pace: 'slow' },
    m3: { n: 6, art: 'log_fire', note: 'A burnt log goes mostly *into the air*.' },
  },

  // She commits to a guess before anything is explained (a guess triples what asking first does).
  // Nothing says if it was right: the class finds out, and at beat 7 he calls back to it (q2.callback).
  guess: {
    text: 'Built from what? Take a guess.',
    free: true,
    predict: true,
    choices: [
      { id: 'soil', label: 'The soil', right: true, match: ['soil', 'ground', 'earth', 'dirt'] },
      { id: 'water', label: 'Water', right: true, match: ['water', 'rain'] },
      { id: 'sun', label: 'Sunlight', right: true, match: ['sunlight', 'sun', 'light'] },
      { id: 'air', label: 'The air', right: true, match: ['air', 'co2', 'carbon dioxide'] },
    ],
    after: "Hold on to that. Let's find out.",
  },

  // The easy one, so she has a right answer before the hard one.
  q1: {
    text: 'Quick one. What does the leaf use light for?',
    choices: [
      { id: 'energy', label: 'Energy', right: true, match: ['energy', 'power'] },
      { id: 'food', label: 'Food from the soil', match: ['food', 'soil'], no: 'Not food from the soil.' },
      { id: 'warm', label: 'Staying warm', match: ['warm', 'warmth', 'heat'], no: 'Not for staying warm.' },
    ],
    right: 'Yep.',
    // every wrong answer is told it's wrong, in words, first (the choice's `no`); then the help
    wrong: 'Light is the energy. Look.',
    lookBack: 'b3',
  },

  // The trap. Most people say soil.
  q2: {
    text: 'So. The solid stuff in all that wood: where does most of it come from?',
    choices: [
      { id: 'soil', label: 'The soil', match: ['soil', 'ground', 'earth', 'dirt'], no: 'Not the soil.' },
      { id: 'water', label: 'Water', match: ['water', 'rain'], no: 'Not water.' },
      { id: 'sun', label: 'Sunlight', match: ['sunlight', 'sun', 'light'], no: 'Not sunlight.' },
      { id: 'air', label: 'The air', right: true, match: ['air', 'co2', 'carbon dioxide'] },
    ],
    // asked again after a struggle sketch (shorter: she has just read the question)
    again: 'So where does the wood come from?',
    firstTry: "Most people say soil. You didn't.",
    // at beat 7, back to her guess at the start (not on the last resort: she's struggling)
    callback: {
      air: 'Your first guess was right.',
      soil: "You guessed soil at the start. Now you know why it isn't.",
      water: 'You guessed water at the start. Water helps, but most of the wood is air.',
      sun: 'You guessed sunlight at the start. Light is the energy, not the stuff.',
    },
    // what he adds about each wrong pick, after the mood line (soil: nothing, the willow answers it)
    extra: {
      water: 'Half right: a living tree is about half water. But the solid stuff is something else.',
      sun: 'Light is the energy, not the material.',
    },
    // mistake 1, 2, 3 in a row: his mood (its own line) and what he draws
    mistakes: [
      { mood: 'wrong', beat: 'm1' },
      { mood: 'focus', beat: 'm2' },
      { mood: 'stuck', beat: 'm3' },
    ],
    // still stuck, right after mistake 3: an easy question about the example
    quick: {
      mood: 'shelter',
      text: 'When the log burns, where does most of it go?',
      choices: [
        { id: 'up', label: 'Into the air', right: true, match: ['air', 'up', 'smoke', 'sky'] },
        { id: 'down', label: 'Into the ground', match: ['ground', 'soil', 'down', 'earth'], no: 'Not into the ground.' },
      ],
      wrong: 'Up. Watch the smoke.',
      emphasis: 'smoke',
    },
    // back to the real question, two bubbles only
    back: {
      mood: 'think',
      // she compares the two cases herself: the log's mass goes into the air, so where did the willow's come from?
      text: "The log goes back into the air. So the willow's 74 kg came from…",
      choices: [
        { id: 'air', label: 'The air', right: true, match: ['air', 'co2', 'carbon dioxide'] },
        { id: 'soil', label: 'The soil', match: ['soil', 'ground', 'earth', 'dirt'], no: 'Not the soil.' },
      ],
      wrong: "It's the air. I'll show you.",
    },
    // after she gets it: one short explain-back, in her own words or with a tap (§11)
    explain: {
      text: 'Last thing. In your own words: what is the wood mostly made of?',
      choices: [
        { id: 'air', label: 'Air the leaves took in', right: true, match: ['air', 'co2', 'carbon dioxide', 'carbon', 'gas'] },
        { id: 'soil', label: 'Minerals from the soil', match: ['soil', 'ground', 'earth', 'dirt', 'minerals'], no: 'Not the soil.' },
      ],
      right: 'Exactly.',
      wrong: 'The soil gives only a tiny share: the ash.',
    },
    // the last resort: he shows it, then she says it
    sayBack: {
      text: 'Say it back to me.',
      choices: [{ id: 'air', label: 'The air', right: true, match: ['air', 'co2', 'carbon dioxide'] }],
    },
  },

  // Steps for the lab's "jump to" (SPEC-CLASS §6.4): [step id, label]
  jumps: [
    ['b0', 'Beat 0'], ['b1', 'Beat 1'], ['b2', 'Beat 2'], ['guess', 'Guess'], ['b3', 'Beat 3'], ['b4', 'Beat 4'], ['b5', 'Beat 5'],
    ['q1', 'Q1'], ['b6', 'Beat 6'], ['q2', 'Q2'],
    ['m1', 'Mistake 1'], ['m2', 'Mistake 2'], ['m3', 'Mistake 3'],
    ['quick', 'Quick win'], ['back', 'Back to Q2'], ['sayback', 'Say it back'],
    ['b7', 'Beat 7'], ['explain', 'Explain back'],
    ['offer', 'Go deeper?'], ['d1', 'D1'], ['d2', 'D2'], ['qd1', 'Qd1'], ['d3', 'D3'], ['qd2', 'Qd2'], ['mh', 'Qd2 wrong'], ['count', 'Oxygen count'], ['pd4', 'Puzzle'], ['d4', 'D4'], ['qd3', 'Qd3'],
    ['end', 'Again?'],
  ],

  // ---------- Go deeper: the test version (docs/superpowers/specs/2026-11-14-go-deeper-design.md) ----------
  // Offered only once she has understood the core idea. Same story, real names: every new term is
  // pinned to something she has already seen, and no more than two beats come without a question.
  // In a handwritten note, _12 writes 12 as a subscript and →{light} is an arrow drawn by the pencil,
  // with "light" small above it. The equation is the one handwritten line with numbers and an arrow.
  deeper: {
    offer: {
      text: 'Want the version for your biology test?',
      free: true,                                     // a choice, not a question: neither answer is wrong
      choices: [
        { id: 'deeper', label: 'Go deeper', right: true, match: ['deeper', 'go deeper', 'yes', 'yeah', 'yep', 'sure'] },
        { id: 'enough', label: "That's enough", right: true, match: ['enough', 'no', 'nope', 'done', 'stop', 'later'] },
      ],
    },
    // count: the short equation's oxygen doesn't add up, and he says so. pd4: a guess that gives cellulose
    // a reason to exist before it is named (every new idea comes after a reason to need it).
    order: ['d1', 'd2', 'qd1', 'd3', 'qd2', 'count', 'pd4', 'd4', 'qd3'],
    beats: {
      d1: { n: 8, art: 'glucose', note: 'The sugar is called *glucose*.', says: "That's the name your teacher wants." },
      d2: { n: 9, art: 'chloroplast', note: "It's made in *chloroplasts*.", says: 'Tiny green parts inside leaf cells. They make leaves green.' },
      d3: { n: 10, art: null, note: '6CO_2 + 6H_2O →{light} C_6H_12O_6 + 6O_2', says: 'The same sugar sketch, in symbols. Carbon dioxide and water in, glucose and oxygen out. Light powers the arrow.' },
      d4: { n: 11, art: 'cellulose', note: 'Glucose rings link into *cellulose*.', says: "Thousands of them locked in a chain. That doesn't dissolve. It's the main part of wood." },
      // the trap's one struggle sketch (Ruben, Randall, Kamen & Hyde 1941, with green algae)
      mh: { n: 10, art: 'heavy_water', note: 'Marked water, marked *oxygen*.', after: 'So the oxygen you breathe was water first.' },
    },
    // said lines, no drawing: he looks back at `view` while he says them
    says: {
      // 6CO₂ + 12H₂O → C₆H₁₂O₆ + 6O₂ + 6H₂O is the full version; schools teach the short one
      count: { text: "Count the oxygen: it won't add up. Really 12 water go in, 6 come out. Tests use the short version.", view: 'd3' },
    },
    questions: {
      qd1: {
        text: 'Quick one. Where is the sugar made?',
        choices: [
          { id: 'chloroplasts', label: 'In the chloroplasts', right: true, match: ['chloroplast', 'chloroplasts', 'green parts', 'cells'] },
          { id: 'roots', label: 'In the roots', match: ['roots', 'root'], no: 'Not in the roots.' },
          { id: 'pores', label: 'In the pores', match: ['pores', 'pore', 'holes'], no: 'Not in the pores.' },
        ],
        right: 'Yep.',
        wrong: 'In the chloroplasts. Look.',
        lookBack: 'd2',
      },
      // the trap: "O₂" is in carbon dioxide's name, so most people pick it
      qd2: {
        text: 'The oxygen the leaf gives off: which one does it come from?',
        again: 'So where does the oxygen come from?',
        choices: [
          { id: 'co2', label: 'Carbon dioxide', match: ['co2', 'carbon dioxide', 'carbon'], no: 'Not the carbon dioxide.' },
          { id: 'water', label: 'Water', right: true, match: ['water', 'h2o'] },
        ],
        firstTry: "Most people say carbon dioxide. You didn't.",
        recovered: 'There it is.',
        mistake: { mood: 'wrong', beat: 'mh', says: 'In 1941 scientists gave green algae water with marked oxygen. The oxygen they gave off carried the mark.' },
      },
      // a guess before the answer, not a test: either pick goes on to cellulose
      pd4: {
        text: "Sugar dissolves in rain. Wood doesn't. So how does sugar become wood?",
        guess: true,
        choices: [
          { id: 'chains', label: 'It joins into long chains', right: true, match: ['chain', 'chains', 'joins', 'link', 'links', 'linked'] },
          { id: 'dries', label: 'It dries hard, like candy', match: ['dries', 'dry', 'drying', 'candy', 'hard'], no: 'Not drying.' },
        ],
        right: 'Yes.',
        wrong: 'Candy melts in rain too. Watch.',
      },
      qd3: {
        text: 'Put it together. How does air become wood?',
        choices: [
          { id: 'chain', label: 'CO₂ → glucose → cellulose', right: true, match: ['co2', 'carbon dioxide', 'air'] },
          { id: 'soil', label: 'Soil → glucose → wood', match: ['soil', 'ground', 'earth'], no: 'Not from the soil.' },
          { id: 'water', label: 'Water → cellulose → glucose', match: ['water'], no: 'Not that way round.' },
        ],
        right: 'Exactly.',
        wrong: 'Carbon dioxide becomes glucose, and glucose becomes cellulose. Look.',
        lookBack: 'd4',
      },
    },
    end: "That's the test version. Same story, real names.",
    // added to the mock test, only if she went deeper. The trap comes back: a corrected mistake sticks
    // best when it is checked again later.
    tests: [
      {
        text: 'What is the sugar the leaf makes called?',
        lookAgain: 'Go deeper: the sugar is called glucose.',
        choices: [
          { id: 'a', label: 'Glucose', right: true },
          { id: 'b', label: 'Cellulose' },
          { id: 'c', label: 'Chlorophyll' },
        ],
      },
      {
        text: 'The oxygen a plant gives off comes from…',
        lookAgain: 'Go deeper: marked water, marked oxygen.',
        choices: [
          { id: 'a', label: 'Carbon dioxide' },
          { id: 'b', label: 'Water', right: true },
          { id: 'c', label: 'The soil' },
        ],
      },
    ],
  },

  // ---------- after the class (SPEC-CLASS §3.4). Placeholders written for the prototype. ----------
  after: {
    notBuilt: "The second way isn't built in this prototype yet.",
    newWay: 'Learning the same thing a second way makes it stick better.',
    topics: ['Why leaves are green', 'The carbon cycle', 'How plants breathe at night'],
    docs: [
      {
        id: 'bio',
        title: 'Biology notes: photosynthesis',
        meta: 'Your notes · placeholder',
        before: [
          'Plants make their own food. They do it in their leaves, in daylight, and the process is called photosynthesis.',
          'A leaf needs three things. Light, which it catches with its surface. Water, which the roots pull up from the ground and send up the trunk. And carbon dioxide, a gas in the air, which drifts in through tiny pores on the underside of the leaf.',
        ],
        mark: 'Light energy + water + carbon dioxide → sugar + oxygen. The light is only the energy. The sugar is built from the water and the carbon dioxide, and the oxygen is the leftover.',
        // a check that needs a step past the highlight, so it isn't just rereading (§11)
        check: { q: "So where does a tree's wood mostly come from?", a: 'The air. Carbon dioxide, built into sugar with water. Light only powers it.' },
        after: [
          'In symbols: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂. The sugar is glucose, and it is made in chloroplasts, small green parts inside the leaf cells.',
          'The tree builds itself out of that sugar. So the solid part of wood is built mostly from carbon dioxide taken from the air. Water supplies the rest, the hydrogen.',
          'About half the weight of a living tree is water. Minerals from the soil are a tiny share of it: they are what is left as ash when wood burns.',
          'Burning wood is roughly photosynthesis backwards: wood + oxygen → carbon dioxide + water vapour, plus a little ash.',
        ],
      },
      {
        id: 'willow',
        title: "History of science: Van Helmont's willow",
        meta: 'Your notes · placeholder',
        before: [
          'In the 1640s Jan Baptist van Helmont wanted to know what a tree is made of. Most people then would have said: the soil it grows in.',
          'He weighed a pot of dry soil, planted a small willow in it, and for five years gave it nothing but water. Then he weighed the tree and the soil again.',
        ],
        mark: 'Over 5 years the tree gained about 74 kg. The soil lost about 57 g.',
        check: { q: 'If the soil lost only 57 g, where did the other 74 kg come from?', a: 'Mostly from the air (carbon dioxide), with the water he gave it supplying the rest.' },
        after: [
          'So the wood could not have come from the soil. Van Helmont decided it must have come from the water he had added. That was only part of the answer.',
          'What he could not see was the air. The solid part of wood is built mostly from carbon dioxide taken from the air, with water supplying the rest.',
          'The 57 g that did go missing fits too: minerals from the soil are a tiny share of a tree.',
        ],
      },
    ],
    test: {
      seconds: 80,                                   // only if she turns "Time it" on (§11: untimed by default)
      blurb: '{n} questions. No clock unless you want one.',   // {n}: how many (js/klass.js mockTest)
      questions: [
        {
          text: 'What does photosynthesis make?',
          lookAgain: 'The sugar sketch: light turns water and air into sugar, and oxygen is the leftover.',
          choices: [
            { id: 'a', label: 'Sugar and oxygen', right: true },
            { id: 'b', label: 'Carbon dioxide and water' },
            { id: 'c', label: 'Minerals and ash' },
          ],
        },
        {
          text: 'Where does most of the solid part of wood come from?',
          lookAgain: 'The last sketch: a tree is built mostly out of air.',
          choices: [
            { id: 'a', label: 'Minerals from the soil' },
            { id: 'b', label: 'Carbon dioxide from the air', right: true },
            { id: 'c', label: 'Water from the roots' },
            { id: 'd', label: 'Sunlight' },
          ],
        },
        {
          text: "Van Helmont's willow gained about 74 kg in 5 years. About how much did the soil lose?",
          lookAgain: "Your notes: Van Helmont's willow.",
          choices: [
            { id: 'a', label: '74 kg' },
            { id: 'b', label: '5 kg' },
            { id: 'c', label: '57 g', right: true },
          ],
        },
        // transfer: the same idea in a case the class never showed. "Solid part": a potato is mostly water by weight.
        {
          text: 'A potato grows underground, in the dark. Where does most of its solid part come from?',
          lookAgain: 'The last sketch: the leaves take in air, and the plant builds itself out of it, even the parts underground.',
          choices: [
            { id: 'a', label: 'Minerals from the soil' },
            { id: 'b', label: 'Air the leaves took in', right: true },
            { id: 'c', label: 'Water from the roots' },
          ],
        },
      ],
    },
  },
};
