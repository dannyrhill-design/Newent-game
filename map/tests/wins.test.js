// Which of the endings is open, and that a game only ever has one of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDINGS, READY, winning } from '../src/world/wins.js';
import { EVERY } from '../src/collection.js';
import { FINDS } from '../src/world/lakeside.js';
import { Quest } from '../src/quest.js';

const all = { lake: true, fair: true, full: true, birds: true }, memory = (o) => ({ read: () => o, write: (v) => { o = JSON.parse(JSON.stringify(v)); } });

test('the puzzles open the lake, five finds open the fair, and all puzzles with ten finds open the third in place of either, and ten finds alone the birds', () => {
  for (const [puzzles, finds, ending] of [[false, 0, ''], [false, 4, ''], [false, 5, 'fair'], [false, 9, 'fair'], [false, 10, 'birds'], [false, 11, 'birds'], [true, 0, 'lake'], [true, 5, 'lake'], [true, 9, 'lake'], [true, 10, 'full'], [true, 11, 'full']]) assert.equal(winning({ puzzles, finds }, all), ending, `${puzzles} ${finds}`);
});

test('with the red token and every find the train is the ending, whatever the puzzles; without either it is not', () => {
  const ready = { ...all, journey: true }; for (const puzzles of [true, false]) { assert.equal(winning({ puzzles, finds: EVERY, reds: 1 }, ready), 'journey'); assert.equal(winning({ puzzles, finds: EVERY, reds: 0 }, ready), puzzles ? 'full' : 'birds'); assert.equal(winning({ puzzles, finds: EVERY - 1, reds: 3 }, ready), puzzles ? 'full' : 'birds'); assert.equal(winning({ puzzles, finds: EVERY, reds: 1, ended: true }, ready), ''); }
  assert.equal(EVERY, FINDS.length);
});

test('once a game has had its ending, no other opens', () => { for (const puzzles of [true, false]) for (const finds of [0, 5, 10]) assert.equal(winning({ puzzles, finds, ended: true }, all), ''); });

test('an ending that has not been built leaves the best that has, never none', () => {
  assert.equal(winning({ puzzles: true, finds: 10 }, { lake: true, fair: true, full: false }), 'lake'); assert.equal(winning({ puzzles: true, finds: 10 }, { lake: false, fair: true }), 'fair'); assert.equal(winning({ puzzles: false, finds: 10 }, { lake: true }), '');
  assert.equal(winning({ puzzles: false, finds: 10 }, { lake: true, fair: true, full: true, birds: false }), 'fair');
  assert.deepEqual(Object.keys(READY), ENDINGS); assert.ok(READY.lake);
});

test('which ending it was is kept, and forgotten by starting over; an older saved game had the lake', () => {
  const store = memory(null), q = new Quest(['a'], store); assert.equal(q.ended, ''); q.save('fair'); q.save('full'); assert.equal(new Quest(['a'], store).ended, 'fair'); q.forget(); assert.equal(new Quest(['a'], store).ended, '');
  assert.equal(new Quest(['a'], memory({ saved: true })).ended, 'lake'); assert.equal(new Quest(['a'], memory({ saved: true, ended: 'x' })).ended, 'lake');
});
