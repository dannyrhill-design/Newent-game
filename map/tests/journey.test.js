// The ending on the last train: the bell, the train that comes, the door, the seat, and the lap seen from the air.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FILM, MARKS } from '../src/fx/journey.js';
import { COMES, Journey, TIMES, drone, gone, spot } from '../src/world/journey.js';
import { GhostTrain, HALT } from '../src/world/haunts.js';
import fs from 'node:fs';
import { TIMES as FAIR, doors, flight } from '../src/world/new-fair.js';
import { LINE, railY } from '../src/world/line.js';

const make = () => { let due = false; const train = new GhostTrain(), told = [], j = new Journey({ train, due: () => due }); for (const e of ['Rise', 'Near', 'Ring', 'Stopped', 'Door', 'Shut', 'Away']) j[`on${e}`] = () => told.push(e); const you = spot('step'), step = (s, until = () => false) => { for (let t = 0; t < s && !until(); t += 0.05) { train.update(0.05, you); j.update(0.05, you); } }; return { j, train, told, you, step, due: (v) => { due = v; } }; };

test('nothing is there until the ending is open, and it goes again if it is not', () => { const { j, step, due, told } = make(); step(5); assert.ok(!j.up); due(true); step(1); assert.ok(j.rings); due(false); step(1); assert.ok(!j.up); assert.deepEqual(told, ['Rise', 'Near']); });

test('ring, and the train comes in slowly and stops; the door opens, you sit down, and it shuts', () => {
  const { j, train, told, you, step, due } = make(); due(true); step(1); j.board(you, 0); assert.equal(j.state, 'waiting', 'no way in without a train'); j.ring(); let last = null, top = 0; const near = [];
  for (let t = 0; t < 200 && j.state === 'called'; t += 0.05) { step(0.05); const togo = train.togo(HALT); if (togo < 40) near.push(train.speed); if (last !== null) top = Math.max(top, train.speed); last = togo; }
  assert.equal(j.state, 'stopped'); assert.ok(near.at(-1) < 1, 'it is slow at the last'); for (let i = 1; i < near.length; i++) assert.ok(near[i] <= near[i - 1] + 0.15, 'and does not jerk'); assert.ok(Math.abs(train.at - HALT) < 0.6); assert.ok(COMES > 100);
  step(6); assert.ok(j.open); assert.equal(j.door, 1); j.board(you, 0); let was = { ...you }; for (let t = 0; t < 12 && j.state !== 'gone'; t += 0.05) { const q = j.seat(0); assert.ok(Math.hypot(q.x - was.x, q.y - was.y, q.z - was.z) < 0.35, 'no jump'); was = q; step(0.05); } assert.equal(j.state, 'gone'); assert.equal(j.door, 0); assert.ok(j.indoors);
  assert.deepEqual(told, ['Rise', 'Near', 'Ring', 'Stopped', 'Door', 'Shut', 'Away']); j.reset(); assert.ok(!j.up);
});

test('the lap ends in the tunnel, with the camera above the ground and inside the glass', () => {
  assert.ok(Math.abs(HALT + gone(TIMES.tunnel) - LINE.tunnel[0]) < 1); for (let t = 0; t < TIMES.black; t += 0.25) { const c = drone(t); assert.ok(c.y > railY(c.at) + 0.8, `${t}`); assert.ok([c.x, c.y, c.z, c.yaw, c.pitch].every(Number.isFinite)); }
  assert.equal(FILM, 'train-journey'); assert.ok(MARKS);
});

test('out through the doors and away over the new fair without a jump, and always above the ground of the station', () => {
  assert.equal(doors(0), 0); assert.ok(doors(3) > 0.99); let was = flight(0, 0, true); for (let t = 0.05; t < 90; t += 0.05) { const q = flight(t, 0, true), turn = Math.abs(Math.atan2(Math.sin(q.yaw - was.yaw), Math.cos(q.yaw - was.yaw))); assert.ok(Math.hypot(q.x - was.x, q.y - was.y, q.z - was.z) < 0.5 && turn < 0.09, `${t}`); assert.ok(q.y > 1.8); was = q; } assert.ok(FAIR.dance < FAIR.rise && FAIR.rise < FAIR.high && FAIR.high < FAIR.words);
});

test('the music of the other endings goes by their own time: only the last train has a time since the doors', () => {
  const read = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'); assert.match(read('main.js'), /music\.update\(ascent\.since \?\? t\)/); assert.match(read('fx/journey.js'), /get since\(\)/); for (const f of ['finale', 'fair-finale', 'bird-ride', 'revival', 'new-fair']) assert.doesNotMatch(read(`fx/${f}.js`), /this\.since\b|get since/, f);
});
