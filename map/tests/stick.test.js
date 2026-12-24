import test from 'node:test';
import assert from 'node:assert/strict';
import { push, ways } from '../src/stick.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
test('the joystick pushes the way the thumb goes, and no further than all the way', () => {
  const up = push(0, -20, 40); near(up.x, 0); near(up.y, 0.5); const far = push(300, 0, 40); near(far.x, 1); near(far.y, 0);
  const slant = push(100, 100, 40); near(Math.hypot(slant.x, slant.y), 1); assert.ok(slant.x > 0 && slant.y < 0); near(push(0, 0, 40).x, 0);
});
test('on an arcade machine it has eight ways and a still middle', () => {
  const at = (deg, k = 1) => ways({ x: k * Math.cos(deg * Math.PI / 180), y: k * Math.sin(deg * Math.PI / 180) }).sort().join();
  assert.deepEqual([0, 45, 90, 135, 180, 225, 270, 315].map((d) => at(d)), ['right', 'right,up', 'up', 'left,up', 'left', 'down,left', 'down', 'down,right']); assert.equal(at(10), 'right'); assert.equal(at(100), 'up'); assert.equal(at(30, 0.2), '');
});
