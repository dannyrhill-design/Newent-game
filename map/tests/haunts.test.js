import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUNDS, groundAt, grounded } from '../src/world/grounds.js';
import { LINE, railY, under } from '../src/world/line.js';
import { STATION } from '../src/world/station.js';
import { Carousel, GhostTrain, Owls, Scarecrows, TRAIN, TWIST, HALT } from '../src/world/haunts.js';
import { Physics } from '../src/world/physics.js';
import { Terrain } from '../src/world/terrain.js';
import { planGrounds } from '../src/world/grounds.js';
import { past } from '../src/world/area.js';
import fs from 'node:fs';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url)))), physics = new Physics(terrain), plan = planGrounds(terrain, physics);
const eye = (x, z, yaw = 0) => ({ x, z, y: terrain.height(x, z) + 1.66, yaw, half: 0.86 }), towards = (from, to) => Math.atan2(-(to.x - from.x), -(to.z - from.z));

test('each place is inside the glass, and what stands in it stands in it', () => {
  for (const [k, g] of Object.entries(GROUNDS)) { if (k !== 'halt') for (const p of g.bounds) assert.ok(past(...p) < -3, `${g.name} at ${p}`); assert.ok(plan.items.filter((i) => i.ground === k).length >= 5, g.name); assert.equal(groundAt(...g.at), k); }
  for (const i of plan.items) if (!i.stray) assert.equal(groundAt(i.x, i.z), i.ground, `${i.name} at ${i.x.toFixed()},${i.z.toFixed()}`);
});

test('nothing in them stands in a road, on a path or in anything else', () => {
  for (const i of plan.items) { if (i.solid !== 'box') continue; for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const x = i.x + i.fz * i.hx * u + i.fx * i.hz * v, z = i.z - i.fx * i.hx * u + i.fz * i.hz * v; assert.ok(terrain.offWays(x, z, 0.3, 0.2), `${i.name} at ${x.toFixed(1)},${z.toFixed(1)}`); } }
  for (const a of plan.items) for (const b of plan.items) if (a !== b && !a.lift && !b.lift && b.name !== 'roost' && a.name !== 'roost' && a.ground !== 'halt' && Math.hypot(a.x - b.x, a.z - b.z) < Math.min(a.hx, a.hz) + Math.min(b.hx, b.hz)) assert.fail(`${a.name} and ${b.name} at ${a.x.toFixed(1)},${a.z.toFixed(1)}`);
});

test('the carousel keeps turning by itself, and sometimes the other way', { skip: !GROUNDS.fayre }, () => {
  const c = new Carousel(grounded('carousel')[0]); let on = 0, back = 0; for (let i = 0; i < 60 * 400; i++) { const was = c.angle; c.update(1 / 60); if (c.angle > was) on++; else if (c.angle < was) back++; assert.ok(Math.abs(c.ride(3)) < 0.21); }
  assert.ok(on > back * 1.8 && back > 600, `${on} on, ${back} back`);
});

test('owls keep their eyes on you, and no head turns further than an owl can turn it', { skip: !GROUNDS.mews }, () => {
  const owls = new Owls(plan.items, terrain); assert.ok(owls.list.length >= 8); const o = owls.list[2];
  for (let a = 0; a < 12.6; a += 0.01) { const p = eye(o.x + Math.sin(a) * 9, o.z + Math.cos(a) * 9); owls.update(1 / 60, p); for (const q of owls.list) assert.ok(Math.abs(q.head) <= TWIST + 0.01); }
  let right = 0, n = 0; for (let a = 0; a < 6.28; a += 0.7) { const p = eye(o.x + Math.sin(a) * 7, o.z + Math.cos(a) * 7); for (let i = 0; i < 90; i++) owls.update(1 / 60, p); let off = a - o.yaw - o.head; off -= 6.2832 * Math.round(off / 6.2832); n++; if (Math.abs(off) < 0.12) right++; else assert.ok(Math.abs(Math.abs(o.head) - TWIST) < 0.05); }
  assert.ok(right >= n * 0.6, `${right} of ${n}`);
});

test('scarecrows never move while you can see them, and come nearer while you cannot', { skip: !GROUNDS.butts || !GROUNDS.crofts }, () => {
  const crew = new Scarecrows(plan.items, terrain, physics), o = crew.list[1], me = eye(o.x + 9, o.z - 9); me.yaw = towards(me, o);
  const spots = () => crew.list.map((q) => [q.x, q.z, q.yaw, q.pose].join()); let was = spots();
  for (let i = 0; i < 60 * 20; i++) { const seen = crew.list.map((q) => crew.seen(q, me)); crew.update(1 / 60, me); const now = spots(); seen.forEach((s, k) => { if (s) assert.equal(now[k], was[k]); }); was = now; }
  assert.ok(crew.seen(o, me) && o.at); const start = Math.hypot(o.x - me.x, o.z - me.z); me.yaw += Math.PI; for (let i = 0; i < 60 * 12; i++) crew.update(1 / 60, me);
  const end = Math.hypot(o.x - me.x, o.z - me.z); assert.ok(end < start - 6 && end > 1.5, `${start.toFixed(1)} m, then ${end.toFixed(1)} m`); assert.equal(o.pose, 'reaching');
  me.yaw = towards(me, o); const held = [o.x, o.z]; for (let i = 0; i < 600; i++) crew.update(1 / 60, me); assert.deepEqual([o.x, o.z], held);
  const gone = eye(o.x - 85, o.z + 5); gone.yaw = Math.PI / 2; for (let i = 0; i < 60 * 60; i++) crew.update(1 / 60, gone); assert.ok(crew.list.every((q) => Math.hypot(q.home.x - gone.x, q.home.z - gone.z) < 60 || (q.at && q.pose === 'hung')), 'all back on their poles');
});

test('a scarecrow behind a wall is out of sight, and one behind you never blocks the way', { skip: !GROUNDS.butts || !GROUNDS.crofts }, () => {
  const crew = new Scarecrows(plan.items, terrain, physics), o = crew.list[0], me = eye(o.x, o.z + 12, 0); assert.ok(crew.seen(o, me)); const wall = physics.addBox({ x: o.x, z: o.z + 6, hx: 5, hz: 0.2, y0: -9, y1: 9 }); assert.ok(!crew.seen(o, me)); physics.removeBox(wall);
  const p = { x: o.x + 0.2, z: o.z }; crew.push(p); assert.ok(Math.hypot(p.x - o.x, p.z - o.z) >= 0.599);
});

const spot = (x, y, z) => { const [u, v] = LINE.put(x, z); return { x: u, y, z: v }; };
test('the line goes once round the town, a few metres inside the glass, and passes under the fayre', () => {
  for (let z = 0; z < LINE.long; z += 5) { const [x, y] = LINE.put(1.5, z), [u, w] = LINE.take(x, y), [dx, dz] = LINE.turn(0, 1, z), [ex, ez] = LINE.way(z); assert.ok(Math.abs(u - 1.5) < 1e-6 && Math.abs(w - z) < 1e-6); assert.ok(Math.hypot(dx - ex, dz - ez) < 1e-9); if (!under(z)) assert.ok(past(x, y) < -8 && past(x, y) > -26, `${z}: ${past(x, y)}`); assert.ok(Math.abs(railY(z + 5) - railY(z)) < 0.36, `too steep at ${z}`); }
  let beneath = 0; for (let z = LINE.tunnel[0] + 4; z < LINE.tunnel[1] - 4; z += 2) { const [x, y] = LINE.put(0, z); assert.ok(terrain.height(x, y) - railY(z) > 4.5, `only ${(terrain.height(x, y) - railY(z)).toFixed(1)} m of ground at ${z}`); if (groundAt(x, y) === 'fayre') beneath++; } assert.ok(beneath > 20, `${beneath}`);
  assert.equal(grounded('tunnel-mouth').length, 2);
});

test('the train goes round and round and never stops, with a bell at the station and a whistle on the way', () => {
  const t = new GhostTrain(); let bell = 0, whistle = 0, slow = 0; t.onDue = () => bell++; t.onCall = () => whistle++; for (let i = 0; i < 60 * 500; i++) { const was = t.at; t.update(1 / 60, null); if (Math.abs(LINE.ahead(was, t.at) - TRAIN.speed / 60) > 1e-6) slow++; assert.ok(!t.waiting); } assert.equal(t.laps, 3); assert.equal(slow, 0); assert.ok(bell >= 3 && whistle >= 12, `${bell} ${whistle}`);
  const hit = new GhostTrain(); let through = 0; hit.onThrough = () => through++; for (let i = 0; i < 60 * 330; i++) hit.update(1 / 60, spot(0, railY(300) + 1.6, 300)); assert.equal(through, 2);
  const beside = new GhostTrain(); let near = 0; beside.onNear = () => near++; beside.onThrough = () => assert.fail('it went through somebody on the platform'); for (let i = 0; i < 60 * 330; i++) beside.update(1 / 60, spot(LINE.platform.x, plan.platform.y + 1.6, 120)); assert.ok(near >= 2);
});

test('called from anywhere, it comes to the one station within a minute and a half and stands at the platform', () => {
  for (let k = 0; k < 12; k++) { const t = new GhostTrain(k); t.at = (LINE.long * k) / 12; t.call(); let s = 0; while (!t.waiting && s < 200) { t.update(0.05, null); s += 0.05; } assert.ok(s < 95, `${s} seconds`); assert.equal(t.at, HALT); } assert.ok(HALT < LINE.platform.z1 && HALT - TRAIN.long > LINE.platform.z0 - 1);
});

test('you can walk up onto the platform and off the other end, and across the line', () => {
  const walk = (x, z0, z1) => { const q = spot(x, 0, z0), dir = Math.sign(z1 - z0), at = () => LINE.take(q.x, q.z)[1]; q.y = terrain.height(q.x, q.z); let top = -9; for (let i = 0; i < 6000 && (z1 - at()) * dir > 0; i++) { const [px, pz] = LINE.take(q.x, q.z), [u, v] = LINE.turn(Math.max(-1, Math.min(1, x - px)), dir, pz); q.x += 0.03 * u; q.z += 0.03 * v; physics.resolve(q); q.y = physics.ground(q.x, q.z, q.y); top = Math.max(top, q.y); } return { y: q.y, z: at(), top }; };
  const p = plan.platform; for (const [a, b] of [[p.z0 - 6, p.z1 + 6], [p.z1 + 6, p.z0 - 6]]) { const w = walk(p.x + p.deep / 2 - 0.8, a, b); assert.ok(Math.abs(w.z - b) < 0.1 && Math.abs(w.top - p.y) < 0.02, JSON.stringify(w)); assert.ok(w.y < p.y - 0.5); }
  for (const s of STATION.solids) assert.ok(s.x + s.wide / 2 < STATION.front - 1.2, 'room to walk past it');
  for (const z of [30, 157, 300, 380, 500, 1100, 1222, 1400]) for (const side of [1, -1]) { const q = spot(3 * side, 0, z); q.y = physics.ground(q.x, q.z); const [u, v] = LINE.turn(-side, 0, z); for (let i = 0; i < 220; i++) { q.x += 0.03 * u; q.z += 0.03 * v; physics.resolve(q); q.y = physics.ground(q.x, q.z, q.y); } assert.ok(LINE.take(q.x, q.z)[0] * side < -2, `stopped on the line at ${z}`); }
});
