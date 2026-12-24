import test from 'node:test';
import assert from 'node:assert/strict';
import { Actions } from '../src/actions.js';

const shelf = (has = [], done = []) => { const s = { o: { has, done }, read: () => s.o, write: (o) => (s.o = o) }; return s; };
const eye = (more = {}) => ({ x: 0, y: 1.66, z: 0, yaw: 0, pitch: 0, ...more }), ahead = { x: 0, y: 1.5, z: -1.5 };

test('an action is offered only when you look at it, close by, with nothing in the way', () => {
  let clear = true; const a = new Actions(() => clear, shelf()); let done = 0, shown = null; a.onChange = (x, says) => (shown = says); a.add({ id: 'boots', at: ahead, does: 'Put on the boots', run: () => done++ });
  assert.equal(a.press(), null); a.look(eye()); assert.equal(shown, 'Put on the boots'); a.press(); assert.equal(done, 1);
  a.look(eye({ yaw: 1.2 })); assert.equal(shown, ''); a.look(eye({ z: 4 })); assert.equal(a.now, null); clear = false; a.look(eye()); assert.equal(a.now, null); clear = true; a.look(null); assert.equal(a.press(), null); assert.equal(done, 1);
});

test('of two things, the one you are looking at more directly wins', () => {
  const a = new Actions(undefined, shelf()); a.add({ id: 'left', at: { x: -0.5, y: 1.66, z: -1.5 }, does: 'Left' }); a.add({ id: 'right', at: { x: 0.5, y: 1.66, z: -1.5 }, does: 'Right' });
  assert.equal(a.look(eye({ yaw: 0.25 })).id, 'left'); assert.equal(a.look(eye({ yaw: -0.25 })).id, 'right'); a.remove('right'); assert.equal(a.now, null);
});

test('one action can need what another gives, and it is all remembered until you start over', () => {
  const s = shelf(), make = () => { const a = new Actions(undefined, s); a.said = []; a.onSay = (t) => a.said.push(t); a.add({ id: 'boots', at: { x: 0, y: 1.66, z: -1.5 }, does: 'Put on the boots', gives: 'boots', once: true, says: 'They fit.' }); a.add({ id: 'gate', at: { x: 1.5, y: 1.66, z: 0 }, does: () => 'Open the gate', needs: 'boots', refuses: 'Not in these shoes.' }); return a; };
  let a = make(); const gate = eye({ yaw: -Math.PI / 2 }); a.look(gate); assert.equal(a.press(), null); a.look(eye()); assert.equal(a.press().id, 'boots'); assert.equal(a.look(eye()), null); a.look(gate); assert.equal(a.press().id, 'gate'); assert.deepEqual(a.said, ['Not in these shoes.', 'They fit.']);
  a = make(); assert.ok(a.has.has('boots')); assert.equal(a.look(eye()), null); a.forget(); assert.equal(a.look(eye()).id, 'boots'); assert.deepEqual(s.o, { has: [], done: [] });
  assert.throws(() => a.add({ id: 'gate' }));
});
test('on a touch screen facing something is enough, without looking down at it', () => {
  const a = new Actions(() => true, { read: () => ({ has: [], done: [] }), write() {} }); a.add({ id: 'low', at: { x: 0, y: 0.4, z: -1 }, does: 'Pick it up', reach: 2.5 }); const eye = { x: 0, y: 1.3, z: 0, yaw: 0, pitch: 0 };
  assert.equal(a.look(eye), null); assert.equal(a.look({ ...eye, easy: true })?.id, 'low'); assert.equal(a.look({ ...eye, yaw: 1.2, easy: true }), null);
});
