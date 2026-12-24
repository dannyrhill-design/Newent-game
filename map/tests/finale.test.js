import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, RISING, Show, TIMES, TOP, flight, light } from '../src/world/finale.js';
import { BAR, FIREWORK } from '../src/fx/finale-music.js';

const COURSE = { from: { x: 102, z: -237 }, town: { x: 15, z: -64 }, y: -4 }, spots = Array.from({ length: 60 }, (_, i) => ({ x: 15 + 120 * Math.cos(i), z: -64 + 120 * Math.sin(i * 1.7) }));
const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const lookingAtTown = (q) => turn(q.yaw, Math.atan2(q.x - COURSE.town.x, q.z - COURSE.town.z));

test('you float up without a jerk, never down by more than a bob, and never turn fast', () => {
  for (const calm of [false, true]) {
    let last = flight(0, COURSE, calm); assert.ok(last.y > COURSE.y + 1.5 && last.y < COURSE.y + 2.5);
    for (let t = 0.1; t < 200; t += 0.1) { const q = flight(t, COURSE, calm); for (const v of Object.values(q)) assert.ok(Number.isFinite(v)); assert.ok(Math.hypot(q.x - last.x, q.y - last.y, q.z - last.z) < 0.5, `a jump at ${t}`); assert.ok(q.y > last.y - 0.02, `sinking at ${t}`); assert.ok(turn(q.yaw, last.yaw) < (calm ? 0.012 : 0.03), `spinning at ${t}`); last = q; }
    assert.ok(Math.abs(last.y - COURSE.y - TOP) < 3);
  }
});

test('the town is in view while it is still full day, and again for the first firework', () => {
  for (const calm of [false, true]) { const day = flight(28, COURSE, calm); assert.equal(light(28).day, 1); assert.ok(lookingAtTown(day) < 0.3 && day.y > 30); assert.ok(lookingAtTown(flight(TIMES.first, COURSE, calm)) < 0.3); assert.ok(lookingAtTown(flight(TIMES.words, COURSE, calm)) < 0.6); }
});

test('day, then sunset, then night', () => {
  assert.deepEqual(light(10), { day: 1, glow: 0, night: 0 }); assert.ok(light(39).glow > 0.9); const late = light(60); assert.ok(late.day === 0 && late.glow === 0 && late.night === 1);
  for (let t = 0; t < 70; t += 0.5) { const { day, glow, night } = light(t); assert.ok(day + glow + night > 0.8, `too dark at ${t}`); }
});

test('the music is written to the same clock', () => { assert.equal(FIREWORK, TIMES.first); assert.ok(Math.abs((TIMES.words - FIREWORK) / BAR - 8) < 1e-9, 'the words come on the first beat of a bar'); });

test('fireworks: the first on the beat, then all over town, and they never stop', () => {
  const show = new Show(spots), eye = { x: 102, y: 60, z: -237 }, sent = []; for (let t = 0; t < 150; t += 1 / 30) for (const s of show.update(t, eye)) { assert.ok(s.at - t > 0, 'time to go up first'); sent.push(s); }
  assert.equal(sent[0].at, TIMES.first); assert.ok(sent.length > 100); assert.deepEqual([...new Set(sent.map((s) => s.kind))].sort(), [...KINDS].sort());
  const at = sent.map((s) => s.at).sort((a, b) => a - b); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] < 3); assert.ok(Math.max(...sent.map((s) => s.x)) - Math.min(...sent.map((s) => s.x)) > 150);
  for (const s of sent.slice(1)) assert.ok(Math.hypot(s.x - eye.x, s.z - eye.z) > 60, 'not in your face'); assert.ok(RISING < 3);
});

test('fewer of them, and never several at once, for people who asked for steady lights', () => {
  const run = (calm) => { const show = new Show(spots, { calm }), out = []; for (let t = 0; t < 120; t += 0.05) out.push(...show.update(t, { x: 102, z: -237 })); return out; }, calm = run(true); assert.ok(calm.length < run(false).length / 2); calm.reduce((a, b) => { assert.ok(b.at - a.at >= 1.2); return b; });
});
