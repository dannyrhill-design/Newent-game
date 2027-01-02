// The rules of the four table puzzles, without a screen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { PARTS, mouth, read, stress } from '../src/puzzles/lips.js';
import { TUNING } from '../src/tuning.js';
import { Pieces, SIZE } from '../src/puzzles/picture-rules.js';
import { Weighing } from '../src/puzzles/pills-rules.js';
import { QUESTIONS } from '../src/puzzles/questions.js';
import { Crossing } from '../src/puzzles/river-rules.js';

const seeded = (q) => () => (q = (q * 16807) % 2147483647) / 2147483647;

test('the river can be crossed in seven trips, and not in fewer', () => {
  const r = new Crossing(); for (const n of ['goat', null, 'wolf', 'goat', 'cabbage', null, 'goat']) { if (r.aboard && r.aboard !== n) r.board(r.aboard); if (n && r.aboard !== n) r.board(n); assert.equal(r.row(), null); } if (r.aboard) r.board(r.aboard); assert.ok(r.won); assert.equal(r.trips, 7);
  // every safe way to spend six trips or fewer
  const eaten = (s) => (s[0] === s[1] && s[3] !== s[0]) || (s[1] === s[2] && s[3] !== s[1]); let now = new Set(['0000']); for (let k = 0; k < 6; k++) { const next = new Set(); for (const s of now) for (const i of [null, 0, 1, 2]) { if (i !== null && s[i] !== s[3]) continue; const t = [...s], f = s[3] === '0' ? '1' : '0'; t[3] = f; if (i !== null) t[i] = f; if (!eaten(t)) next.add(t.join('')); } assert.ok(!next.has('1111'), `won in ${k + 1}`); now = next; }
});

test('left alone, the wolf eats the goat and the goat eats the cabbage', () => {
  let r = new Crossing(); r.board('cabbage'); assert.deepEqual(r.row(), ['wolf', 'goat']); r = new Crossing(); r.board('wolf'); assert.deepEqual(r.row(), ['goat', 'cabbage']); r.reset(); assert.equal(r.trips, 0); assert.ok(!r.won); assert.equal(r.aboard, null);
});

test('the scale tells the truth, three times at most, and only with even pans', () => {
  for (let s = 1; s < 60; s++) { const w = new Weighing(seeded(s * 7919)), { odd, way } = w, rest = [...Array(12).keys()].filter((i) => i !== odd); assert.equal(w.weigh([odd], []), null); assert.equal(w.left, 3); assert.equal(Math.sign(w.weigh([odd, rest[0]], [rest[1], rest[2]])), -way); assert.equal(Math.sign(w.weigh([rest[0]], [odd])), way); assert.equal(Math.sign(w.weigh([rest[0]], [rest[1]])), 0); assert.equal(w.left, 0); assert.equal(w.weigh([rest[0]], [rest[1]]), null); assert.ok(w.right(odd, way)); assert.ok(!w.right(odd, -way)); assert.ok(!w.right(rest[0], way)); }
});

test('three weighings are enough for any of the twenty-four cases', () => {
  // each capsule's pan in the three weighings: no two capsules alike, nor one the other way round
  const plan = ['..a', '.ab', '.a.', '.aa', 'abb', 'ab.', 'aba', 'b.a', 'b..', 'b.b', 'aab', 'bb.'], seen = new Set(), sides = [0, 1, 2].map((k) => ['a', 'b'].map((p) => plan.flatMap((s, i) => (s[k] === p ? [i] : [])))); for (const [a, b] of sides) assert.equal(a.length, b.length);
  for (let odd = 0; odd < 12; odd++) for (const way of [1, -1]) { const w = new Weighing(); w.odd = odd; w.way = way; seen.add(sides.map(([a, b]) => Math.sign(w.weigh(a, b))).join()); } assert.equal(seen.size, 24);
});

test('every capsule can be the odd one, either way', () => { const seen = new Set(), r = seeded(5); for (let i = 0; i < 2000; i++) { const w = new Weighing(r); seen.add(`${w.odd} ${w.way}`); } assert.equal(seen.size, 24); });

test('two hundred different questions, each with five different answers and a source', () => {
  assert.equal(QUESTIONS.length, 200); assert.equal(new Set(QUESTIONS.map((q) => q.ask)).size, 200);
  for (const q of QUESTIONS) { assert.match(q.ask, /\?$/); assert.equal(q.wrong.length, 4, q.ask); assert.equal(new Set([q.right, ...q.wrong].map((a) => a.toLowerCase())).size, 5, q.ask); assert.match(q.from, /^https:\/\//); for (const a of [q.right, ...q.wrong]) assert.ok(a.length < 40, a); }
});

test('no question comes round again until all have been asked, and the answers move about', async () => {
  const { draw } = await import('../src/puzzles/deal.js'), seen = new Set(), at = new Set(); for (let i = 0; i < 200; i++) { const q = draw(); seen.add(q.ask); at.add(q.right); assert.equal(q.answers[q.right], QUESTIONS.find((x) => x.ask === q.ask).right); } assert.equal(seen.size, 200); assert.equal(at.size, 5); assert.ok(seen.has(draw().ask));
});

test('the picture is twenty-five pieces, none in its place at first, and can be put right', () => {
  assert.equal(SIZE, 5); assert.equal(TUNING.pictureSeconds, 300); for (let s = 1; s < 30; s++) { const p = new Pieces(SIZE, seeded(s * 104729)).mix(); assert.equal(p.done, 0); assert.equal(new Set(p.at).size, 25); for (let i = 0; i < 25; i++) if (!p.right(i)) p.swap(i, p.at.indexOf(i)); assert.ok(p.won); assert.ok(p.swaps <= 24); }
});

test('everything the puzzles load is there', () => {
  for (const n of ['boat', 'cabbage', 'face', 'ferryman', 'goat', 'wolf', 'fortune-teller']) assert.ok(JSON.parse(fs.readFileSync(new URL(`../public/models/puzzles/${n}.json`, import.meta.url))).meshes.length, n); assert.ok(fs.statSync(new URL('../public/models/puzzles/beast-flowers.webp', import.meta.url)).size > 1e5);
});

const lines = fs.readdirSync(new URL('../public/models/puzzles/voice/', import.meta.url)).filter((f) => /^\d/.test(f)).sort().flatMap((f) => JSON.parse(fs.readFileSync(new URL(`../public/models/puzzles/voice/${f}`, import.meta.url))));

test('she has a cheer for each right answer and a cackle for each wrong one, timed as her hands and shoulders are', () => {
  const said = JSON.parse(fs.readFileSync(new URL('../public/models/puzzles/voice/replies.json', import.meta.url))), { claps, laughs } = JSON.parse(fs.readFileSync(new URL('../../puzzles/voice/timing.json', import.meta.url)));
  assert.deepEqual(said.map((l) => l.name), ['right1', 'right2', 'right3', 'wrong1', 'wrong2', 'wrong3']);
  for (const l of said) { const s = read(l.lips), right = l.name.startsWith('right'); assert.ok(s.every((q, i) => !i || q.from >= s[i - 1].from), l.name); assert.ok(l.length > (right ? claps.at(-1) : laughs.at(-1)[0]) + 0.3 && l.length <= (right ? 2.8 : 3.5), l.name); assert.ok(l.sound.length > 5000, l.name); assert.ok(Math.max(...Array.from({ length: 300 }, (_, i) => { const m = mouth(s, i / 100); return Math.max(m.open, m.pucker); })) > 0.3, l.name); }
  for (const l of said.slice(3)) for (const [at, long] of laughs) assert.ok(mouth(read(l.lips), at + long / 2).open > 0.3, `${l.name} ${at}`);
});
test('every question has been recorded, in the words on the screen', () => {
  assert.deepEqual(lines.map((l) => l.ask), QUESTIONS.map((q) => q.ask)); // if this fails, run puzzles/voice/speak.py again
  for (const l of lines) { assert.ok(l.length > 1.2 && l.length < 8, l.ask); const b = Buffer.from(l.sound, 'base64'); assert.ok(Math.abs(b.length / 5000 - l.length) < 0.4, `${l.ask}: ${b.length / 5000} s of sound for ${l.length}`); assert.ok(b.toString('latin1', 0, 3) === 'ID3' || b[0] === 255); }
});

test('her lips keep to the words: moving while she speaks, shut for an m, still before and after', () => {
  for (const l of lines) {
    const s = read(l.lips); assert.ok(s.length > 5, l.ask); for (const [i, q] of s.entries()) { assert.match(q.s, /[aeiouwmftdkcr-]/); assert.ok(q.from >= (s[i - 1]?.from ?? 0), l.ask); } assert.ok(s.at(-1).from <= l.length + 0.05, l.ask); assert.ok(l.beats.length && l.beats.every((b) => b > 0 && b < l.length), l.ask);
    let moved = 0, last = mouth(s, 0); assert.equal(PARTS.reduce((a, p) => a + mouth(s, -1)[p], 0), 0);
    for (let t = 0; t < l.length; t += 1 / 60) { const m = mouth(s, t); for (const p of PARTS) { assert.ok(m[p] >= 0 && m[p] <= 1); assert.ok(Math.abs(m[p] - last[p]) < 0.45, `${l.ask}: ${p} jumps at ${t}`); moved += Math.abs(m[p] - last[p]); } last = m; } assert.ok(moved > 3, l.ask);
    const end = mouth(s, s.at(-1).from + 0.2); assert.ok(PARTS.every((p) => end[p] < 0.02), l.ask); for (const q of s.filter((x) => x.s === 'm')) { const m = mouth(s, (q.from + Math.min(q.to, q.from + 0.2)) / 2); assert.ok(m.press > m.open, `${l.ask} at ${q.from}`); }
  }
  assert.equal(stress([1], 0.5), 0); assert.ok(stress([1], 1.0) > 0.9); assert.equal(stress([1], 1.5), 0);
});
