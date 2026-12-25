import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { town as layTown } from '../src/world/town.js';
import { Quest } from '../src/quest.js';
import { Purse } from '../src/purse.js';
import { Beast, network } from '../src/world/beast.js';
import { Deep } from '../src/world/deep.js';
import { PUZZLES } from '../src/world/lobbies.js';
import { CALL, DOOR, Ending, FERRY, RISE, ROOM, journeys, places, roomSolids } from '../src/world/ending.js';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url)))), physics = new Physics(terrain), town = layTown(terrain.data, terrain, physics), lake = terrain.lake, ids = PUZZLES.map((p) => p.id);
const memory = (o = null) => ({ read: () => o, write: (v) => { o = v; } }), spots = network(town.trails, (x, z) => town.stroll(x, z)), where = places(lake, town.decks);
const make = ({ solved = ids, coins = 1, risen = false } = {}) => {
  const quest = new Quest(ids, memory({ open: true, solved, risen })), purse = new Purse(memory({ tokens: 0, coins })), beast = new Beast({ spots, physics, terrain }), ending = new Ending({ lake, decks: town.decks, quest, purse, beast }), log = []; ending.onSay = (t) => log.push(t);
  for (const k of ['onRise', 'onBell', 'onRing', 'onLeaves', 'onEnter', 'onLeave', 'onLight']) ending[k] = (v) => log.push(v === undefined ? k : `${k} ${v}`); return { quest, purse, beast, ending, log };
};
const bank = { x: where.shore.x, y: where.y, z: where.shore.z }, run = (e, s, at = bank, each) => { for (let t = 0; t < s; t += 0.05) { e.update(0.05, at); e.boat && each?.(e.boat); } }, until = (e, state, at = bank, each) => { for (let t = 0; t < 90 && e.state !== state; t += 0.05) { e.update(0.05, at); e.boat && each?.(e.boat); } assert.equal(e.state, state); };

test('the door stands in the middle of the lake, over deep water and clear of what floats there, and the bell on the nearest jetty', () => {
  const xs = lake.pts.map((p) => p[0]), zs = lake.pts.map((p) => p[1]), { door, bell, dock } = where; assert.ok(lake.signed(door.x, door.z) < -9); assert.ok(Math.abs(door.x - (Math.min(...xs) + Math.max(...xs)) / 2) < (Math.max(...xs) - Math.min(...xs)) * 0.25 && Math.abs(door.z - (Math.min(...zs) + Math.max(...zs)) / 2) < (Math.max(...zs) - Math.min(...zs)) * 0.3);
  assert.ok(Math.abs(physics.ground(bell.x, bell.z) - bell.y) < 0.01, 'the bell stands on the boards'); assert.ok(lake.y - terrain.height(dock.x, dock.z) > 0.35, 'the ferry floats at the jetty'); assert.ok(lake.y - terrain.height(door.x, door.z) > 1.5);
});

test('the ferry never runs aground, into the door, or round in a snatch', () => {
  const ways = journeys(where), { door } = where;
  for (const [name, w] of Object.entries(ways)) {
    let last = null; assert.ok(w.length > 2 && w.length < 45, `${name}: ${w.length}`);
    for (let t = 0; t <= w.length; t += 0.1) {
      const p = w.at(t), f = [Math.sin(p.yaw), Math.cos(p.yaw)]; assert.ok(Object.values(p).every(Number.isFinite), name);
      for (const e of [-1, -0.5, 0, 0.5, 1]) { const x = p.x + f[0] * e * FERRY.bow, z = p.z + f[1] * e * FERRY.bow; assert.ok(lake.y - terrain.height(x, z) > 0.28, `${name} ${t.toFixed(1)} s: ${(lake.y - terrain.height(x, z)).toFixed(2)} m of water`); const dx = x - door.x, dz = z - door.z, along = dx * Math.sin(door.yaw) + dz * Math.cos(door.yaw), off = Math.abs(dx * Math.cos(door.yaw) - dz * Math.sin(door.yaw)); assert.ok(Math.abs(along) > 0.9 || off < 1, `${name}: hits the door frame`); }
      if (last) { assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 0.24, `${name}: jumps at ${t}`); assert.ok(Math.abs(Math.atan2(Math.sin(p.yaw - last.yaw), Math.cos(p.yaw - last.yaw))) < 0.07, `${name}: spins at ${t}`); } last = p;
    }
  }
});

test('nothing happens until all five are solved; then the door rises when you come to the lake, and stays', () => {
  const early = make({ solved: ids.slice(1) }); run(early.ending, 30); assert.equal(early.ending.state, 'sleep'); early.quest.solve(ids[0]); run(early.ending, 1, { x: 400, y: 0, z: 0 }); assert.equal(early.ending.state, 'sleep'); early.ending.update(0.05, bank, false); assert.equal(early.ending.state, 'sleep', 'not while something has the screen');
  run(early.ending, RISE + 2); assert.equal(early.ending.state, 'away'); assert.deepEqual([early.ending.lift, early.ending.show, early.quest.risen], [1, 1, true]); assert.deepEqual(early.log, ['onRise', 'onBell']); assert.ok(DOOR.tall > 8);
  const later = make({ risen: true }); assert.deepEqual([later.ending.state, later.ending.lift], ['away', 1]); later.quest.forget(); later.ending.reset(); assert.deepEqual([later.ending.state, later.ending.lift, later.ending.show], ['sleep', 0, 0]);
});

test('ring, board, ask with a coin, and through the door to the Red Room; and back again', () => {
  const { ending: e, beast, purse, log } = make({ risen: true }); assert.ok(!e.board()); assert.ok(e.ring()); assert.ok(!e.ring()); until(e, 'waiting', bank, () => assert.ok(beast.aboard)); run(e, 0.1); beast.update(0.05, null); assert.equal(beast.doing, 'ferry'); assert.ok(Math.hypot(beast.pos.x - where.dock.x, beast.pos.z - where.dock.z) < 3);
  assert.ok(!e.ask(), 'you have to be aboard'); assert.ok(e.board()); assert.ok(e.ask()); let furthest = 0; until(e, 'room', bank, (b) => { furthest = Math.max(furthest, Math.hypot(b.x - where.dock.x, b.z - where.dock.z)); }); assert.ok(furthest > 15); assert.equal(purse.coins, 1, 'the coin is kept'); assert.equal(e.boat, null); assert.equal(beast.aboard, null); assert.ok(log.includes('onEnter'));
  const { door } = e.at; run(e, 2, { x: door.x, y: ROOM.up, z: door.z + 5 }); assert.equal(e.veil, 0); run(e, 1, { x: door.x + 0.3, y: ROOM.up, z: door.z }); assert.equal(log.filter((l) => l === 'onLight').length, 1);
  run(e, 1.2, { x: door.x, y: ROOM.up, z: door.z + ROOM.size / 2 }); assert.equal(e.state, 'back'); assert.ok(e.aboard); until(e, 'waiting'); assert.ok(e.ashore()); assert.ok(!e.ashore());
});

test('without a gold coin he does not go; and he goes home by himself if you walk off', () => {
  const { ending: e, beast, log } = make({ risen: true, coins: 0 }); e.ring(); until(e, 'waiting'); e.board(); assert.ok(!e.ask()); assert.match(log.at(-1), /gold coin/); e.update(0.05, bank); assert.equal(beast.aboard.doing, 'ask'); run(e, 5); assert.equal(e.state, 'waiting'); assert.equal(beast.aboard.doing, 'ferry');
  run(e, 20, { x: 400, y: 0, z: 0 }); assert.equal(e.state, 'waiting', 'not with you aboard'); e.ashore(); until(e, 'going', { x: 400, y: 0, z: 0 }); until(e, 'away', { x: 400, y: 0, z: 0 }); assert.equal(e.boat, null); assert.equal(beast.aboard, null); assert.ok(lake.signed(beast.pos.x, beast.pos.z) > -0.5, 'he is ashore'); assert.ok(e.ring(), 'and can be called again');
});

test('the Red Room has walls all round, and the tentacle keeps clear of the ferry', () => {
  roomSolids(physics, where); const { door } = where, inside = (x, z) => { const p = { x: door.x + x, y: ROOM.up, z: door.z + z }; physics.resolve(p); return Math.hypot(p.x - door.x - x, p.z - door.z - z) < 0.01; }, k = ROOM.size / 2; assert.equal(physics.ground(door.x, door.z, ROOM.up + 1), ROOM.up); assert.equal(physics.roomAt(door.x, ROOM.up + 1.6, door.z).name, ROOM.name); assert.ok(physics.ground(door.x, door.z) < 0);
  assert.ok(inside(0, 0) && inside(0, k - 0.1)); for (const [x, z] of [[k, 0], [-k, 0], [0, -k], [3, k]]) assert.ok(!inside(x, z));
  const deep = new Deep(lake); deep.clear = [{ x: door.x, z: door.z, r: 18 }]; let n = 0; for (let i = 0; i < 40; i++) { const p = deep.place(bank, i, 15, 60); if (!p) continue; n++; assert.ok(Math.hypot(p.x - door.x, p.z - door.z) >= 18); } assert.ok(n > 5, 'there is still room for it');
});

test('the bell calls until it is rung: on the map from the fifth puzzle, by its strokes, and once each in words', () => {
  const few = make({ solved: ids.slice(1) }); run(few.ending, 30); assert.ok(!few.ending.calling); assert.deepEqual(few.log, []);
  const { ending: e, quest, log } = make({ risen: true }), far = { x: e.at.bell.x + 150, y: 0, z: e.at.bell.z }, by = { ...e.at.shore, y: 0 }, tolls = []; e.onToll = (d) => tolls.push(d); assert.ok(e.calling);
  run(e, 40, far); assert.ok(tolls.length >= 5 && tolls.length <= 6, `${tolls.length} strokes in 40 s`); assert.ok(tolls.every((d) => Math.abs(d - 150) < 1e-6 && d < CALL.heard)); assert.equal(log.filter((t) => /gold bell on your map/.test(t)).length, 1);
  run(e, 20, by); run(e, 10, far); run(e, 10, by); assert.equal(log.filter((t) => /end of the jetty/.test(t)).length, 1); assert.equal(log.length, 2);
  const n = tolls.length; e.ring(); assert.ok(!e.calling); run(e, 20, by); assert.equal(tolls.length, n, 'it is quiet while the ferry comes');
  quest.save(); e.reset(); assert.ok(!e.calling); run(e, 30, by); assert.equal(tolls.length, n, 'and once Newent is saved');
});

test('the door goes down again if another ending opens instead, but a crossing already begun is finished', () => {
  const { ending: e } = make({ risen: true }); let mine = true; e.due = () => mine; run(e, 1); assert.equal(e.lift, 1); mine = false; run(e, 0.2); assert.equal(e.state, 'sinking'); assert.ok(!e.calling && !e.ring()); run(e, RISE); assert.deepEqual([e.state, e.lift, e.show], ['sleep', 0, 0]); run(e, 20); assert.equal(e.state, 'sleep');
  const late = make({ risen: true }).ending; late.ring(); until(late, 'waiting'); late.board(); late.ask(); late.due = () => false; until(late, 'room'); assert.equal(late.state, 'room');
});
