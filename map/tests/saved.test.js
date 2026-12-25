// The town once Newent has been saved: how it is remembered, asked for and cleared, and what goes quiet in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { asked, isSaved, takeTry, SAVED, worn, either } from '../src/world/saved.js';
import { Quest } from '../src/quest.js';
import { sunny, MOOD_NAMES } from '../src/world/moods.js';
import { Weather } from '../src/fx/weather.js';
import { rng } from '../src/world/rng.js';

const memory = (o) => ({ o, read() { return this.o; }, write(v) { this.o = JSON.parse(JSON.stringify(v)); } });

test('the address can ask for the saved town or the ending, as a setting or after a #', () => {
  assert.equal(asked({ search: '?saved' }), 'saved'); assert.equal(asked({ search: '?q=low&saved' }), 'saved'); assert.equal(asked({ hash: '#saved' }), 'saved'); assert.equal(asked({ hash: '#ending' }), 'ending');
  for (const a of [undefined, {}, { search: '?q=high' }, { hash: '#other' }, { hash: '#savedx' }]) assert.equal(asked(a), '');
});

test('the town is saved only once the last scene has been seen, unless the address says otherwise', () => {
  assert.equal(isSaved({}, null), false); assert.equal(isSaved({}, { solved: ['a'] }), false); assert.equal(isSaved({}, { saved: 'yes' }), false); assert.equal(isSaved({}, { saved: true }), true);
  assert.equal(isSaved({ hash: '#saved' }, null), true); assert.equal(isSaved({ search: '?ending' }, { saved: true }), false, 'trying the ending starts in the dark town');
  assert.equal(SAVED, false); assert.equal(either('ruined', 'clean'), 'ruined');
  const a = rng(3), b = rng(3); for (let i = 0; i < 50; i++) assert.equal(worn(a, 0.4), b.chance(0.4));
});

test('being saved is kept between visits, and starting over brings the dark town back', () => {
  const store = memory({ open: true, solved: ['a', 'b'], risen: true }), q = new Quest(['a', 'b'], store); assert.equal(q.saved, false);
  q.save(); assert.deepEqual(store.o, { open: true, solved: ['a', 'b'], risen: true, saved: true }); assert.equal(new Quest(['a', 'b'], store).saved, true); assert.equal(isSaved({}, store.o), true);
  q.forget(); assert.equal(q.saved, false); assert.equal(isSaved({}, store.o), false);
});

test('the bright mood takes the place of the lonely outdoor ones, and nothing is lost on the way', () => {
  const even = Object.fromEntries(MOOD_NAMES.map((n) => [n, 1 / MOOD_NAMES.length])), out = sunny(even), sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum(out) - sum(even)) < 1e-9); for (const n of ['square', 'homes', 'fields', 'fayre', 'birds', 'scarecrows', 'railway']) assert.equal(out[n], 0);
  assert.equal(out.lake, even.lake); assert.ok(out.day > 0.4); assert.equal(even.day, 1 / MOOD_NAMES.length, 'the shares passed in are left alone');
});

test('a fine day stays fine', () => {
  const w = new Weather(rng(5), true); for (let i = 0; i < 4000; i++) { w.update(0.5); assert.ok(w.snow === 0 && w.lie === 0 && w.wet === 0, `snow after ${i / 2} s`); }
});

test('a look asked for on the front page lasts for one opening of the page', () => {
  const store = (o) => ({ getItem: (k) => o[k] ?? null, removeItem: (k) => { delete o[k]; } }), o = { 'newent-try': 'ending', other: 'x' }; assert.equal(takeTry(store(o)), 'ending'); assert.equal(takeTry(store(o)), ''); assert.deepEqual(o, { other: 'x' });
  assert.equal(takeTry(store({ 'newent-try': 'nonsense' })), ''); assert.equal(takeTry(undefined), '', 'where nothing can be kept');
});
