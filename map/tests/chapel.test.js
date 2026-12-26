import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { church, HALLS } from '../src/build/church.js';
import { Batch } from '../src/build/batch.js';
import { bend, FLOOR } from '../src/build/chapel.js';
import { LAIR, SOLID, octopus } from '../src/build/octopus.js';
import { CHURCH } from '../src/world/layout.js';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url)))), physics = new Physics(terrain);
const b = new Batch(), stMary = church(b, terrain, physics), back = stMary.frame.clone().invert(), p = new THREE.Vector3();
const each = (f) => { for (const [mat, q] of b.inside.parts) for (let i = 0; i < q.pos.length; i += 3) f(p.fromArray(q.pos, i).applyMatrix4(back), mat); };
const at = (x, z) => ({ x: CHURCH.x + x * CHURCH.dx - z * CHURCH.dz, z: CHURCH.z + x * CHURCH.dz + z * CHURCH.dx });

test('the soft room stays inside the old church: under its roofs and within its walls', () => {
  let out = 0, high = 0;
  each(({ x, y, z }) => {
    if (z > -0.3) return; // the porch, which is in the tower
    const h = HALLS.filter((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1); if (!h.length) { out++; return; }
    if (!h.some((q) => y < q.eave + q.rise * (1 - Math.abs(z - (q.z0 + q.z1) / 2) / ((q.z1 - q.z0) / 2)))) high++;
  });
  assert.equal(out, 0, `${out} points stick out of the walls`); assert.equal(high, 0, `${high} points stick out of the roof`);
});

test('nothing bends far where you walk, and the room bends a good deal overhead', () => {
  let low = 0, up = 0;
  for (const q of HALLS) for (let x = q.x0 + 0.6; x < q.x1; x += 0.4) for (let z = q.z0 + 0.6; z < q.z1; z += 0.4) { for (const y of [0, 0.8, 1.7]) { const d = bend(x, FLOOR + y, z); low = Math.max(low, Math.hypot(d[0], d[2])); } const d = bend(x, 6.5, z); up = Math.max(up, Math.hypot(d[0], d[2])); }
  assert.ok(low < 0.16, `${low.toFixed(2)} m at your height`); assert.ok(up > 0.5, `${up.toFixed(2)} m overhead`);
});

test('every painted face has a sound position, direction and place in its picture', () => {
  for (const [mat, q] of b.inside.parts) { assert.ok(['fresco', 'vault', 'sky', 'marble', 'glasswork', 'daub', 'gilt', 'flame'].includes(mat), mat); for (const key of ['pos', 'nor', 'uv', 'col']) assert.ok(q[key].every(Number.isFinite), `${mat} ${key}`); }
  let count = 0; for (const [, q] of b.inside.parts) count += q.idx.length / 3; assert.ok(count < 170000, `${count} triangles`);
});

test('you can walk from the nave up to the curtain behind the octopus, and not through its arms', () => {
  const free = (x, z) => { const a = at(x, z), q = { x: a.x, y: stMary.floor, z: a.z }; physics.resolve(q, 0.3); return Math.hypot(q.x - a.x, q.z - a.z) < 0.01; };
  for (let x = 20; x < 33.4; x += 0.2) assert.ok(free(x, LAIR.z), `stopped at ${x.toFixed(1)}`);
  for (const [x0, x1, z0, z1] of SOLID) assert.ok(!free((x0 + x1) / 2, (z0 + z1) / 2));
});

test('the octopus is whole, lighter on phones, and hangs clear of your head on the way in', () => {
  const near = octopus(), far = octopus({ rough: true }); assert.ok(far.index.count < near.index.count * 0.6);
  for (const g of [near, far]) {
    for (const name of ['position', 'normal', 'aSway', 'aBody']) assert.ok(g.attributes[name].array.every(Number.isFinite), name);
    const q = g.attributes.position; let low = Infinity; for (let i = 0; i < q.count; i++) if (Math.abs(q.getZ(i) - LAIR.z) < 0.6 && q.getX(i) > LAIR.x - 4 && q.getX(i) < LAIR.x + 0.2) low = Math.min(low, q.getY(i));
    assert.ok(low > FLOOR + 1.9, `${(low - FLOOR).toFixed(2)} m over the floor`);
  }
});
