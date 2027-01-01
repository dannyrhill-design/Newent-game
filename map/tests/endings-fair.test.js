import test from 'node:test';
import assert from 'node:assert/strict';
import { MIDWAY } from '../src/world/grounds.js';
import { SHOWS, open } from '../src/world/bustle.js';
import { CARS, GAZEBOS, LOOP, RIDES, STATION, VANS, car, carAt, rail } from '../src/world/new-fair.js';

const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('the ghost train runs on a ring: out of the left arch, past the platform, and in again by the right one', () => {
  let was = rail(0); for (let u = 0.1; u <= LOOP.long + 0.05; u += 0.1) { const q = rail(u); assert.ok(Math.abs(apart(q, was) - 0.1) < 0.01, `${u}`); assert.ok(Math.abs(Math.atan2(Math.sin(q.turn - was.turn), Math.cos(q.turn - was.turn))) < 0.03); was = q; }
  const out = rail(LOOP.back), back = rail(LOOP.back + 2 * LOOP.out + LOOP.bend); assert.ok(Math.abs(out.x) < 1e-9 && out.z === -LOOP.z); assert.ok(Math.abs(back.x) < 1e-9 && back.z === LOOP.z);
});

test('the cars keep to one timetable: each stops at the platform for as long, and none ever runs into another', () => {
  const place = (i, t) => rail(carAt(i, t).u), stands = new Set(); for (let t = STATION.still + 0.1; t < 130; t += 0.1) for (let i = 0; i < CARS.n; i++) { const c = carAt(i, t); if (c.since > 0.5) { stands.add(i); assert.ok(Math.abs(place(i, t).x + (STATION.s - STATION.stop)) < 1e-6 && place(i, t).z === -LOOP.z, `${i} ${t}`); } for (let j = 0; j < i; j++) assert.ok(apart(place(i, t), place(j, t)) > 3.1, `${i} ${j} ${t}`); }
  assert.equal(stands.size, CARS.n); for (let t = 0; t < STATION.still; t += 0.2) { assert.ok(Math.abs(place(0, t).x - (car(t) - STATION.s)) < 1e-6); for (let j = 1; j < CARS.n; j++) assert.ok(apart(place(0, t), place(j, t)) > 3.1, `${j} ${t}`); }
});

test('there is no roller coaster, there are three more rides on the ground, and nothing stands in anything else', () => {
  assert.ok(!('coaster' in RIDES)); for (const n of ['dodgems', 'waltzer', 'octopus', 'wheel', 'flyer', 'drop']) assert.ok(RIDES[n], n);
  const round = { wheel: 5, flyer: 9, drop: 4, waltzer: 10, octopus: 10.5, dodgems: 9 }, all = [...Object.entries(round).map(([n, r]) => [n, RIDES[n].s, RIDES[n].o, r]), ...VANS.map(([s, o]) => ['van', s, o, 1.6]), ...GAZEBOS.map(([s, o]) => ['gazebo', s, o, 1.6]), ...['band', 'show', 'juggler', 'eating'].map((n) => [n, SHOWS.modern[n].s, SHOWS.modern[n].o, SHOWS.modern[n].r])];
  for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { const [a, s, o, r] = all[i], [b, S, O, R] = all[j]; assert.ok(Math.hypot(s - S, o - O) > (r + R) * 0.85, `${a} ${s},${o} and ${b} ${S},${O}`); }
});

test('nobody stands in the way of the llamas, and there are some at both fairs', () => {
  for (const kind of ['old', 'modern']) { const { llamas, still } = SHOWS[kind]; assert.ok(llamas.reduce((n, l) => n + l.n, still.length) >= 10); for (const { way } of llamas) for (const [s, o] of way) assert.ok(!open(kind, s, o)); assert.ok(open(kind, 24, 5)); }
  const [x, z] = MIDWAY.at(33, -7), [s, o] = MIDWAY.take(x, z); assert.ok(Math.abs(s - 33) < 1e-9 && Math.abs(o + 7) < 1e-9);
});
