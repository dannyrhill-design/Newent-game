import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AWAY, Answers, QUESTIONS, SHOWN } from '../src/answers.js';
import { BEAT, LONG, TRACK } from '../src/fx/jig-tune.js';
import { Meeting } from '../src/meeting.js';
import { Quest } from '../src/quest.js';
import { Beast } from '../src/world/beast.js';
import { FINDS } from '../src/world/lakeside.js';
import { PUZZLES } from '../src/world/lobbies.js';
import { SPEECHES, caption } from '../src/world/speeches.js';

const FACE = new URL('../public/models/beast-face/', import.meta.url);

test('the Beast has a first line, a question for you, and an answer to everything you can ask', () => {
  const need = ['open', 'ask', 'done', 'find-all', 'how-are-you', ...PUZZLES.map((p) => `where-${p.id}`), ...FINDS.map((f) => `find-${f.id}`), ...['grave', 'doors', 'token', 'none'].map((h) => `hidden-${h}`)];
  assert.deepEqual(Object.keys(SPEECHES).sort(), need.sort()); for (const [k, v] of Object.entries(SPEECHES)) assert.equal(v.length, k === 'ask' ? 3 : 1, k);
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

const game = (o = {}) => { const quest = new Quest(PUZZLES.map((p) => p.id), { read: () => null, write() {} }), got = new Set(), known = new Set(), collection = { get left() { return FINDS.filter((f) => !got.has(f.id)); } }; return { quest, got, known, answers: new Answers({ quest, collection, hidden: Object.fromEntries(['grave', 'doors', 'token'].map((h) => [h, () => known.has(h)])), ...o }) }; };

test('his answers are about what you have not done or found, and not the same twice running', () => {
  const { quest, got, known, answers } = game(), kinds = { puzzle: PUZZLES.length, find: FINDS.length, hidden: 3 };
  for (const [id, many] of Object.entries(kinds)) { const all = new Set(); let last = null; for (let i = 0; i < 400; i++) { const a = answers.to(id); assert.ok(SPEECHES[a.line], a.line); assert.notEqual(a.line, last); if (id === 'find') assert.equal(a.line, `find-${a.find.id}`); all.add((last = a.line)); } assert.equal(all.size, many, id); }
  quest.solve('club'); got.add('david'); known.add('grave'); for (let i = 0; i < 200; i++) assert.ok(!['where-club', 'find-david', 'hidden-grave'].some((l) => ['puzzle', 'find', 'hidden'].some((id) => answers.to(id).line === l)));
  for (const p of PUZZLES) quest.solve(p.id); for (const f of FINDS) got.add(f.id); for (const h of ['doors', 'token']) known.add(h);
  assert.deepEqual(['puzzle', 'find', 'hidden'].map((id) => answers.to(id)), [{ line: 'done' }, { line: 'find-all' }, { line: 'hidden-none' }]); assert.deepEqual(answers.to('mood'), { line: 'how-are-you', dances: true }); assert.equal(QUESTIONS.length, 4);
});

test('he waits for one question, answers it, dances if that is the answer, and goes', () => {
  const told = [], m = new Meeting({ length: 2, jig: 3, speak: () => told.push('speak'), hush: () => told.push('hush'), moved: () => told.push('gone'), onAsk: () => told.push('ask'), onDance: () => told.push('dance') }), run = (s) => { for (let t = 0; t < s; t += 0.05) m.update(0.05); };
  m.begin(true); run(1); assert.ok(m.face && !m.waiting); run(60); assert.ok(m.waiting, 'he is patient'); assert.equal(m.fade, 0); m.answer(4, true); run(2); assert.ok(m.face && !m.waiting); m.answer(4); run(2.2); assert.ok(m.dancing); run(6); assert.ok(!m.on);
  assert.deepEqual(told, ['ask', 'speak', 'hush', 'speak', 'hush', 'dance', 'gone']);
  told.length = 0; m.begin(); run(12); assert.deepEqual(told, ['speak', 'hush', 'gone'], 'the first time, no question'); m.begin(true); run(1); m.leave(); run(2); assert.ok(!m.on);
});

test('after an answer he is nowhere for half a minute, and then somewhere else by the lake', () => {
  const spots = Array.from({ length: 80 }, (_, i) => ({ x: i * 2, z: 0, to: [i - 1, i + 1].filter((k) => k >= 0 && k < 80) })), b = new Beast({ spots, physics: { lineOfSight: () => false }, terrain: { height: () => 0 } }), was = { ...b.pos }, eye = { x: was.x + 2, y: 1.7, z: 0 }, m = new Meeting({ length: 1, speak() {}, hush() {}, moved() {} });
  assert.ok(m.meets(eye, b, { lineOfSight: () => true })); b.vanish(AWAY); for (let t = 0; t < 29.5; t += 0.1) { b.update(0.1, eye); assert.ok(!b.about); assert.ok(!m.meets(eye, b, { lineOfSight: () => true })); } for (let t = 0; t < 1; t += 0.1) b.update(0.1, eye); assert.ok(b.about); assert.ok(Math.hypot(b.pos.x - was.x, b.pos.z - was.z) > 40); assert.equal(AWAY, 30); assert.deepEqual(SHOWN, { map: 5, marker: 20 });
  b.vanish(AWAY); b.aboard = { x: 0, y: 0, z: 0, yaw: 0, doing: 'ferry' }; b.update(0.1, eye); assert.ok(b.about, 'the ferry can still call him');
});

test('the jig fits its tune', () => {
  const { animations, accessors } = JSON.parse(fs.readFileSync(new URL('../beast/beast.json', FACE), 'utf8')), jig = animations.find((a) => a.name === 'jig'); assert.ok(Math.abs(Math.max(...jig.samplers.map((s) => accessors[s.input].max[0])) - LONG) < 0.01);
const py = fs.readFileSync(new URL('../../beast/src/jig.py', import.meta.url), 'utf8'); assert.match(py, /^BEAT = 13 \/ 30; BEATS = 40;/m); assert.ok(Math.abs(BEAT - 13 / 30) < 1e-9);
  const size = fs.statSync(new URL(`../public/${TRACK}`, import.meta.url)).size; assert.ok(Math.abs(size / 20000 - LONG) < 0.3, 'the track is as long as the dance, at 160 kbit a second');
});
