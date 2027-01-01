import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BLADE, BURGER, INSIDE, KEBAB, KebabHouse, LINES, MOMENTS, STAND, WAY, view } from '../src/world/kebab.js';
import { CAST, WELCOME, look } from '../src/foodfight/welcome.js';
import { HALL, STARTS } from '../src/foodfight/hall.js';
import { ARMS } from '../src/foodfight/trex.js';

const box = () => { let v = null; return { read: () => v, write: (o) => { v = o; } }; }, make = (o = {}) => new KebabHouse({ ready: () => true, store: box(), ...o });

test('it stays shut until the Beast has been met and something is collected', () => { let ready = false; const k = make({ ready: () => ready }); assert.equal(k.open(), false); ready = true; assert.equal(k.open(), true); });

test('three dishes, all different, and always the chicken burger', () => { for (let n = 0; n < 200; n++) { const m = make().menu(); assert.equal(m.length, 4); assert.equal(new Set(m.map((d) => d.asks)).size, 4); assert.equal(m.filter((d) => d === BURGER).length, 1); } });

test('one order in a game, whatever it was, and starting over gives another', () => {
  const store = box(), k = make({ store }); assert.equal(k.serve('fed'), true); assert.equal(k.serve('contender'), false); assert.equal(k.contender, false); assert.equal(k.open(), false); assert.equal(k.open(true), true, 'nobody is locked in'); assert.equal(make({ store }).served, true, 'remembered'); k.forget(); assert.equal(k.open(), true);
});

test('no salad: he speaks, the wall is cut, tears and pours, and you are through, each once and in that order', () => {
  const k = make(), heard = []; k.onMoment = (m) => heard.push(m); assert.equal(k.on, false); k.serve('contender'); assert.equal(k.on, true); let cut = 0, gape = 0; for (let t = 0; t < WAY.through + 3; t += 0.05) { k.update(0.05); assert.ok(k.gape >= gape && k.gape <= 1); if (k.t < WAY.cut) assert.equal(k.cut, 0); if (k.gape > 0) assert.equal(k.cut, 1, 'cut before it opens'); cut = k.cut; gape = k.gape; }
  assert.deepEqual(heard, MOMENTS); assert.ok(MOMENTS.every((m, i) => !i || WAY[m] >= WAY[MOMENTS[i - 1]])); assert.equal(cut, 1); assert.equal(gape, 1); assert.equal(k.bend, 1); assert.equal(k.through, true); assert.equal(k.on, false); k.leave(); assert.equal(k.through, false); assert.equal(k.open(), false);
});

test('it can be skipped, and then it is over at once', () => { const k = make(); k.skip(); assert.equal(k.through, false); k.serve('contender'); k.update(2); k.skip(); assert.equal(k.through, true); });

test('the camera: behind you and facing the counter, then your own eyes on the wall at your right, then down the middle of the tunnel', () => {
  const a = view(0); assert.ok(a.at[2] > STAND.z + 1 && a.to[2] < INSIDE.counter.z, 'behind you, looking at the counter'); assert.ok(BLADE.from / KEBAB.h > 0.7 && BLADE.from / KEBAB.h < 0.8, 'three quarters of the way up'); assert.equal(INSIDE.way.deep, 5);
  let was = a.at; for (let t = 0; t <= WAY.through; t += 0.05) { const { at, to } = view(t); assert.ok(Math.hypot(...at.map((v, i) => v - was[i])) < 0.2, `no jump at ${t}`); was = at; assert.ok(at[1] > 1.3 && at[1] < 1.8 && at[2] < -0.3 && at[2] > INSIDE.counter.z + 0.5); if (t > WAY.turn + 2) assert.ok(to[0] > at[0], 'to the right'); if (at[0] > KEBAB.w / 2 - 0.2) assert.ok(Math.abs(at[2] - INSIDE.way.z) < 0.2, 'not through its walls'); }
  assert.ok(was[0] > KEBAB.w / 2 + 4.5); assert.ok(view(WAY.through).steps > 10);
});

test('every line of his is recorded', () => { for (const id of Object.keys(LINES)) assert.ok(fs.existsSync(new URL(`../public/sounds/kebab/${id}.mp3`, import.meta.url)), id); });

test('the welcome: everybody is seen, nobody is seen through a wall, and the record starts as the DJ is shown', () => {
  const seen = new Set(); for (let t = 0; t < WELCOME.end; t += 0.05) { const v = look(t); seen.add(v.who || v.shot); assert.ok(Math.abs(v.at[0]) < HALL.hx && Math.abs(v.at[2]) < HALL.hz && v.at[1] > 0.3 && v.at[1] < HALL.high, `${t}`); assert.ok(v.rush >= 0 && v.rush <= 1); }
  assert.deepEqual([...seen], ['hall', 'crowd', ...CAST, 'lord', 'dj', 'down']); assert.equal(look(WELCOME.music).shot, 'dj'); const end = look(WELCOME.end); assert.ok(Math.hypot(end.at[0] - STARTS.you[0], end.at[2] - STARTS.you[1]) < 0.01, 'and ends where you stand');
});

test("DJ T-Rex's right arm is 24 inches long, shoulder to claw, and his left a man's", () => { assert.ok(Math.abs(ARMS.right[0] + ARMS.right[1] + ARMS.claw - 24 * 0.0254) < 0.005); assert.ok(ARMS.left[0] + ARMS.left[1] > 0.55); });
