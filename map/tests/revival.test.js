import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { town } from '../src/world/town.js';
import { plots, houseSolids } from '../src/build/houses.js';
import { startingPlaces } from '../src/world/start.js';
import { Doorway, GATE, fits, pickDoorway } from '../src/world/doorway.js';
import { CRACKS, PLACES, SHOTS, TIMES, comers, cracked, life, pulled, shotAt, sunrise, view, white } from '../src/world/revival.js';
import { plan } from '../src/fx/show-music.js';
import { mended, SAVED } from '../src/world/saved.js';
import { pieces } from '../src/fx/shards.js';

const terrain = new Terrain(JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url)))), physics = new Physics(terrain); for (const p of plots(terrain)) houseSolids(p, terrain, physics); town(terrain.data, terrain, physics);
const begins = startingPlaces(terrain, physics);

test('the scenes come in the order asked for, with no gap between them', () => {
  assert.deepEqual([...new Set(SHOTS.map((s) => s.kind))], ['flower', 'field', 'fair', 'street', 'globe']); assert.equal(SHOTS.filter((s) => s.kind === 'flower').length, 5);
  SHOTS.forEach((s, i) => { if (i) assert.equal(s.from, SHOTS[i - 1].to); assert.equal(shotAt(s.from), s); });
  assert.deepEqual([SHOTS[5].from, SHOTS[7].from, SHOTS[8].from, SHOTS[9].from], [TIMES.scarecrows, TIMES.fair, TIMES.street, TIMES.globe]); assert.ok(TIMES.globe < CRACKS[0] && CRACKS.at(-1) < TIMES.shatter && TIMES.shatter < TIMES.words && TIMES.words < TIMES.press); assert.ok(plan('full', TIMES).bars.length > 20);
});

test('every change of scene is hidden in white, and each scene is clear in the middle', () => {
  for (const s of SHOTS.slice(5)) assert.equal(white(s.from), 1); for (const s of SHOTS.slice(0, 9)) assert.equal(white((s.from + s.to) / 2), 0); assert.equal(white(0), 1); assert.ok(white(TIMES.shatter) > 0.7 && white(TIMES.words) < 0.01);
});

test('flowers open, the sun comes, the snow goes, and the globe is whole until it breaks', () => {
  assert.equal(life(0), 0); assert.equal(life(2.9), 1); assert.equal(pulled(TIMES.globe), 0); assert.equal(pulled(CRACKS[0] + 1), 1); assert.equal(cracked(CRACKS[0] - 0.1), 0); assert.ok(cracked(TIMES.shatter) > 0.99);
  for (const p of Object.keys(PLACES)) { assert.deepEqual([sunrise(p, 0).dawn, sunrise(p, 0).far], [0, 0]); let was = 0; for (let s = 0; s < 7; s += 0.1) { const { far } = sunrise(p, s); assert.ok(far >= was); was = far; } assert.ok(sunrise(p, 6.9).dawn === 1 && was > 90); }
});

test('the camera is never inside a wall, and the people do not end up in one', () => {
  for (const tall of [false, true]) for (const p of Object.keys(PLACES)) for (let k = 0; k <= 1; k += 0.05) { const v = view(p, k, tall); assert.ok(terrain.beyond(v.x, v.z) < 0, `${p}: outside the glass`); if (p !== 'fayre') assert.ok(!physics.blocked(v.x, v.z, 0.2) || v.y > 2, `${p} at ${k}`); }
  for (const p of comers('street')) { const [x, z] = p.path.at(-1); assert.ok(!physics.blocked(x, z, 0.1) || terrain.roadEdge(x, z) < 2, `${x}, ${z}`); } assert.ok(comers('street').length > 100 && comers('street', true).length < 60 && comers('fayre').length > 30);
});

test('the doorway comes up in a street where it can be walked up to, somewhere else each time', () => {
  const from = { x: 0, z: 0 }, seen = new Set(), all = begins.filter((p) => fits(p, physics, terrain)); assert.ok(all.length > 15, `only ${all.length} places`);
  for (let i = 0; i < 60; i++) { const at = pickDoorway(begins, physics, terrain, from, () => (i + 0.5) / 60); assert.ok(at?.street); assert.ok(Math.hypot(at.x, at.z) > GATE.least); assert.ok(terrain.beyond(at.x, at.z) < -25); for (let d = 0; d <= 4.5; d += 0.5) assert.ok(!physics.blocked(at.x + at.fx * d, at.z + at.fz * d, 0.35), `${at.street}: something in the way`); seen.add(`${Math.round(at.x)},${Math.round(at.z)}`); } assert.ok(seen.size > 12);
});

test('it waits until it is wanted, says where it is, and is walked into and out of', () => {
  let due = false; const said = [], way = new Doorway({ room: { x: 500, z: 500 }, due: () => due }); way.onSay = (t) => said.push(t); way.choose = () => ({ x: 60, z: 0, y: 0, fx: 0, fz: 1, r: GATE.deep, porch: 1.15, half: 0.85, street: 'Church Street' }); const p = { x: 0, z: 0 };
  for (let i = 0; i < 100; i++) way.update(0.1, p, true); assert.equal(way.state, 'sleep'); assert.ok(!way.calling); due = true; for (let i = 0; i < 100; i++) way.update(0.1, p, true); assert.ok(way.calling && way.state === 'sleep'); assert.match(said[0], /Church Street/);
  Object.assign(p, { x: 60, z: 9 }); for (let i = 0; i < 110; i++) way.update(0.1, p, true); assert.equal(way.state, 'up'); const side = { x: 61.7, z: 0.1 }; way.push(side); assert.ok(Math.abs(side.x - 60) > GATE.half || Math.abs(side.z) > GATE.deep, 'through the side');
  let entered = 0, lit = 0; way.onEnter = () => entered++; way.onLight = () => lit++; p.z = 0.4; for (let i = 0; i < 20; i++) way.update(0.1, p, true); assert.equal(entered, 1); assert.ok(way.inRoom); way.update(0.1, { x: 500, y: 1001, z: 500 }, true); assert.equal(lit, 1); way.reset(); assert.ok(!way.placed);
});

test('the glass is cut into pieces that fill it and do not overlap', () => {
  const area = (p) => { let a = 0; const c = p.corners; for (let i = 1; i < c.length - 1; i++) { const u = c[i].map((v, k) => v - c[0][k]), w = c[i + 1].map((v, k) => v - c[0][k]); a += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; } return a; }, total = pieces().reduce((s, p) => s + area(p), 0); assert.ok(Math.abs(total / (4 * Math.PI) - 1) < 0.06, `${total / (4 * Math.PI)}`);
});

test('something can be made as it is in the saved town, and the town itself stays as it was', () => {
  assert.equal(SAVED, false); assert.equal(mended(() => SAVED), true); assert.equal(SAVED, false); assert.throws(() => mended(() => { throw new Error('x'); })); assert.equal(SAVED, false);
});

test('the model the doorway is made from is in the game', () => assert.ok(existsSync(new URL('../public/models/ending/ending.json', import.meta.url))));
