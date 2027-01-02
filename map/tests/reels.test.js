import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Reels, WORDS, wordsAt } from '../src/reels.js';
import { SPEECHES } from '../src/world/speeches.js';

const film = () => ({ on: {}, readyState: 4, currentTime: 0, paused: true, ended: false, seeking: false, plays: 0, addEventListener(n, f) { this.on[n] = f; }, removeAttribute() { this.src = ''; }, load() {}, remove() { this.gone = true; }, play() { this.paused = false; this.plays++; return Promise.resolve(); }, pause() { this.paused = true; } });
const host = () => ({ style: {}, shown: [], replaceChildren(...c) { this.shown = c; } });
const make = (films = ['rose', 'opening', 'a', 'b', 'c', 'd'], more = {}) => new Reels({ base: './', at: 'https://x.test/play/', host: host(), how: () => ({ quality: 'high', height: 1440 }), get: async () => ({ base: 'https://media.test/films/', sizes: [1440, 1080, 720], films }), make: film, ...more });

test('a film is fetched in the size that suits, muted, from where the list says', async () => {
  const r = make(), v = await r.prepare('rose'); assert.equal(v.src, 'https://media.test/films/rose-1440.mp4'); assert.ok(v.muted); assert.ok(r.ready('rose'));
  const p = make(undefined, { how: () => ({ quality: 'low', height: 3000 }) }); assert.match((await p.prepare('rose')).src, /rose-720\.mp4$/);
});
test('a film may come in sizes of its own, and the dance is on the list', async () => {
  const list = JSON.parse(readFileSync(new URL('../public/films/films.json', import.meta.url), 'utf8')), at = async (name, how) => (await make(undefined, { get: async () => list, how: () => how }).prepare(name)).src; assert.match(await at('beast-jig', { quality: 'high', height: 1440 }), /beast-jig-1080\.mp4$/); assert.match(await at('beast-jig', { quality: 'low', height: 1440 }), /beast-jig-720\.mp4$/); assert.match(await at('opening', { quality: 'high', height: 1440 }), /opening-720\.mp4$/);
});
test('without a film, or without a list, the scene itself is seen', async () => {
  const r = make([]); assert.equal(await r.prepare('rose'), null); assert.equal(r.follow('rose', 1, 1), false); assert.equal(r.host.shown.length, 0);
  const none = make([], { get: async () => { throw new Error('offline'); } }); assert.equal(await none.prepare('rose'), null); assert.equal(await none.wait('rose', 50), false);
});
test('it keeps step with the scene, waits when that waits, and covers it only when wholly there', async () => {
  const r = make(), v = await r.prepare('rose'); assert.equal(r.follow('rose', 0.1, 0.2), false); assert.equal(v.plays, 1); v.currentTime = 1.05; assert.equal(r.follow('rose', 1, 1), true); assert.equal(v.currentTime, 1.05, 'a little off is left alone');
  r.follow('rose', 3, 1); assert.equal(v.currentTime, 3); for (let i = 0; i < 4; i++) r.follow('rose', 3, 1); assert.ok(v.paused); r.follow('rose', 3.02, 1); assert.ok(!v.paused);
  r.clear(); assert.equal(r.host.shown.length, 0); assert.equal(r.now, null); assert.ok(v.paused);
});
test('one that breaks leaves the scene to be seen', async () => {
  const r = make(), v = await r.prepare('rose'); r.follow('rose', 1, 1); v.on.error(); assert.equal(r.now, null); assert.equal(r.host.shown.length, 0); assert.equal(r.follow('rose', 1.1, 1), false);
});
test('only a few are kept', async () => { const r = make(); for (const n of 'abcdefghi') await r.prepare(n); assert.ok(r.made.size <= 6); assert.ok(r.made.has('i')); });
test('the opening ends once, whether whole, skipped or broken', async () => {
  for (const [how, whole] of [[(v) => v.onended(), true], [(v, r) => r.clear(), false], [(v) => v.on.error(), false]]) { const r = make(), v = await r.prepare('opening'), ends = []; r.run('opening', { volume: 0.4 }, (w) => ends.push(w)); assert.equal(v.volume, 0.4); assert.equal(v.muted, false); r.hold(true); assert.ok(v.paused); r.hold(false); assert.ok(!v.paused); how(v, r); r.clear(); assert.deepEqual(ends, [whole]); assert.equal(r.running, false); }
});
test('its words come in order and do not overlap', () => { let last = 0; for (const [a, b, t] of WORDS) { assert.ok(a >= last && b > a && t); last = b; } assert.ok(last <= 60); assert.match(wordsAt(55.6), /Beast/); assert.equal(wordsAt(22), ''); });
test('every line of the Beast has the length its film is made with', () => {
  for (const s of Object.values(SPEECHES).flat()) { const name = s.clip === 'say_open' ? 'puzzles-are-open' : s.sound.replace('.json', ''), made = JSON.parse(readFileSync(new URL(`../../beast/voice/${name}.json`, import.meta.url))).length; assert.ok(Math.abs(made - s.length) < 0.05, name); }
});
