import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Actions } from '../src/actions.js';
import { Collection, HOARD, NEEDED, SEEN, called } from '../src/collection.js';
import { FINDS } from '../src/world/lakeside.js';

const store = () => { const s = { o: { has: [], done: [] }, read: () => s.o, write: (o) => (s.o = o) }; return s; };
const stand = { x: 0, y: 0, z: 0 }, facing = (o = {}) => ({ x: 0, y: 1.66, z: 2.6, yaw: 0, pitch: 0, ...o });

test('collecting a find keeps it between visits, until you start over', () => {
  const s = store(), make = () => { const actions = new Actions(undefined, s), told = [], c = new Collection(FINDS.map((f, i) => ({ ...f, ...stand, x: i * 40 })), actions, { eye: () => at, added: (f, q) => told.push([f.id, q.size]) }); return { actions, c, told }; }; let at = facing();
  let { actions, c, told } = make(); assert.equal(c.size, 0); assert.equal(actions.look(at).id, 'find-david'); assert.equal(actions.label, 'Collect David'); actions.press(); assert.deepEqual(told, [['david', 1]]);
  assert.equal(actions.look(at), null); assert.equal(actions.press(), null); at = facing({ x: 40 }); actions.look(at); actions.press(); assert.deepEqual(c.got.map((f) => f.id), ['david', 'venus']); assert.equal(c.left.length, FINDS.length - 2); assert.ok(!c.left.some((f) => /david|venus/.test(f.id)));
  ({ actions, c } = make()); assert.equal(c.size, 2); assert.ok(actions.has.has('find-david')); actions.forget(); assert.equal(c.size, 0); at = facing(); assert.equal(actions.look(at).id, 'find-david');
});

test('nothing can be collected before it can be seen', () => {
  let drawn = false; const actions = new Actions(undefined, store()), at = facing(); new Collection([{ ...FINDS[0], ...stand }], actions, { eye: () => at, there: () => drawn });
  assert.equal(actions.look(at), null); drawn = true; assert.ok(actions.look(at));
});

test('every find has a picture, a line about it and a name that reads well', () => {
  for (const f of FINDS) { assert.ok(fs.existsSync(new URL(`../public/finds/${f.id}.webp`, import.meta.url)), f.id); assert.ok(f.about, f.id); }
  assert.equal(called(FINDS.find((f) => f.id === 'david')), 'David'); assert.equal(called(FINDS.find((f) => f.id === 'statue-3')), 'the stone cat');
});

test('any five are enough', () => {
  assert.equal(NEEDED, 5); let at; const actions = new Actions(undefined, store()), c = new Collection(FINDS.map((f, i) => ({ ...f, ...stand, x: i * 40 })), actions, { eye: () => at });
  [9, 2, 7, 4, 0].forEach((k, i) => { assert.equal(c.size, i); assert.equal(c.enough, false); at = facing({ x: k * 40 }); actions.look(at); actions.press(); }); assert.equal(c.size, 5); assert.equal(c.enough, true);
});

test('after five you can go on to ten, and every one of them', () => {
  assert.equal(HOARD, 10); assert.ok(FINDS.length >= HOARD); let at; const actions = new Actions(undefined, store()), c = new Collection(FINDS.map((f, i) => ({ ...f, ...stand, x: i * 40 })), actions, { eye: () => at });
  FINDS.forEach((f, k) => { assert.equal(c.hoard, k >= 10); at = facing({ x: k * 40 }); actions.look(at); actions.press(); assert.equal(c.size, k + 1); }); assert.equal(c.hoard, true);
});

test('the map shows one still to be found only from ten metres', () => {
  assert.equal(SEEN, 10); const actions = new Actions(undefined, store()), at = facing(), c = new Collection(FINDS.map((f, i) => ({ ...f, ...stand, x: i * 40 })), actions, { eye: () => at });
  assert.deepEqual(c.near({ x: 0, z: 10.1 }), []); assert.deepEqual(c.near({ x: 0, z: 9.9 }).map((f) => f.id), ['david']); actions.look(at); actions.press(); assert.deepEqual(c.near({ x: 0, z: 0 }), []);
});
