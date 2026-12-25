import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
import { nearestFirst } from '../src/fx/order.js';

// the machines draw with pictures, which there are none of here
registerHooks({ load: (url, context, next) => (url.endsWith('.webp') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) });

const thing = (id, z, material, more) => ({ id, z, material: { id: material, alphaTest: 0 }, groupOrder: 0, renderOrder: 0, materialVariant: 0, ...more });

test('solid things are drawn from near to far, so that what is hidden costs little', () => {
  const wall = thing(1, 5, 9), far = thing(2, 80, 1), leaves = thing(3, 2, 3, { material: { id: 3, alphaTest: 0.5 } }), sky = thing(4, 1, 2, { renderOrder: 10 }), beside = thing(5, 6, 4);
  assert.deepEqual([sky, far, leaves, wall, beside].sort(nearestFirst).map((o) => o.id), [5, 1, 2, 3, 4]); // within a ring by material, holes after whole things, the sky last
});

test('three.js still has the light loops that the materials skip unlit lamps in', async () => {
  const before = THREE.ShaderChunk.lights_fragment_begin; await import('../src/fx/materials.js');
  assert.notEqual(THREE.ShaderChunk.lights_fragment_begin, before);
});

test('the pictures of the arcade games wait until somebody comes to a machine', async () => {
  const Real = globalThis.Image; globalThis.Image = class {};
  try {
    const { picture, fetchPictures } = await import('../src/arcade/machine.js?speed'), early = picture('a.webp'); assert.equal(early.src, undefined);
    fetchPictures(); assert.equal(early.src, 'a.webp'); assert.equal(picture('b.webp').src, 'b.webp');
  } finally { globalThis.Image = Real; }
});
