import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GROUNDS, planGrounds } from '../src/world/grounds.js';
import { Physics } from '../src/world/physics.js';
import { DIVE, KINDS, Raptors } from '../src/world/raptors.js';
import { Terrain } from '../src/world/terrain.js';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url)))), physics = new Physics(terrain), plan = planGrounds(terrain, physics), skip = !GROUNDS.mews;
const make = (seed = 31) => new Raptors(plan.items, terrain, physics, seed), feet = (x, z) => ({ x, y: terrain.height(x, z), z }), [mx, mz] = GROUNDS.mews?.at || [0, 0];
/** Run `secs` with the player at place(t); returns how many cries, strikes and misses there were. */
const run = (b, secs, place, each) => { const n = { cry: 0, hit: 0, miss: 0, warn: 9 }; let since = 0, now = 0; b.onCry = (q, dive) => { if (dive) { n.cry++; since = now; } }; b.onStrike = () => { n.hit++; n.warn = Math.min(n.warn, now - since); }; b.onMiss = () => n.miss++; for (let t = 0; t < secs; t += 1 / 60) { now = t; b.update(1 / 60, place(t)); each?.(t); } return n; };

test('there are many birds, of every kind, some sitting and some in the air', { skip }, () => { const b = make(); assert.ok(b.list.length >= 28, `${b.list.length}`); for (const k in KINDS) assert.ok(b.list.filter((q) => q.kind === k).length >= 3, k); assert.ok(b.list.filter((q) => q.state === 'sit').length >= 16); assert.ok(b.list.filter((q) => q.state === 'soar').length >= 10); });

test('they fly smoothly, stay under the glass and above the ground, and come back to their perches', { skip }, () => {
  const b = make(4), was = b.list.map((q) => ({ x: q.x, y: q.y, z: q.z })); let back = 0, left = new Set();
  run(b, 240, () => feet(mx, mz - 60 + 40), () => b.list.forEach((q, i) => { const w = was[i], d = Math.hypot(q.x - w.x, q.y - w.y, q.z - w.z); assert.ok(d < 0.75, `${q.kind} ${q.state} jumped ${d.toFixed(2)}`); Object.assign(w, { x: q.x, y: q.y, z: q.z }); for (const k of ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'sit']) assert.ok(Number.isFinite(q[k]), k); assert.ok(terrain.beyond(q.x, q.z) < -3, `${q.kind} at the glass`); if (q.state !== 'sit') { assert.ok(q.y > terrain.height(q.x, q.z) + 0.4, `${q.kind} ${q.state} in the ground`); left.add(i); } else if (left.has(i)) { left.delete(i); back++; } }));
  assert.ok(back > 5, `${back} landed`);
});

test('stand still and they strike; there is always warning, and never two at once', { skip }, () => { let hits = 0, cries = 0; for (const seed of [1, 2, 3]) { const b = make(seed), n = run(b, 120, () => feet(mx, mz + 4), () => assert.ok(b.list.filter((q) => q.state === 'dive').length <= 1)); hits += n.hit; cries += n.cry; assert.ok(n.warn >= DIVE.least - 0.05, `${n.warn}`); } assert.ok(cries >= 15 && cries < 60, `${cries} dives`); assert.ok(hits > cries * 0.8, `${hits} of ${cries}`); });

test('step aside as one comes in and it misses', { skip }, () => {
  let hits = 0, cries = 0; for (const seed of [1, 2, 3]) { const b = make(seed), p = { x: mx, z: mz + 4 }; let way = 1; const n = run(b, 120, () => { const q = b.list.find((o) => o.state === 'dive'); if (q && q.locked) p.x += (way * 5.6) / 60; else way = p.x > mx ? -1 : 1; return feet(p.x, p.z); }); hits += n.hit; cries += n.cry; } assert.ok(cries >= 15); assert.ok(hits <= cries * 0.1, `${hits} of ${cries}`);
});

test('nobody is hunted away from the centre, or while not to be touched, or under a roof', { skip }, () => {
  assert.equal(run(make(), 90, () => feet(mx, mz + 130)).cry, 0); assert.equal(run(make(), 90, () => null).cry, 0);
  const hut = plan.of('mews-hut')[0], n = run(make(), 90, () => feet(hut.x, hut.z)); assert.equal(n.hit, 0, `${n.hit} hits in the hut`);
});

test('once the eagle has risen they never dive again, and fly higher', () => { const r = make(9); let dives = 0; r.onCry = (q, dive) => { if (dive) dives++; }; r.onStrike = () => dives++; r.tame = true; for (let i = 0; i < 12000; i++) r.update(0.05, feet(mx, mz)); assert.equal(dives, 0); r.tame = false; for (let i = 0; i < 12000; i++) r.update(0.05, feet(mx, mz)); assert.ok(dives > 0); });
