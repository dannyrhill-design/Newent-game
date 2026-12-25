// The big top: when it comes up, how it is walked into, and the last scene that follows.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { town as layTown } from '../src/world/town.js';
import { GREEN, GROUNDS, MIDWAY, groundAt } from '../src/world/grounds.js';
import { past } from '../src/world/area.js';
import { ROOM } from '../src/world/ending.js';
import { Way } from '../src/world/way.js';
import { TIMES, flight, through } from '../src/world/fair-finale.js';
import { light } from '../src/world/finale.js';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url)))), physics = new Physics(terrain), town = layTown(terrain.data, terrain, physics), room = { x: 100, z: -240 };
const make = (open = true) => { const s = { open, log: [] }, w = (s.way = new Way({ at: { ...GREEN, y: 0 }, room, due: () => s.open, near: 'near', far: 'far' })); for (const k of ['onRise', 'onEnter', 'onLight', 'onLeave']) w[k] = (v) => { s.log.push(k); s.last = v; }; w.onSay = (t) => s.log.push(t); return s; };
const run = (w, t, at, free = true) => { for (let i = 0; i < t; i += 0.05) { w.update(0.05, at, free); if (at) w.push(at); } }, on = (side, fore) => ({ x: GREEN.x + GREEN.fz * side + GREEN.fx * fore, z: GREEN.z - GREEN.fx * side + GREEN.fz * fore });

test('the green is level, inside the glass and the fayre, and nothing stands on it', () => {
  const y = terrain.height(GREEN.x, GREEN.z); for (let a = 0; a < 6.28; a += 0.2) for (const r of [2, 5, GREEN.r]) { const x = GREEN.x + Math.cos(a) * r, z = GREEN.z + Math.sin(a) * r; assert.ok(Math.abs(terrain.height(x, z) - y) < 0.12, `${r} m out: ${(terrain.height(x, z) - y).toFixed(2)}`); assert.ok(!physics.blocked(x, z, 0.3)); assert.equal(groundAt(x, z), 'fayre'); assert.ok(past(x, z) < -10); }
  for (const f of town.finds) assert.ok(Math.hypot(f.x - GREEN.x, f.z - GREEN.z) > GREEN.clear, f.id); assert.ok(town.grounds.items.every((i) => Math.hypot(i.x - GREEN.x, i.z - GREEN.z) > GREEN.clear + 1 || i.name === 'bunting')); assert.ok(GROUNDS.fayre);
});

test('it is not there until its ending is open and you come to the fair', () => {
  const s = make(false), { way } = s, near = on(0, 30), far = on(0, 200); run(way, 30, near); assert.deepEqual([way.state, s.log.length], ['sleep', 0]); s.open = true; run(way, 30, far); assert.equal(way.state, 'sleep'); assert.deepEqual(s.log, ['far']);
  run(way, 1, near, false); assert.equal(way.state, 'sleep', 'not while something has the screen'); run(way, way.rise + 0.5, near); assert.equal(way.state, 'up'); assert.equal(way.lift, 1); assert.deepEqual(s.log, ['far', 'onRise', 'near']); run(way, 40, near); run(way, 40, far); assert.equal(s.log.length, 3, 'each said once');
});

test('nobody gets through its sides, and walking into its mouth leads to the Red Room, the light, and out again', () => {
  const { way, log, ...s } = make(); run(way, way.rise + 0.2, on(0, 30)); for (let a = 0.35; a < 5.9; a += 0.2) { const p = on(Math.sin(a) * 4, Math.cos(a) * 4); way.push(p); assert.ok(Math.hypot(p.x - GREEN.x, p.z - GREEN.z) >= GREEN.r, `at ${a}`); } assert.equal(way.state, 'up');
  const me = on(0.3, 13); for (let i = 0; i < 200 && !way.inRoom; i++) { me.x -= GREEN.fx * 0.1; me.z -= GREEN.fz * 0.1; way.push(me); way.update(0.05, me); } assert.equal(way.state, 'room'); assert.ok(log.includes('onEnter')); assert.ok(!way.calling);
  run(way, 2, { x: room.x, z: room.z + 5 }); assert.ok(!log.includes('onLight')); run(way, 0.5, { x: room.x + 0.2, z: room.z }); assert.equal(log.filter((l) => l === 'onLight').length, 1); run(way, 2, { x: room.x, z: room.z + ROOM.size / 2 }); assert.equal(way.state, 'up'); assert.ok(log.includes('onLeave'));
  const out = way.before(); run(way, 3, { ...out }); assert.equal(way.state, 'up', 'and you are not taken straight back in'); assert.ok(!physics.blocked(out.x, out.z, 0.3));
});

test('it goes down again if another ending opens, but not while you are inside', () => {
  const s = make(), { way } = s; run(way, way.rise + 0.2, on(0, 30)); s.open = false; run(way, way.rise, on(0, 30)); assert.deepEqual([way.state, way.lift], ['sleep', 0]); s.open = true; run(way, way.rise + 0.2, on(0, 30)); run(way, 1.2, on(0, 9)); assert.ok(way.inRoom); s.open = false; run(way, 20, { x: room.x, z: room.z + 5 }); assert.ok(way.inRoom);
});

test('the view starts on the green, passes over the arch, and rises without a jerk with the fair in front of it', () => {
  const [hx, hz] = MIDWAY.at(38, 0), turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (const calm of [false, true]) {
    let last = flight(0, 0, calm); assert.ok(Math.hypot(last.x - GREEN.x, last.z - GREEN.z) < 11 && last.y < 2); const arch = MIDWAY.at(67, 0);
    for (let t = 0.1; t < 200; t += 0.1) { const q = flight(t, 0, calm); assert.ok(Object.values(q).every(Number.isFinite)); assert.ok(Math.hypot(q.x - last.x, q.y - last.y, q.z - last.z) < 0.5, `a jump at ${t}`); assert.ok(turn(q.yaw, last.yaw) < 0.03, `spinning at ${t}`); if (Math.hypot(q.x - arch[0], q.z - arch[1]) < 4) assert.ok(q.y > 5, 'clear of the arch'); if (Math.hypot(q.x - GREEN.x, q.z - GREEN.z) < 4.4) assert.ok(q.y > 7.5, `into the maypole at ${t}`); if (t > 30) assert.ok(turn(q.yaw, Math.atan2(q.x - hx, q.z - hz)) < 0.45, `looking away at ${t}`); last = q; }
    assert.ok(last.y > 60);
  }
  assert.equal(light(TIMES.rise, TIMES).day, 1); assert.equal(light(TIMES.words, TIMES).night, 1); assert.ok(TIMES.words - TIMES.first >= 18); const k = through([[0, 1], [1, 2], [2, 2], [3, 5]], 1.5)[0]; assert.ok(Math.abs(k - 2) < 1e-9);
});
