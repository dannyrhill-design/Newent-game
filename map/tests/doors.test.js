import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { CHURCH, VENUES } from '../src/world/layout.js';
import { Batch } from '../src/build/batch.js';
import { house, plots } from '../src/build/houses.js';
import { houseRoom, venue } from '../src/build/venues.js';
import { marketHouse } from '../src/build/marketHouse.js';
import { church } from '../src/build/church.js';
import { StreetDoors } from '../src/build/doors.js';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url)))), physics = new Physics(terrain);
const signs = { get: () => ({ w: 400, h: 64, uv: undefined }) }, hung = [], take = (make) => { const b = Object.assign(new Batch(), { small: new Batch() }); make(b); hung.push(...b.doors); };
for (const p of plots(terrain)) if (p.enter) { take((b) => house(b, p, signs)); if (p.enter === 'george') take((b) => houseRoom(b, p, terrain, physics, signs)); }
for (const v of VENUES) take((b) => venue(b, v, terrain, physics, signs)); take((b) => marketHouse(b, terrain, physics)); take((b) => church(b, terrain, physics));
const any = new THREE.MeshBasicMaterial(), doors = new StreetDoors(hung, new Proxy({}, { get: () => any }));

test('each of the nine places has one door of its own', () => {
  assert.deepEqual(doors.list.filter((d) => d.leaves.length).map((d) => d.kind).sort(), ['chamber', 'church', 'club', 'gastro', 'library', 'market', 'roadhouse', 'surgery', 'tavern']); assert.ok(CHURCH);
});

test('a leaf fills its opening when shut, and leaves room to walk through when open', () => {
  for (const [n, d] of doors.list.entries()) { if (!d.leaves.length) continue; const { w, h } = hung[n], box = () => d.leaves.map(({ o }) => { o.updateMatrix(); const q = new THREE.Box3(); o.children.forEach((m) => { m.geometry.computeBoundingBox(); q.union(m.geometry.boundingBox.clone().applyMatrix4(o.matrix)); }); return q; });
    d.group.updateMatrixWorld(true); const shut = box(), wide = shut.reduce((s, q) => s + q.max.x - q.min.x, 0), tall = Math.max(...shut.map((q) => q.max.y)); assert.ok(Math.abs(wide - w) < 0.12 && Math.abs(tall - h) < 0.1, `${d.kind}: ${wide} of ${w}, ${tall} of ${h}`);
    for (let i = 0; i < 40; i++) doors.update(1 / 60, { x: d.place.x, y: d.place.y, z: d.place.z + 2.5 }); assert.ok(d.open > 0.95, `${d.kind} opens in time`);
    const open = box(), left = Math.max(-w / 2, ...open.filter((_, i) => d.leaves[i].k > 0).map((q) => q.max.x)), right = Math.min(w / 2, ...open.filter((_, i) => d.leaves[i].k < 0).map((q) => q.min.x)); assert.ok(right - left > 0.7, `${d.kind}: ${right - left} m to walk through`);
    for (let i = 0; i < 600; i++) doors.update(1 / 60, { x: d.place.x + 40, y: d.place.y, z: d.place.z }); assert.equal(d.open, 0); }
});
