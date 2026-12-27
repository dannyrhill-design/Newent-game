import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { linesFor, wordAt, rest, Reader } from '../src/howto.js';
import { RULES } from '../src/life.js';
import { FARE } from '../src/teleport.js';
import { FULL, NEEDED, SEEN } from '../src/collection.js';
import { FINDS } from '../src/world/lakeside.js';
import { PUZZLES } from '../src/world/lobbies.js';
import { MACHINES, FRUITS } from '../src/world/machines.js';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), all = JSON.parse(read('src/howto.json')), takes = JSON.parse(read('public/howto/voice.json')), said = (touch) => linesFor(touch).map((l) => l.text).join(' ');

test('the reader has a recording of every line, with a time for every word', () => {
  assert.equal(takes.length, all.length); // if this fails, run tools/make_howto.py again
  all.forEach((l, n) => { const t = takes[n]; assert.equal(t.says, l.text); assert.equal(t.words.length, l.text.split(' ').length); assert.ok(t.words.every((w, i) => w >= (t.words[i - 1] ?? 0) && w < t.long), l.text); assert.ok(t.data.length > 5000); });
});

test('keys are told of keys and fingers of fingers, and both of everything else', () => {
  assert.match(said(false), /W, A, S and D/); assert.doesNotMatch(said(false), /joystick|\btap\b/i); assert.match(said(true), /joystick/); assert.doesNotMatch(said(true), /space bar|Escape|mouse/);
  assert.equal(linesFor(true).length, linesFor(false).length); assert.equal(linesFor(true).length, all.length - 2);
});

test('what it says is what the game does', () => {
  for (const touch of [false, true]) assert.match(said(touch), new RegExp(`When you hold ${['none', 'one', 'two', 'three', 'four', 'five'][FARE]}, `)); const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], text = said(false);
  assert.match(text, new RegExp(`${words[FINDS.length]} strange and lovely things`, 'i')); assert.match(text, new RegExp(`any ${words[NEEDED]} will be enough`, 'i')); assert.match(text, new RegExp(`within ${words[SEEN]} paces`)); assert.match(text, new RegExp(`must find ${words[FULL]}\\.`)); assert.match(text, new RegExp(`solve every puzzle and find ${words[FULL]} treasures`)); assert.match(text, new RegExp(`all ${words[PUZZLES.length]} puzzles`, 'i')); assert.ok(RULES.ebb < 0 && RULES.green > 0 && RULES.scarecrow < 0 && RULES.raptor < 0 && RULES.beast === RULES.most);
});

test('it sends nobody to look for a machine where there is none', () => { // a machine put in Chamber 22 (`glam`) makes what is said of it wrong
  assert.deepEqual([Object.keys(MACHINES), Object.keys(FRUITS)], [['roadhouse', 'tavern', 'gastro'], ['roadhouse', 'tavern', 'gastro']]); assert.match(said(false), /the three pubs: the George, the Black Dog and the Red Lion/); assert.match(said(false), /Chamber Twenty-Two has no machines/);
});

test('it hints at secrets without giving them away', () => { for (const touch of [false, true]) { assert.match(said(touch), /hidden tasks have been done/); assert.doesNotMatch(said(touch), /catacomb|lift|forsaken/i); } });

test('its pictures, parchment and letters are there', () => {
  for (const f of ['top', 'middle', 'bottom', ...all.flatMap((l) => l.picture || [])]) assert.ok(fs.existsSync(new URL(`../public/howto/${f}.webp`, import.meta.url)), f); assert.deepEqual(Object.keys(JSON.parse(read('public/howto/type.json'))), ['body', 'slant', 'black']);
});

test('it finds the word being said', () => { assert.equal(wordAt([0.1, 0.5, 0.9], 0), -1); assert.equal(wordAt([0.1, 0.5, 0.9], 0.6), 1); assert.equal(wordAt([0.1, 0.5, 0.9], 9), 2); });

/** A pretend loudspeaker with a clock that is moved by hand. */
function stage() {
  const seen = { states: [], started: [] }, ctx = { currentTime: 0, state: 'running', destination: {}, createGain: () => ({ gain: {}, connect() {} }), decodeAudioData: async (b) => ({ bytes: b.byteLength }), createBufferSource() { const s = { connect() {}, start: (when, from) => seen.started.push([when, from]), stop() {} }; seen.source = s; return s; } };
  const lines = linesFor(false), reader = new Reader(lines, takes, ctx); reader.onState = (s) => seen.states.push(s); return { seen, ctx, lines, reader };
}

test('he reads one line after another, and stops at the end', async () => {
  const { seen, lines, reader } = stage(); await reader.read(0); for (let i = 0; i < lines.length; i++) { assert.equal(reader.line, i); seen.source.onended(); await new Promise((r) => setImmediate(r)); }
  assert.equal(seen.started.length, lines.length); assert.deepEqual(seen.states, ['reading', 'done']); assert.equal(reader.line, 0); assert.ok(lines.every((l) => rest(l) > 0));
});

test('paused, he goes on from the start of the word he was at', async () => {
  const { seen, ctx, reader } = stage(), words = takes[2].words; await reader.read(2); ctx.currentTime = words[5] + 0.08; reader.pause(); assert.equal(reader.from, words[5]); assert.equal(seen.states.at(-1), 'still');
  await reader.resume(); assert.equal(seen.started.at(-1)[1], words[5]);
});

test('pausing while a line is still being made ready keeps him quiet', async () => { const { seen, reader } = stage(), begun = reader.read(3); reader.pause(); await begun; assert.equal(seen.started.length, 0); });
