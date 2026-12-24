import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { town as layTown } from '../src/world/town.js';
import { plots, houseSolids } from '../src/build/houses.js';
import { planShambles, inShambles } from '../src/world/shambles.js';
import { groundAt } from '../src/world/grounds.js';
import { rng } from '../src/world/rng.js';
import { Pickups, scatter } from '../src/world/pickups.js';
import { Purse } from '../src/purse.js';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url)))), physics = new Physics(terrain);
plots(terrain).forEach((p) => houseSolids(p, terrain, physics)); planShambles(terrain, physics); const town = layTown(terrain.data, terrain, physics);

test('places to find things are all over town, on open ground you can stand on', () => {
  const spots = scatter({ terrain, town, physics, apart: 9, random: rng(4) }); assert.ok(spots.length > 120, `${spots.length}`);
  for (const [i, s] of spots.entries()) { assert.ok(terrain.beyond(s.x, s.z) < 0); assert.ok(!physics.blocked(s.x, s.z, 0.5)); const p = physics.resolve({ ...s }); assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 0.01); for (const f of town.finds) assert.ok(Math.hypot(f.x - s.x, f.z - s.z) > f.r); for (const o of spots.slice(0, i)) assert.ok(Math.hypot(o.x - s.x, o.z - s.z) >= 9); }
  assert.ok(spots.every((s) => s.room >= 0 && s.room <= 3)); assert.ok(spots.filter((s) => s.room >= 1.5).length > 100); console.log('#', spots.length, 'spots,', spots.filter((s) => s.room < 1.5).length, 'narrow');
  assert.ok(spots.some((s) => inShambles(s.x, s.z)), 'some in the Shambles'); assert.ok(new Set(spots.map((s) => groundAt(s.x, s.z)).filter(Boolean)).size >= 3); assert.ok(spots.filter((s) => town.byLake(s.x, s.z)).length > 15);
});

test('something picked up comes back later, somewhere else and out of sight', () => {
  const spots = Array.from({ length: 100 }, (_, i) => ({ x: (i % 10) * 20, y: 0, z: Math.floor(i / 10) * 20 })), taken = new Set(), make = (n, seed) => new Pickups({ spots, count: n, back: 60, away: 50, taken, random: rng(seed) }), a = make(20, 1), b = make(20, 2);
  assert.equal(a.items.length, 20); assert.equal(new Set([...a.items, ...b.items].map((i) => i.spot)).size, 40); const it = a.items[3], me = { x: it.x + 0.3, y: 0, z: it.z };
  assert.equal(a.near(me, 1), it); assert.equal(a.near({ ...me, y: 300 }, 1), null); assert.ok(a.take(it)); assert.ok(!a.take(it)); assert.equal(a.items.length, 19); a.update(59, me); assert.equal(a.items.length, 19); a.update(2, me); assert.equal(a.items.length, 20); const n = a.items.at(-1); assert.ok(Math.hypot(n.x - me.x, n.z - me.z) >= 45); a.clear({ x: 80, z: 80 }, 50); assert.equal(a.items.length, 20); assert.ok(a.items.every((i) => Math.hypot(i.x - 80, i.z - 80) >= 50)); a.reset(); assert.equal(a.items.length, 20); assert.equal(taken.size, 40);
});

test('the purse keeps its tokens and coins until you start over', () => {
  let o = null; const store = { read: () => o, write: (v) => (o = v) }; let p = new Purse(store); assert.ok(!p.spend('tokens')); p.add('tokens', 2); p.add('coins'); assert.ok(p.spend('tokens')); p = new Purse(store); assert.deepEqual([p.tokens, p.coins], [1, 1]); p.forget(); p = new Purse(store); assert.deepEqual([p.tokens, p.coins], [0, 0]); o = { tokens: 'many', coins: -4 }; p = new Purse(store); assert.deepEqual([p.tokens, p.coins], [0, 0]);
});
