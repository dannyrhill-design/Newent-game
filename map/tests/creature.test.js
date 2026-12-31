import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

// just enough of a page for the textures, which are drawn on canvases
const pen = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createImageData' || k === 'getImageData' ? (a, b, w, h) => ({ data: new Uint8ClampedArray((w || a) * (h || b) * 4) }) : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: pen }) };
const { creature } = await import('../src/build/creature.js'), { LINE } = await import('../src/world/line.js'), { TRAIN } = await import('../src/world/haunts.js');

test('the train is an engine and two carriages, one behind the other', () => {
  const beast = creature({ treat: (m) => m }), { cars } = beast; beast.move(0, 0); const boxes = cars.map((c) => { c.o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(c.o); }); assert.equal(cars.length, 3); assert.deepEqual(cars.map((c) => c.o.name), ['engine', 'carriage-1', 'carriage-2']);
  for (let i = 0; i < 3; i++) { const b = boxes[i]; assert.ok([b.min, b.max].every((v) => [v.x, v.y, v.z].every(Number.isFinite)), `${i}`); assert.ok(b.max.x < 2.2 && b.min.x > -2.2, `${i} is ${b.min.x} to ${b.max.x} wide`); assert.ok(b.min.y > -0.5, `${i} is under the rails: ${b.min.y}`); }
  assert.ok(cars[1].back > cars[0].back && cars[2].back > cars[1].back); assert.ok(LINE.platform.z1 - LINE.platform.z0 > cars[2].back + 5, 'it fits the platform'); assert.ok(TRAIN);
});
test('it moves, all of it, without falling to pieces', () => {
  const c = creature({ treat: (m) => m }); for (const [at, t] of [[0, 0], [3.3, 1], [1538, 9]]) { c.move(at, t); for (const { o } of c.cars) { o.updateMatrixWorld(true); o.traverse((q) => assert.ok(q.matrixWorld.elements.every(Number.isFinite), q.name)); } }
});
