import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { town as layTown } from '../src/world/town.js';
import { plots, houseSolids } from '../src/build/houses.js';
import { planShambles } from '../src/world/shambles.js';
import { AREA, MIDDLE, past } from '../src/world/area.js';
import { MARKET_HOUSE } from '../src/world/layout.js';
import { Landing } from '../src/world/landing.js';
import { MiniMap } from '../src/minimap.js';
import { Purse } from '../src/purse.js';
import { FARE, fare } from '../src/teleport.js';
import { TIMES, shape } from '../src/fx/warp.js';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url)))), physics = new Physics(terrain);
plots(terrain).forEach((p) => houseSolids(p, terrain, physics)); planShambles(terrain, physics); const town = layTown(terrain.data, terrain, physics), landing = new Landing({ terrain, physics, town });

test('wherever you click in the town, you come down close by on dry ground you can walk away from', () => {
  const far = []; let slow = 0; for (let x = AREA.x0 + 7; x < AREA.x1; x += 17) for (let z = AREA.z0 + 7; z < AREA.z1; z += 17) {
    if (past(x, z) > 0) continue; const t = performance.now(), s = landing.near(x, z); slow = Math.max(slow, performance.now() - t); assert.ok(s, `nowhere near ${x}, ${z}`);
    assert.ok(past(s.x, s.z) < -1); assert.ok(!physics.blocked(s.x, s.z, 0.3)); assert.ok(terrain.lake.edge(s.x, s.z) > 0); const p = physics.resolve({ ...s }); assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 0.01, 'not in a wall'); assert.ok(landing.leads(s.x, s.z)); assert.ok(landing.clear(s.x, s.z), 'not in a bush');
    if (terrain.lake.signed(x, z) > 0) far.push(Math.hypot(s.x - x, s.z - z));
  }
  far.sort((a, b) => a - b); console.log('#', far.length, 'places; on land half within', far[far.length >> 1].toFixed(1), 'm, the furthest', far.at(-1).toFixed(1), 'm; slowest', slow.toFixed(0), 'ms'); assert.ok(far.length > 500); assert.ok(far[Math.floor(far.length * 0.9)] < 12);
});

test('a road or path close by is better than the bushes beside it', () => { const r = terrain.roads.find((q) => q.name === 'Church Street'), [x, z] = r.pts[1], s = landing.near(x + 4, z + 2); assert.ok(terrain.roadEdge(s.x, s.z) < 0 || terrain.pathLines.distance(s.x, s.z) < 0); });

test('a yard with no way out is not a place to come down', () => {
  const s = landing.near(20, 60), walls = [[0, 2.5, 3, 0.2], [0, -2.5, 3, 0.2], [2.5, 0, 0.2, 3], [-2.5, 0, 0.2, 3]].map(([x, z, hx, hz]) => physics.addBox({ x: s.x + x, z: s.z + z, hx, hz, y0: s.y - 2, y1: s.y + 3 })), shut = new Landing({ terrain, physics, town });
  assert.ok(shut.free(s.x, s.z)); assert.equal(shut.leads(s.x, s.z), false); const t = shut.near(s.x, s.z); assert.ok(Math.max(Math.abs(t.x - s.x), Math.abs(t.z - s.z)) > 2.5); walls.forEach((b) => physics.removeBox(b));
});

test('a point on the big map is the place drawn there', () => {
  const canvas = { getBoundingClientRect: () => ({ left: 100, top: 50, width: 600, height: 600 }) }, map = Object.assign(Object.create(MiniMap.prototype), { town: {} }).copy(canvas), k = 600 / (AREA.x1 - AREA.x0 + 16), { x, z } = MARKET_HOUSE;
  const p = map.place(400 + (x - MIDDLE[0]) * k, 350 + (z - MIDDLE[1]) * k); assert.ok(Math.hypot(p.x - x, p.z - z) < 1e-6); assert.equal(map.place(102, 52), null);
});

test('each jump costs one token more than the last, also after a break, and Start over puts it back', () => {
  let kept = null; const store = { read: () => kept, write: (o) => (kept = structuredClone(o)) }, purse = new Purse(store); assert.equal(fare(purse.jumps), FARE);
  purse.add('tokens', 11); for (const [price, left] of [[5, 6], [6, 0]]) { assert.equal(fare(purse.jumps), price); assert.ok(purse.spend('tokens', fare(purse.jumps++))); assert.equal(purse.tokens, left); } purse.keep();
  assert.equal(fare(new Purse(store).jumps), 7); purse.forget(); assert.equal(fare(new Purse(store).jumps), FARE); kept = { tokens: 3, coins: 1 }; assert.equal(new Purse(store).jumps, 0, 'a purse from before there was a count');
});

test('a jump runs smoothly from one stage to the next, is wholly in the tunnel when you are moved, and leaves nothing behind', () => {
  const near = (a, b) => ['warp', 'tunnel', 'wide'].forEach((k) => assert.ok(Math.abs(a[k] - b[k]) < 1e-9, k)), still = { warp: 0, tunnel: 0, wide: 1 };
  near(shape('out', 0), still); near(shape('out', TIMES.out), shape('through', 0)); near(shape('through', 99), shape('in', 0)); near(shape('in', TIMES.land), still); assert.equal(shape('through', 0).tunnel, 1); assert.equal(shape('in', TIMES.land).lift, 0);
});
