// The people in the streets of the saved town: where they stand, that they wave and speak to whoever comes near, and that they step aside.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { town as layTown } from '../src/world/town.js';
import { Grateful, RULES, kindOf, posts } from '../src/world/grateful.js';

const read = (p) => JSON.parse(fs.readFileSync(new URL(`../public/${p}`, import.meta.url))), terrain = new Terrain(read('data/world.json')), physics = new Physics(terrain), town = layTown(terrain.data, terrain, physics), list = posts({ terrain, physics, trails: town.trails }), lines = read('sounds/thanks.json');
const near = (x, z, r) => list.filter((p) => Math.hypot(p.x - x, p.z - z) < r).length, run = (g, pos, s, f) => { for (let t = 0; t < s; t += 1 / 30) { g.update(1 / 30, pos); f?.(g); } };

test('there are many people, all over town, and nobody stands in a wall, in the lake or in somebody else', () => {
  assert.ok(list.length > 500, String(list.length)); for (const [x, z] of [[0, -10], [50, -38], [150, -98], [-90, -70], [-150, -230]]) assert.ok(near(x, z, 45) > 25, `${x}, ${z}: ${near(x, z, 45)}`);
  for (const p of list) { assert.ok(!physics.blocked(p.x, p.z, 0.4) && terrain.beyond(p.x, p.z) < 0 && terrain.lake.signed(p.x, p.z) > 0); for (const [x, z] of p.path || []) assert.ok(!physics.blocked(x, z, 0.4)); }
  for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(list[i].x - list[j].x, list[i].z - list[j].z) > 0.8);
});

test('everybody near you turns to you and waves, and goes back to what they were doing once you have gone', () => {
  const at = { x: 0, z: -10 }, g = new Grateful(list, { most: 500 }); run(g, at, 4); let waved = new Set(); run(g, at, 25, () => { for (const f of g.here.values()) if (f.move === 'wave') waved.add(f); });
  const close = [...g.here.values()].filter((f) => Math.hypot(f.x - at.x, f.z - at.z) < RULES.notice[0]); assert.ok(close.length > 5);
  for (const f of close) { assert.ok(f.thanking && waved.has(f)); const to = Math.atan2(at.x - f.x, at.z - f.z); assert.ok(Math.cos(f.face - to) > 0.98); }
  const [f] = close; run(g, { x: f.post.x + RULES.notice[1] + RULES.lose + 2, z: f.post.z }, 3); assert.ok(!f.thanking && f.move === f.post.move);
});

test('no more of them are about than there is room for, and the nearest come first', () => {
  const g = new Grateful(list, { most: 20 }); let n = 0; g.onCome = () => n++; g.onGo = () => n--; for (let x = -60; x < 60; x += 0.2) { g.update(0.05, { x, z: -10 }); assert.ok(g.here.size <= 20); } assert.equal(n, g.here.size);
});

test('they thank you one at a time, in their own voices, with every line heard before any comes round again', () => {
  const g = new Grateful(list, { lines }), said = []; g.onThanks = (f, l) => { assert.equal(l.who, kindOf(f.who)); said.push([g.clock, l, f]); }; let x = -20;
  for (let t = 0; t < 120; t += 1 / 30) { x += 1 / 30; g.update(1 / 30, { x: x % 60, z: -10 - (x % 60) * 0.6 }); }
  assert.ok(said.length > 12, String(said.length)); for (let i = 1; i < said.length; i++) assert.ok(said[i][0] - said[i - 1][0] >= said[i - 1][1].long + RULES.gap[0] - 0.05);
  for (const kind of ['woman', 'man']) { const all = said.filter(([, l]) => l.who === kind).map(([, l]) => l.says).slice(0, 8); assert.equal(new Set(all).size, all.length); }
  const quiet = new Grateful(list, { lines, sees: () => false }); quiet.onThanks = () => assert.fail('through a wall'); run(quiet, { x: 0, z: -10 }, 10); const shy = new Grateful(list, { lines }); shy.onThanks = () => assert.fail('while busy'); for (let t = 0; t < 10; t += 0.05) shy.update(0.05, { x: 0, z: -10 }, false);
});

test('they step out of your way, never into a wall, and come back afterwards', () => {
  const post = { x: 0, z: 0, face: 0, who: 'man-1', move: 'chat', path: null }, g = new Grateful([post]); let least = 9; for (let x = -4; x < 6; x += 0.1) { g.update(1 / 30, { x, z: 0.05 }); const [f] = g.here.values(); if (f) least = Math.min(least, Math.hypot(f.x - x, f.z - 0.05)); } assert.ok(least > 0.4, String(least));
  run(g, { x: 7, z: 5 }, 20); const [f] = g.here.values(); assert.ok(Math.hypot(f.x, f.z) < 0.05);
  const wall = new Grateful([post], { free: () => false }); run(wall, { x: 0.2, z: 0 }, 2); const [w] = wall.here.values(); assert.ok(w.x === 0 && w.z === 0);
});

test('every line has a voice and words to show, for women, men and children', () => {
  for (const kind of ['woman', 'man', 'child']) assert.ok(lines.filter((l) => l.who === kind).length >= 5); for (const l of lines) assert.ok(l.says && l.data.length > 1000 && l.long > 0.5 && l.long < 4);
  assert.ok(list.every((p) => ['woman', 'man', 'child'].includes(kindOf(p.who))));
});
