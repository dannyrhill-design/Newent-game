import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SPEECHES, caption } from '../src/world/speeches.js';

const FACE = new URL('../public/models/beast-face/', import.meta.url);

test('the Beast has a line for the first meeting, two hints for each puzzle, and one for the end', () => {
  assert.deepEqual(Object.entries(SPEECHES).map(([k, v]) => [k, v.length]), [['open', 1], ['market', 2], ['library', 2], ['surgery', 2], ['club', 2], ['church', 2], ['done', 1]]);
});

test('every speech has its movement, its voice and captions that keep to its length', () => {
  const { animations, accessors } = JSON.parse(fs.readFileSync(new URL('beast.json', FACE), 'utf8')), clips = new Map(animations.map((a) => [a.name, Math.max(...a.samplers.map((s) => accessors[s.input].max[0]))]));
  for (const s of Object.values(SPEECHES).flat()) {
    assert.ok(Math.abs(clips.get(s.clip) - s.length) < 0.05, `${s.clip}: ${clips.get(s.clip)} against ${s.length}`);
    assert.ok(fs.existsSync(new URL(`voice/${s.sound}`, FACE)), s.sound);
    s.words.forEach(([t], i) => assert.ok(t < s.length && (!i || t > s.words[i - 1][0]), `${s.clip}: caption ${i}`));
    assert.equal(caption(s, 0), ''); assert.equal(caption(s, s.words[0][0] + 0.01), s.words[0][1]); assert.equal(caption(s, s.length), '');
  }
});
