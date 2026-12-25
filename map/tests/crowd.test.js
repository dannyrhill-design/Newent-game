import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { PER_BEAT, Route, dancer, turn } from '../src/world/crowd.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('maypole dancers keep to the ring and never bump into one another', () => {
  let closest = 9;
  for (let beat = 0; beat < 48; beat += 0.1) {
    const ring = Array.from({ length: 12 }, (_, i) => dancer(i, 12, beat));
    for (const p of ring) { const r = Math.hypot(p.x, p.z); assert.ok(r > 2.5 && r < 3.5, `radius ${r}`); }
    for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) closest = Math.min(closest, far(ring[i], ring[j]));
  }
  assert.ok(closest > 0.75, `closest ${closest}`);
});

test('dancers face the way they move, with the pole on their ribbon side', () => {
  for (const weave of [true, false]) for (let i = 0; i < 12; i++) for (let beat = 0; beat < 20; beat += 0.7) {
    const a = dancer(i, 12, beat, { weave }), b = dancer(i, 12, beat + 0.001, { weave }), way = Math.atan2(b.x - a.x, b.z - a.z);
    assert.ok(Math.abs(turn(way, a.face)) < 0.02, `dancer ${i} at ${beat}`);
    const left = [Math.cos(a.face), -Math.sin(a.face)], pole = -(a.x * left[0] + a.z * left[1]);
    assert.equal(pole > 0 ? 'l' : 'r', a.hand);
  }
});

test('a dancer covers about one step a beat', () => {
  let gone = 0; for (let k = 0; k < 160; k++) gone += far(dancer(0, 12, k / 10), dancer(0, 12, (k + 1) / 10));
  assert.ok(Math.abs(gone / 16 / PER_BEAT - 1) < 0.1, String(gone / 16));
});

test('walkers follow their path, turn the short way and stop at the end', () => {
  const r = new Route([[0, 0], [0, 4], [3, 4]]); assert.equal(r.length, 7);
  let p = r.go(2); assert.deepEqual([p.x, p.z, p.face, p.left], [0, 2, 0, 5]);
  p = r.go(3); assert.ok(Math.abs(p.x - 1) < 1e-9 && p.z === 4 && Math.abs(p.face - Math.PI / 2) < 1e-9);
  p = r.go(50); assert.deepEqual([p.x, p.z, p.left], [3, 4, 0]);
  assert.ok(Math.abs(turn(3, -3) - (Math.PI * 2 - 6)) < 1e-9);
});

test('a looped path comes round again', () => {
  const r = new Route([[0, 0], [2, 0], [2, 2], [0, 2]], true); r.go(8 * 3 + 1); const p = r.go(0); assert.ok(Math.abs(p.x - 1) < 1e-9 && Math.abs(p.z) < 1e-9);
});

test('everybody in the club has the movements their place needs', () => {
  const { nodes } = JSON.parse(readFileSync(new URL('../public/models/crowd/club.json', import.meta.url))), { people } = nodes.find((n) => n.extras?.people).extras, has = (p, ...moves) => moves.every((m) => p.clips[m]?.[1] > 5);
  const fans = people.filter((p) => p.name.startsWith('fan-')), one = (name) => people.find((p) => p.name === name); assert.equal(fans.length, 16);
  for (const p of fans) assert.ok(has(p, 'groove', 'bounce', 'hands', 'slink', 'dance', 'cheer', 'clap', 'chat', 'walk', 'drink', 'lean', 'sit', 'perch', 'rail') && p.speed.walk > 0.8, p.name);
  assert.ok(has(one('bartender'), 'serve', 'shake') && has(one('dj'), 'decks') && has(one('singer'), 'sing') && has(one('guitarist'), 'play', 'solo') && has(one('keytar'), 'play', 'solo'));
});
