// The rules of the four table puzzles, without a screen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { Pieces, SECONDS, SIZE } from '../src/puzzles/picture-rules.js';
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

test('the picture is a hundred pieces, none in its place at first, and can be put right', () => {
  assert.equal(SIZE, 10); assert.equal(SECONDS, 150); for (let s = 1; s < 30; s++) { const p = new Pieces(SIZE, seeded(s * 104729)).mix(); assert.equal(p.done, 0); assert.equal(new Set(p.at).size, 100); for (let i = 0; i < 100; i++) if (!p.right(i)) p.swap(i, p.at.indexOf(i)); assert.ok(p.won); assert.ok(p.swaps <= 99); }
});

test('everything the puzzles load is there', () => {
  for (const n of ['boat', 'cabbage', 'face', 'ferryman', 'goat', 'wolf', 'fortune-teller']) assert.ok(JSON.parse(fs.readFileSync(new URL(`../public/models/puzzles/${n}.json`, import.meta.url))).meshes.length, n); assert.ok(fs.statSync(new URL('../public/models/puzzles/beast-flowers.webp', import.meta.url)).size > 1e5);
});
