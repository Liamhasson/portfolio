// LAB (Liam, 22 Nov 2026: "test C in the lab"): the government class, asked first. Each moment opens as
// a question; any pick reveals the drawing, with the answer as its caption. Teaching and checking become
// one moment, so the class is about 40% shorter. What it gives up: "asked one moment later" (recall,
// not reading off the board); Practice for you and the mock test still ask for recall afterwards.
//
// Open it with ?class=government-ask. It never touches her progress: the questions are predictions
// (warmup: never saved as a mistake or a skill) and the class is never marked started or done (lab).
// Same facts, drawings, mock test and notes as the real class (lessons/uk-government.js).
import { UK_GOVERNMENT as G } from './uk-government.js';

// a prediction: three picks, any one reveals the moment. right: his yes. answer: said after a wrong pick,
// with the pick's own "no" ("Not every year. At least every five years.").
const ask = (id, fact, text, choices, right, answer) => ({ id, fact, text, choices, right, answer, reveal: true, warmup: true });
const A = {
  a1: ask('a1', ['G01'], "Where are the UK's rules for government written?", [
    { id: 'one', label: 'In one founding document', no: 'Not one document.' },
    { id: 'spread', label: 'Across laws, courts and customs', right: true },
    { id: 'speech', label: "In the monarch's speech", no: 'Not the speech.' },
  ], 'Yes. No single rulebook.', "There's no single rulebook."),
  a2: ask('a2', ['G02'], "Who makes the government's decisions?", [
    { id: 'monarch', label: 'The King or Queen', no: 'Not the monarch.' },
    { id: 'pm', label: 'The Prime Minister and cabinet', right: true },
    { id: 'judges', label: 'The judges', no: 'Not the judges.' },
  ], 'Yes. Not the monarch.', 'The Prime Minister and the cabinet.'),
  a3: ask('a3', ['G04'], 'How often must there be a General Election?', [
    { id: 'one', label: 'Every year', no: 'Not every year.' },
    { id: 'five', label: 'At least every 5 years', right: true },
    { id: 'ten', label: 'Every 10 years', no: 'Not ten.' },
  ], 'Yes. Five years at most.', 'At least every five years.'),
  a4: ask('a4', ['G05', 'G03'], 'Who becomes the official opposition?', [
    { id: 'largest', label: 'The largest party not in government', right: true },
    { id: 'fewest', label: 'The party with the fewest seats', no: 'Not the fewest.' },
    { id: 'lords', label: 'The House of Lords', no: 'Not the Lords.' },
  ], 'Yes. The biggest party left out.', 'The largest party not in government.'),
  a5: ask('a5', ['G09'], 'Since 1997, what did Scotland, Wales and Northern Ireland get?', [
    { id: 'powers', label: 'Some powers of their own', right: true },
    { id: 'monarch', label: 'Their own monarch', no: 'Not a monarch.' },
    { id: 'nothing', label: 'Nothing new', no: 'Something did change.' },
  ], "Yes. That's devolution.", 'Some powers of their own: devolution.'),
};

// the reveal: the drawing, its caption (the answer) and one line on what it means, never the fact again
export const UK_GOVERNMENT_ASK = {
  ...G,
  id: 'uk-government-ask',
  title: 'The UK government (ask first)',
  lab: true,
  guess: undefined,
  order: ['a1', 'g1', 'a2', 'g2', 'a3', 'g3', 'a4', 'g4', 'a5', 'g5', 'wrap'],
  beats: {
    g1: { ...G.beats.g1, says: { lead: 'Laws, court decisions and customs, grown over centuries.' } },
    g2: { ...G.beats.g2, says: { lead: 'The monarch appoints the Prime Minister and approves laws.', body: "That's a constitutional monarchy." } },
    g3: { ...G.beats.g3, says: { lead: 'In each constituency, the most votes wins the seat.', body: "That's first past the post." } },
    g4: { ...G.beats.g4, says: { lead: 'Most seats governs. The largest other party challenges it.' } },
    g5: { ...G.beats.g5, says: { lead: "Scotland's Parliament sits in Edinburgh." } },
    wrap: G.beats.wrap,
  },
  questions: A,
  // nothing here is marked, so no "all five, first go"
  end: { ...G.end, allRight: "That's the class, asked first.", line: "That's the class, asked first." },
};
