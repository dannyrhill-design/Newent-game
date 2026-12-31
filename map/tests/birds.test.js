import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALOFT, CALL, Course, EAGLE, FLOCK, RIDE, RISE, Roost, SEAT, SKY, TIMES, soar, wing } from '../src/world/birds.js';
import { CIRCLE } from '../src/world/arrange.js';
import { GhostTrain, HALT } from '../src/world/haunts.js';
import { railY } from '../src/world/line.js';
import { Terrain } from '../src/world/terrain.js';
import { plan } from '../src/fx/show-music.js';

const survey = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url))), terrain = new Terrain(survey), height = (x, z) => terrain.height(x, z);
const run = (roost, train, seconds, player = { x: 0, z: 0 }, free = true) => { for (let t = 0; t < seconds; t += 0.05) { roost.update(0.05, player, free); train.update(0.05, null); } };
const make = (open = { yes: true }) => { const train = new GhostTrain(3), heard = [], roost = new Roost({ train, due: () => open.yes }); for (const k of ['onSay', 'onRise', 'onUp', 'onStopped', 'onWhistle']) roost[k] = (x) => heard.push(x ? `${k}:${x}` : k); return { train, roost, heard, open }; };

test('the eagle rises when this ending opens, and only then does the train stop and wait', () => {
  const open = { yes: false }, { roost, train, heard } = make(open); run(roost, train, 30); assert.equal(roost.lift, 0); assert.equal(train.waiting, false); assert.equal(roost.tame, false);
  open.yes = true; run(roost, train, 1); assert.equal(roost.state, 'rising'); assert.ok(roost.tame); run(roost, train, RISE + 1); assert.equal(roost.lift, 1); assert.equal(train.waiting, false);
  run(roost, train, CALL.after + 95); assert.ok(train.waiting && roost.waiting); assert.equal(train.at, HALT); assert.deepEqual(heard.slice(0, 3), ['onRise', 'onUp', 'onStopped']); assert.equal(heard.filter((h) => h === 'onStopped').length, 1);
});

test('it is there again on another visit, and you are told again to find the train', () => { const { roost, train, heard } = make(); assert.equal(roost.state, 'up'); assert.equal(roost.lift, 1); run(roost, train, 95); assert.ok(heard.includes('onStopped')); assert.ok(!heard.includes('onRise')); });

test('it whistles while it waits, and is put on the map once you have looked for long enough', () => { const { roost, train, heard } = make(); run(roost, train, 95); assert.equal(roost.lost, false); run(roost, train, CALL.lost); assert.ok(roost.lost); assert.ok(heard.filter((h) => h === 'onWhistle').length >= 4); assert.ok(heard.some((h) => /on your map now/.test(h))); });

test('if another ending opens instead, it goes down again and the train goes on', () => { const { roost, train, open } = make(); run(roost, train, 95); open.yes = false; run(roost, train, RISE); assert.equal(roost.lift, 0); assert.equal(roost.state, 'sleep'); run(roost, train, 40); assert.equal(train.waiting, false); assert.equal(roost.tame, false); });

test('nothing begins while the screen is not yours, and nobody walks through its feet', () => { const open = { yes: false }, { roost, train } = make(open); open.yes = true; run(roost, train, 5, undefined, false); assert.equal(roost.state, 'sleep'); run(roost, train, 5); const p = { x: EAGLE.x + 1, z: EAGLE.z }; roost.push(p); assert.ok(Math.hypot(p.x - EAGLE.x, p.z - EAGLE.z) >= EAGLE.r); });

test('without being called the train still never stops', () => { const t = new GhostTrain(5); for (let i = 0; i < 9000; i++) { t.update(0.05, { x: -2, y: 2, z: 62 }); assert.ok(!t.waiting); } assert.ok(t.laps > 1); });

const course = new Course({ height, things: [{ x: 200, z: -40, r: 9, top: height(200, -40) + 14 }] });
test('the ride goes once round the whole town on the railway, inside the glass, and ends at the eagle', () => {
  const { pts } = course, a = pts.map((p) => Math.atan2(p.x - CIRCLE.x, p.z - CIRCLE.z)); let turn = 0; for (let i = 1; i < a.length; i++) turn += Math.atan2(Math.sin(a[i] - a[i - 1]), Math.cos(a[i] - a[i - 1])); assert.ok(Math.abs(turn) > Math.PI * 2 && Math.abs(turn) < Math.PI * 3.4, `${turn}`);
  for (const p of pts) assert.ok(Math.hypot(p.x - CIRCLE.x, p.z - CIRCLE.z) < CIRCLE.r - 9.9); const end = course.ride(RIDE); assert.ok(Math.hypot(end.x - EAGLE.x, end.z - EAGLE.z) < EAGLE.deep + 2); assert.ok(Math.abs(end.y - height(EAGLE.x, EAGLE.z) - EAGLE.breast) < 0.3);
  const near = pts.map((p, i) => [Math.hypot(p.x - EAGLE.x, p.z - EAGLE.z), i]).filter(([d, i]) => d < 60 && i < pts.length * 0.7); assert.ok(near.length, 'it passes the eagle once before it turns to it');
});

test('it only ever gets faster, until the crash', () => { let was = 0; for (let t = 0; t <= RIDE; t += 0.25) { const v = course.ride(t, true).speed; assert.ok(v >= was - 1e-6); was = v; } assert.ok(was > 55 && was < 85); assert.equal(course.ride(0).speed, 0); });

test('the rails clear the ground and whatever stands on it, and never lurch', () => {
  const { pts } = course; for (let i = 0; i < ALOFT / 2 - 5; i += 9) assert.ok(Math.abs(pts[i].y - railY(HALT + i * 2)) < 0.05, `it keeps to the rails at ${i}`); for (let i = Math.round(ALOFT / 2) + 44; i < pts.length - 45; i++) assert.ok(pts[i].y > height(pts[i].x, pts[i].z) + 2.4); let was = course.ride(1, true); for (let t = 1.05; t < RIDE - 1.2; t += 0.05) { const q = course.ride(t, true), d = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); assert.ok(d(q.yaw, was.yaw) < 0.06, `yaw at ${t}`); assert.ok(Math.abs(q.pitch - was.pitch) < 0.04, `pitch at ${t}`); was = q; }
  const over = new Course({ height, things: pts.filter((_, i) => i === 960).map((p) => ({ x: p.x, z: p.z, r: 4, top: p.y + 6 })) }); assert.ok(over.pts[960].y > pts[960].y + 6); assert.ok(SEAT > 2);
});

test('the flight stays in the air and turns gently, and no bird flies into your face', () => {
  let was = soar(0, true); for (let u = 0.05; u < SKY.press + 30; u += 0.05) { const q = soar(u, true), d = Math.abs(Math.atan2(Math.sin(q.yaw - was.yaw), Math.cos(q.yaw - was.yaw))); assert.ok(d < 0.05, `yaw at ${u}`); assert.ok(q.y > 12); if (u > 7) assert.ok(q.y > 45, `${u}`); was = q; }
  for (let u = 2; u < 90; u += 0.25) { const q = soar(u, true); FLOCK.forEach((_, i) => { const b = wing(i, u); assert.ok(Math.hypot(b.x - q.x, b.y - q.y, b.z - q.z) > 1.5, `bird ${i} at ${u}`); }); } assert.ok(new Set(FLOCK.map(([k]) => k)).size >= 6);
});

test('the music has a part for every stretch of it', () => { const { bars } = plan('birds', TIMES), styles = [...new Set(bars.map((b) => b.style))]; assert.deepEqual(styles, ['depart', 'gallop', 'race', 'hush', 'soar', 'dusk', 'full', 'words']); });
