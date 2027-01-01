import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Physics } from '../src/world/physics.js';
import { rng } from '../src/world/rng.js';
import { FLAT, HALL, STARTS, TABLES } from '../src/foodfight/hall.js';
import { FIGHTERS, FOOD, Match, RULES, TOUCH } from '../src/foodfight/rules.js';
import { SAYS } from '../src/foodfight/says.js';

const begin = (seed = 5, on) => { const r = rng(seed); return new Match(new Physics(FLAT), { random: () => r(), on }); }, run = (m, s, each) => { for (let t = 0; t < s; t += 1 / 30) { each?.(); m.update(1 / 30); } };
/** Playing, with everybody else out of the way and doing nothing. */
const alone = (seed) => { const m = begin(seed); run(m, RULES.intro + 0.1); for (const f of m.all) { f.x = f === m.you ? 0 : 9.4; f.z = f === m.you ? 12 : -16 + m.all.indexOf(f); f.wait = 0; } m.play = () => {}; m.flying.length = 0; return m; };

test('the four are as they were asked for', () => {
  const { you, horse, lips, event, blob } = FIGHTERS; assert.equal(you.speed, horse.speed); assert.equal(you.range, 20); assert.deepEqual([horse, lips, event, blob].map((f) => f.range), [15, 8, 10, 20]); assert.ok(event.speed > horse.speed && horse.speed > lips.speed && lips.speed > blob.speed); assert.ok(horse.off > lips.off && lips.off > event.off && event.off >= blob.off); assert.equal(blob.guards, 0.85); assert.ok([horse, lips, event].every((f) => !f.guards)); assert.deepEqual([RULES.round, RULES.pause, RULES.wins, RULES.down, RULES.back], [180, 15, 3, 2, 4]);
});

test('everybody begins on open floor, and can walk to every table', () => {
  const m = begin(); for (const f of m.all) { if (!f.ways) continue; const far = f.ways.from(...STARTS[f.id]); for (const t of TABLES) { const spots = [[t.x + t.hx + 0.6, t.z], [t.x - t.hx - 0.6, t.z], [t.x, t.z + t.hz + 0.6], [t.x, t.z - t.hz - 0.6]]; assert.ok(spots.some(([x, z]) => far[f.ways.at(x, z)] < 80), `${f.id} to table ${t.id}`); } } for (const [x, , id] of Object.values(STARTS)) assert.ok(Math.abs(x) < HALL.hx, id);
});

test('food is picked up by walking to it, two at most, and is back after four seconds', () => {
  const m = alone(), t = m.tables[0]; m.you.x = t.x - Math.sign(t.x) * (t.hx + 0.5); m.you.z = t.z; m.update(1 / 30); assert.equal(m.you.hands.length, 1); assert.equal(t.food, null); m.you.x = 0; m.you.z = 12; run(m, 3.8); assert.equal(t.food, null); run(m, 0.4); assert.ok(FOOD.includes(t.food)); m.you.hands = ['pie', 'pie']; m.you.x = t.x - Math.sign(t.x) * (t.hx + 0.5); m.you.z = t.z; run(m, 0.2); assert.equal(m.you.hands.length, 2);
});

test('a hit is a point and two seconds on the floor, and nobody can be hit while down', () => {
  const m = alone(), h = m.get('horse'); h.x = 0; h.z = 14.5; m.you.z = 10.5; m.you.hands = ['cake', 'cake']; const eye = { x: 0, y: 1.66, z: 10.5 }; assert.ok(m.shoot(eye, { x: 0, y: -0.04, z: 1 })); run(m, 0.6); assert.equal(m.you.score, 1); assert.ok(h.down > 1.4); m.you.wait = 0; m.shoot(eye, { x: 0, y: -0.04, z: 1 }); run(m, 0.6); assert.equal(m.you.score, 1); run(m, 1.3); assert.equal(h.down, 0);
});

test('nothing in your hand, nothing to throw; and food does not go through a table top on its side', () => {
  const heard = [], m = alone(); m.on = (w) => heard.push(w); assert.equal(m.shoot({ x: 0, y: 1.66, z: 12 }, { x: 0, y: 0, z: 1 }), null); assert.deepEqual(heard, ['empty']); const swan = { x: 0, z: 9.6 }; const h = m.get('lips'); h.x = 0; h.z = 7.4; m.you.hands = ['tomato']; m.shoot({ x: 0, y: 1.2, z: 12 }, { x: 0, y: -0.02, z: -1 }); run(m, 1); assert.equal(m.you.score, 0, `the swan at ${swan.z} is in the way`);
});

test('Blobber knocks down most of what comes, while there is something in hand', () => {
  let ok = 0, no = 0, got = 0; const N = 300, m = alone(9); m.on = (w, o) => { if (w === 'guard') o.good ? ok++ : no++; if (w === 'hit') got++; }; const b = m.get('blob'); for (let i = 0; i < N; i++) { Object.assign(b, { x: 3, z: 14, down: 0, safe: 0, hands: ['pie'], wait: 0 }); Object.assign(m.you, { x: -3, z: 14, hands: ['cake'], wait: 0, down: 0, safe: 9 }); m.left = 100; m.toss(m.you, { x: b.x, y: 1.4, z: b.z }); run(m, 0.7); }
  assert.ok(ok + no > N * 0.95, `${ok + no} tries`); assert.ok(Math.abs(ok / (ok + no) - 0.85) < 0.06, `${ok} of ${ok + no}`); b.hands = []; const was = ok + no; b.down = b.safe = 0; m.you.hands = ['cake']; m.you.wait = 0; m.toss(m.you, { x: b.x, y: 1.4, z: b.z }); run(m, 0.7); assert.equal(ok + no, was); assert.ok(got > 0);
});

test('most points takes the round, a draw is nobody\'s, and three rounds take the game', () => {
  const heard = [], m = begin(3, (w, o) => heard.push([w, o])); const play = (id) => { while (m.phase !== 'play') m.update(1 / 30); for (const f of m.all) f.score = 0; if (id) m.get(id).score = 5; m.flying.length = 0; m.left = 0.001; m.update(1 / 30); }; play('lips'); assert.equal(m.phase, 'break'); assert.equal(m.ahead.id, 'lips'); play(null); assert.equal(m.last, null); play('you'); play('you'); assert.equal(m.phase, 'break'); play('you'); assert.equal(m.phase, 'end'); assert.equal(m.champion.id, 'you'); run(m, RULES.end + 0.1); assert.equal(m.phase, 'over'); assert.equal(heard.at(-1)[0], 'over');
});

test('it is each for themselves: you are not the target of all four', () => {
  const by = {}; const m = begin(21, (w, o) => { if (w === 'hit') by[o.who.id] = (by[o.who.id] || 0) + 1; }); run(m, RULES.intro + 90); const all = Object.values(by).reduce((a, b) => a + b, 0); assert.ok(all > 15, `${all} hits`); assert.ok((by.you || 0) < all * 0.4, JSON.stringify(by));
});

test('everything said is recorded, and has its length', () => { const long = JSON.parse(fs.readFileSync(new URL('../public/foodfight/voices/voices.json', import.meta.url), 'utf8')); for (const id of Object.keys(SAYS)) { assert.ok(fs.existsSync(new URL(`../public/foodfight/voices/${id}.mp3`, import.meta.url)), id); assert.ok(long[id] > 0.3, id); } });

test('on a touch screen the four and the food are slower, and the clock is not', () => {
  const both = [1, TOUCH.pace].map((pace) => { const m = alone(); m.pace = pace; const h = m.get('horse'); h.x = 9; h.z = 0; m.play = (f, dt) => { if (f === h) m.move(h, 0, 5, dt); }; m.you.hands = ['cake']; const left = m.left, p = m.shoot({ x: 0, y: 1.66, z: 12 }, { x: 0, y: 0, z: 1 }), at = m.flying[0].z; for (let i = 0; i < 6; i++) m.update(1 / 60); return { clock: left - m.left, food: m.flying[0].z - at, walked: h.z }; });
  assert.ok(Math.abs(both[0].clock - both[1].clock) < 1e-9); assert.ok(Math.abs(both[1].food / both[0].food - TOUCH.pace) < 0.02, `${both[1].food / both[0].food}`); assert.ok(both[1].walked < both[0].walked * 0.75); assert.ok(TOUCH.legs > TOUCH.pace);
});
