import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Narration, lineAt, script } from '../src/fx/narration.js';
import { FILM } from '../src/world/film.js';
import { TIMES as LAKE } from '../src/world/finale.js';
import { TIMES as FAIR } from '../src/world/fair-finale.js';
import { LOOK, TIMES as BIRDS } from '../src/world/birds.js';
import { TIMES as FULL, shotAt } from '../src/world/revival.js';

const takes = (scene) => JSON.parse(fs.readFileSync(new URL(`../public/sounds/narration-${scene}.json`, import.meta.url))), lines = Object.fromEntries(['film', 'lake', 'fair', 'full', 'birds'].map((s) => [s, script(s, takes(s))]));
const end = (l) => l.at + l.long;

test('every line has been recorded as it is written, and is over before the next begins', () => {
  for (const [scene, all] of Object.entries(lines)) { assert.equal(takes(scene).length, all.length, scene); all.forEach((l, i) => { assert.ok(l.long > 1 && l.data.length > 5000, l.text); if (i) assert.ok(end(all[i - 1]) <= l.at, l.text); }); }
  assert.throws(() => script('film', [{ text: 'Something else' }]), /Not recorded/);
});

test('the story keeps with the pictures', () => {
  assert.ok(end(lines.film.at(-1)) < FILM.menu, 'the film is over before the announcement'); assert.ok(lines.film[0].at < FILM.globe && lines.film.at(-1).at > FILM.decay);
  assert.ok(lines.lake[0].at > LAKE.white && end(lines.lake.at(-1)) < LAKE.dusk); assert.ok(lines.fair[0].at >= FAIR.rise && end(lines.fair.at(-1)) < FAIR.dusk);
  assert.deepEqual(lines.full.slice(0, 6).map((l) => shotAt(l.at).kind), ['flower', 'flower', 'field', 'fair', 'street', 'globe']); for (const l of lines.full.slice(1, 6)) assert.equal(shotAt(l.at).kind, shotAt(end(l)).kind, l.text);
  assert.ok(end(lines.birds[0]) < LOOK - 3 && end(lines.birds[4]) < BIRDS.crash - 8 && lines.birds[5].at > BIRDS.soar && end(lines.birds.at(-1)) < BIRDS.dusk, 'one before the ride, four on the train, three in the air');
  const broken = lines.full[6]; assert.ok(broken.at > FULL.shatter && end(broken) < FULL.words && lines.full[7].at > FULL.press);
});

test('the good side resists: the refrain opens the game and closes the last ending', () => {
  assert.match(JSON.parse(fs.readFileSync(new URL('../public/sounds/opening.json', import.meta.url))).lines[0][1], /^Do not kneel/); assert.match(lines.full.at(-1).text, /do not kneel\.$/);
  for (const all of Object.values(lines)) assert.match(all.map((l) => l.text).join(' '), /Forsaken/);
});

/** A stand-in for Sound that counts what is played. */
function stage(scene) {
  const seen = { captions: [], played: 0, stopped: 0 }, node = () => ({ gain: { value: 1, setTargetAtTime() {} }, connect: (n) => n, disconnect() {}, start: () => { seen.played++; }, stop: () => { seen.stopped++; } });
  const n = new Narration({ ctx: { currentTime: 0, decodeAudioData: async () => ({}), createBufferSource: node, createGain: node }, cabinet: {} }, '', (t) => { if (seen.captions.at(-1) !== t) seen.captions.push(t); }); n.coming.set(scene, Promise.resolve(lines[scene])); return { n, seen };
}
const settle = () => new Promise((r) => setTimeout(r));

test('each line is said once, with its caption, and the music sinks and comes back', async () => {
  const { n, seen } = stage('lake'); await n.begin('lake'); let least = 1; for (let t = 0; t < 34; t += 0.1) { n.update(t, 0.1); least = Math.min(least, n.level); } await settle();
  assert.equal(seen.played, 5); assert.deepEqual(seen.captions.filter(Boolean), lines.lake.map((l) => l.text)); assert.ok(least < 0.5 && n.level > 0.9);
});

test('captions can be left out, late lines are not said, and stopping ends everything', async () => {
  const { n, seen } = stage('film'); await n.begin('film'); n.update(11.5, 0.1, false); await settle(); assert.equal(seen.played, 0, 'the ones before were missed'); n.update(12, 0.1, false); await settle(); assert.equal(seen.played, 1); assert.deepEqual(seen.captions, ['']);
  n.stop(); assert.equal(seen.stopped, 1); assert.equal(n.level, 1); n.update(16.5, 0.1); await settle(); assert.equal(seen.played, 1); assert.equal(lineAt(lines.film, 0), '');
});
