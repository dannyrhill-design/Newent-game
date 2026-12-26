// Which of the three endings is open, and that a game only ever has one of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDINGS, READY, winning } from '../src/world/wins.js';
import { Quest } from '../src/quest.js';

const all = { lake: true, fair: true, full: true }, memory = (o) => ({ read: () => o, write: (v) => { o = JSON.parse(JSON.stringify(v)); } });

test('the puzzles open the lake, the finds open the fair, and both together open the third in place of either', () => {
  assert.equal(winning({ puzzles: false, finds: false }, all), ''); assert.equal(winning({ puzzles: true, finds: false }, all), 'lake');
  assert.equal(winning({ puzzles: false, finds: true }, all), 'fair'); assert.equal(winning({ puzzles: true, finds: true }, all), 'full');
});

test('once a game has had its ending, no other opens', () => { for (const puzzles of [true, false]) for (const finds of [true, false]) assert.equal(winning({ puzzles, finds, ended: true }, all), ''); });

test('an ending that has not been built leaves the best that has, never none', () => {
  assert.equal(winning({ puzzles: true, finds: true }, { lake: true, fair: true, full: false }), 'lake'); assert.equal(winning({ puzzles: true, finds: true }, { lake: false, fair: true }), 'fair'); assert.equal(winning({ puzzles: false, finds: true }, { lake: true }), '');
  assert.deepEqual(Object.keys(READY), ENDINGS); assert.ok(READY.lake);
});

test('which ending it was is kept, and forgotten by starting over; an older saved game had the lake', () => {
  const store = memory(null), q = new Quest(['a'], store); assert.equal(q.ended, ''); q.save('fair'); q.save('full'); assert.equal(new Quest(['a'], store).ended, 'fair'); q.forget(); assert.equal(new Quest(['a'], store).ended, '');
  assert.equal(new Quest(['a'], memory({ saved: true })).ended, 'lake'); assert.equal(new Quest(['a'], memory({ saved: true, ended: 'x' })).ended, 'lake');
});

test('ten finds are ready for an ending of their own, and until it is built nothing is lost by finding them', () => {
  for (const puzzles of [true, false]) { assert.equal(winning({ puzzles, finds: true, hoard: true }, { ...READY, hoard: true }), 'hoard'); assert.equal(winning({ puzzles, finds: true, hoard: true }, { ...READY, hoard: false }), puzzles ? 'full' : 'fair'); }
});
