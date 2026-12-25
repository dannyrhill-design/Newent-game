import test from 'node:test';
import assert from 'node:assert/strict';
import { Physics } from '../src/world/physics.js';
import { Guide } from '../src/guide.js';
import { Player, steering } from '../src/player.js';
import { MIDDLE } from '../src/world/area.js';

const flat = { height: () => 0, bare: () => 0 }, [X, Z] = MIDDLE;
/** Somebody with their thumb on the joystick in an empty field with these boxes in it. */
function walker(boxes, doorways = []) {
  const physics = new Physics(flat); for (const [x, z, hx, hz] of boxes) physics.addBox({ x: X + x, z: Z + z, hx, hz, y0: 0, y1: 3 });
  const p = Object.create(Player.prototype), at = { set(x, y, z) { Object.assign(this, { x, y, z }); } }; Object.assign(p, { physics, camera: { position: { set() {} }, rotation: { set() {} } }, pos: { ...at }, vel: { ...at }, keys: new Set(), stick: { x: 0, y: 0 }, eyes: new Map(), guide: new Guide(physics, () => doorways), steer: true, near: false, turning: 0, walked: 0, eye: 0, seat: null, enabled: true, held: false, sensitivity: 1 });
  p.place(X, Z, 0, 0); p.push = (x, y, s) => { p.stick.x = x; p.stick.y = y; for (let t = 0; t < s; t += 1 / 60) p.update(1 / 60); return { x: p.pos.x - X, z: p.pos.z - Z }; }; return p;
}

test('the joystick walks you ahead, turns you as you go, turns you on the spot, and steps back', () => {
  assert.deepEqual(steering({ x: 0.05, y: 1 }), { walk: 1, turn: -0 }); assert.equal(steering({ x: 0.05, y: 0.05 }).walk, 0); const right = steering({ x: 0.7, y: 0.7 }); assert.ok(right.walk === 1 && right.turn < 0);
  const spot = steering({ x: -1, y: 0 }); assert.ok(spot.walk === 0 && spot.turn > 1.5 && spot.turn < 2); assert.deepEqual(steering({ x: 0.1, y: -1 }), { walk: -1, turn: 0 });
  const p = walker([]); p.pitch = 0.8; const a = p.push(0, 1, 1); assert.ok(a.z < -4.5 && Math.abs(a.x) < 0.01); p.push(0, 1, 2); assert.ok(Math.abs(p.pitch) < 0.02, 'the view comes level'); p.push(0.7, 0.7, 1); assert.ok(p.yaw < -0.5);
});
test('the joystick is calm: a thumb that wavers does not turn you, and a gentle lean turns you gently', () => {
  assert.equal(steering({ x: 0.18, y: 0.95 }).turn, -0); assert.equal(steering({ x: 0.1, y: 0.15 }).walk, 0);
  const lean = Math.abs(steering({ x: 0.4, y: 0.9 }).turn), most = Math.abs(steering({ x: 0.97, y: 0.24 }).turn); assert.ok(lean < 0.2 && most > 1.1 && most < 1.4, `${lean} ${most}`);
});
test('a post in the way is walked round, and a wall is walked along', () => {
  const a = walker([[0.05, -4, 0.15, 0.15]]).push(0, 1, 1.5); assert.ok(a.z < -6, `${a.z}`);
  const w = walker([[0, -4, 6, 0.2]]), b = w.push(0, 1, 4); assert.ok(Math.abs(b.x) > 6 || b.z < -4.2, JSON.stringify(b)); // straight at the middle of it
  const c = walker([[0, -4, 3, 0.2], [-3, -2, 0.2, 2.2], [3, -2, 0.2, 2.2]]).push(0, 1, 6); assert.ok(c.z > 0 || Math.abs(c.x) > 3.2, `out of a dead end: ${JSON.stringify(c)}`);
});
test('a doorway is found from beside it, and something you can use is not walked away from', () => {
  const door = [{ x: X, z: Z - 3, y: 0, nx: 0, nz: 1, half: 0.5 }], wall = [[-3.5, -3, 3, 0.15], [3.5, -3, 3, 0.15]];
  for (const off of [-0.9, -0.5, 0.5, 0.9]) { const p = walker(wall, door); p.place(X + off, Z - 1, 0, 0); assert.ok(p.push(0, 1, 1.2).z < -3.2, `from ${off}`); }
  const p = walker([[0, -2, 1, 0.3]]); p.near = true; assert.ok(Math.abs(p.push(0, 1, 1).x) < 0.05);
});
