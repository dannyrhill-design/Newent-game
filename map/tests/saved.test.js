// The town once Newent has been saved: how it is remembered, asked for and cleared, and what goes quiet in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { asked, shown, carry, isSaved, NAME, SAVED, worn, either } from '../src/world/saved.js';
import { Quest } from '../src/quest.js';
import { sunny, MOOD_NAMES } from '../src/world/moods.js';
import { Weather } from '../src/fx/weather.js';
import { rng } from '../src/world/rng.js';

const memory = (o) => ({ o, read() { return this.o; }, write(v) { this.o = JSON.parse(JSON.stringify(v)); } });

test('the built game takes no notice of an address that asks for the ending or the saved town', () => {
  for (const a of [undefined, {}, { search: '?q=high' }, { search: '?saved' }, { search: '?ending' }, { search: '?ending=1&q=low' }, { hash: '#saved' }, { hash: '#ending' }]) assert.equal(asked(a), '');
  assert.equal(asked({ search: '?saved' }, true), 'saved'); assert.equal(asked({ search: '?q=low&ending' }, true), 'ending'); assert.equal(asked({ search: '?q=low' }, true), '', 'only when a developer asks');
});

test('the town is saved only once the last scene has been seen', () => {
  assert.equal(isSaved('', null), false); assert.equal(isSaved('', { solved: ['a'] }), false); assert.equal(isSaved('', { saved: 'yes' }), false); assert.equal(isSaved('', { saved: true }), true);
  assert.equal(isSaved('', null, NAME), true, 'where the browser keeps nothing, the window remembers'); assert.equal(isSaved('', null, 'other'), false);
  assert.equal(isSaved('saved', null), true); assert.equal(isSaved('ending', { saved: true }, NAME), false, 'trying the ending starts in the dark town');
  assert.equal(SAVED, false); assert.equal(either('ruined', 'clean'), 'ruined');
  const a = rng(3), b = rng(3); for (let i = 0; i < 50; i++) assert.equal(worn(a, 0.4), b.chance(0.4));
});

test('the window remembers the last scene until the game is started over, and keeps a name that is not ours', () => {
  globalThis.window = { name: '' }; carry(true); assert.equal(window.name, NAME); carry(false); assert.equal(window.name, ''); window.name = 'theirs'; carry(false); assert.equal(window.name, 'theirs'); delete globalThis.window;
});

test('being saved is kept between visits, and starting over brings the dark town back', () => {
  const store = memory({ open: true, solved: ['a', 'b'], risen: true }), q = new Quest(['a', 'b'], store); assert.equal(q.saved, false);
  q.save(); assert.deepEqual(store.o, { open: true, solved: ['a', 'b'], risen: true, saved: true, ended: 'lake', past: [] }); assert.equal(new Quest(['a', 'b'], store).saved, true); assert.equal(isSaved('', store.o), true);
  q.forget(); assert.equal(q.saved, false); assert.equal(isSaved('', store.o), false);
});

test('the bright mood takes the place of the lonely outdoor ones, and nothing is lost on the way', () => {
  const even = Object.fromEntries(MOOD_NAMES.map((n) => [n, 1 / MOOD_NAMES.length])), out = sunny(even), sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum(out) - sum(even)) < 1e-9); for (const n of ['square', 'homes', 'fields', 'fayre', 'birds', 'scarecrows', 'railway']) assert.equal(out[n], 0);
  assert.equal(out.lake, even.lake); assert.ok(out.day > 0.4); assert.equal(even.day, 1 / MOOD_NAMES.length, 'the shares passed in are left alone');
});

test('a fine day stays fine', () => {
  const w = new Weather(rng(5), true); for (let i = 0; i < 4000; i++) { w.update(0.5); assert.ok(w.snow === 0 && w.lie === 0 && w.wet === 0, `snow after ${i / 2} s`); }
});

test('endings.html can show each scene by itself anywhere, and nothing else can be asked for', async () => {
  const { ENDINGS } = await import('../src/world/wins.js'), { readFileSync } = await import('node:fs'), page = readFileSync(new URL('../public/endings.html', import.meta.url), 'utf8');
  for (const how of [...ENDINGS, 'saved']) { assert.equal(shown({ search: `?q=low&show=${how}` }), how); assert.equal(asked({ search: `?show=${how}` }), how === 'lake' ? 'ending' : how); assert.ok(page.includes(`./?show=${how}"`), how); }
  for (const search of ['', '?show', '?show=toString', '?show=ending', '?lake']) assert.equal(shown({ search }), ''); assert.equal(isSaved('ending', { saved: true }), false);
  for (const how of ['triumph', 'failure']) assert.ok(page.includes(`./catacombs.html?show=${how}"`)); assert.match(page, /noindex/);
});
