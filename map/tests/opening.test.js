import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Opening, spokenAt } from '../src/fx/opening.js';

const words = JSON.parse(fs.readFileSync(new URL('../public/sounds/opening.json', import.meta.url)));

test('the announcement says what was asked for, one caption at a time', () => {
  assert.equal(words.lines.map(([, text]) => text).join(' '), 'Do not kneel to the Forsaken. Solve the puzzles, and save Newent from eternal darkness. Seek the Beast. He can help.');
  assert.equal(spokenAt(words, null), ''); assert.equal(spokenAt(words, 0), ''); for (const [from, text] of words.lines) assert.equal(spokenAt(words, from + 0.1), text);
  assert.equal(spokenAt(words, words.end), ''); assert.ok(words.end < 14 && words.data.length > 50000);
});

/** A stand-in for Sound that keeps its own time. */
function stage() {
  const seen = { captions: [], ducks: [], t: null }, sound = { ctx: {}, saying: null, music: { duck: (on) => seen.ducks.push(on) }, record: async () => words, say: async () => { sound.saying = {}; seen.t = 0; }, said: () => seen.t, hush: () => { sound.saying = null; } };
  return { seen, sound, opening: new Opening(sound, 'x', (t) => seen.captions.push(t)) };
}

test('the music sinks under it and comes back once, after the last word', async () => {
  const { seen, opening } = stage(); await opening.begin(); for (seen.t = 0; seen.t < 16; seen.t += 0.1) opening.update();
  assert.deepEqual(seen.ducks, [true, false]); assert.equal(seen.captions.at(-1), ''); assert.equal(new Set(seen.captions).size, 5);
});

test('the menu ends it, and the Beast keeps the music down when he takes over', async () => {
  const a = stage(); await a.opening.begin(); a.opening.stop(); assert.deepEqual(a.seen.ducks, [true, false]); assert.equal(a.sound.saying, null);
  const b = stage(); await b.opening.begin(); b.sound.saying = {}; b.opening.update(); b.opening.stop(); assert.deepEqual(b.seen.ducks, [true]); assert.ok(b.sound.saying);
  const c = stage(), begun = c.opening.begin(); c.opening.stop(); await begun; assert.equal(c.sound.saying, null, 'stopped while the recording was still on its way');
});
