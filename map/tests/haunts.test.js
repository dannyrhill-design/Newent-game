import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUNDS, LINE, groundAt, grounded, railY } from '../src/world/grounds.js';
import { Carousel, GhostTrain, Owls, Scarecrows, TRAIN, TWIST } from '../src/world/haunts.js';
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

test('the train passes when you are near the line, never stops, and never stands where it can be found', { skip: !GROUNDS.halt }, () => {
  const t = new GhostTrain(), spot = (x, y, z) => { const [u, v] = LINE.put(x, z); return { x: u, y, z: v }; }, me = spot(LINE.platform.x, 2, 90); let slow = 0, ran = 0, longest = 0; const due = []; t.onDue = () => due.push(1);
  for (let i = 0; i < 60 * 400; i++) { const was = t.at, on = t.running; t.update(1 / 60, me); if (on && t.running) { ran++; if (Math.abs(t.at - was - TRAIN.speed / 60) > 1e-9) slow++; } longest = Math.max(longest, t.at); }
  assert.ok(t.runs >= 4 && slow === 0 && due.length >= t.runs, `${t.runs} trains`); assert.ok(ran / 60 < t.runs * 28); assert.ok(longest > LINE.z1 + TRAIN.long - 1); assert.equal(t.chill, 0);
  const none = new GhostTrain(); for (let i = 0; i < 60 * 200; i++) none.update(1 / 60, { x: 200, y: 1, z: -300 }); assert.equal(none.runs, 0);
  const hit = new GhostTrain(); let through = 0; hit.onThrough = () => through++; for (let i = 0; i < 60 * 60; i++) hit.update(1 / 60, spot(LINE.x, railY(60) + 1.6, 60)); assert.equal(through, hit.runs); assert.ok(through >= 1);
});

test('you can walk up onto the platform and off the other end, and across the line', { skip: !GROUNDS.halt }, () => {
  const p = plan.platform; const walk = (x, z0, z1) => { const [X, Z] = LINE.put(x, z0), q = { x: X, z: Z, y: terrain.height(X, Z) }, dir = Math.sign(z1 - z0), [u, v] = LINE.turn(0, dir), at = () => LINE.take(q.x, q.z)[1]; let top = -9; for (let i = 0; i < 6000 && (z1 - at()) * dir > 0; i++) { q.x += 0.03 * u; q.z += 0.03 * v; physics.resolve(q); q.y = physics.ground(q.x, q.z, q.y); top = Math.max(top, q.y); } return { y: q.y, z: at(), top }; };
  const a = walk(p.x - 0.4, p.z0 - 6, p.z1 + 6); assert.ok(a.z >= p.z1 + 5.9 && Math.abs(a.top - p.y) < 0.02, JSON.stringify(a)); assert.ok(a.y < p.y - 0.5);
  const [X, Z] = LINE.put(LINE.x + 5, 136), [u, v] = LINE.turn(-1, 0), q = { x: X, z: Z, y: terrain.height(X, Z) }; for (let i = 0; i < 400; i++) { q.x += 0.03 * u; q.z += 0.03 * v; physics.resolve(q); q.y = physics.ground(q.x, q.z, q.y); } assert.ok(LINE.take(q.x, q.z)[0] < LINE.x - 5, `stopped at ${q.x},${q.z}`);
});
