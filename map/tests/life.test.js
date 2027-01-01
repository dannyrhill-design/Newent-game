import test from 'node:test';
import assert from 'node:assert/strict';
import { Life, RULES, OUT } from '../src/life.js';
import { Pickups } from '../src/world/pickups.js';

const shelf = (o = { told: [] }) => { const s = { o, read: () => s.o, write: (v) => (s.o = v) }; return s; };
const pile = (x) => new Pickups({ spots: [{ x, y: 0, z: 0, room: 3 }], count: 1, back: 1e9 }), out = { x: 50, y: 0, z: 0 }, none = [];
const patch = () => ({ red: pile(10), green: pile(20) }), at = (x) => ({ x, y: 0, z: 0.2 });

test('walking into a red onion takes 10, once, even at full life, and the last one ends the game', () => {
  const l = new Life(shelf()), o = patch(), seen = []; l.onTake = (q, kind) => seen.push(kind); l.update(0.02, at(10), none, o); l.update(0.02, at(10), none, o); assert.equal(l.shown, 90); assert.equal(o.red.items.length, 0); assert.equal(o.green.items.length, 1); assert.deepEqual(seen, ['red']);
  let end; l.onOver = (why) => (end = why); l.add(-82); l.update(0.02, at(10), none, patch()); assert.equal(l.shown, 0); assert.equal(end, 'red');
});

test('walking into a green onion gives 10, once', () => {
  const l = new Life(shelf()), o = patch(), seen = []; l.onChange = (n, by, why) => seen.push([n, by, why]); l.add(-30, 'raptor');
  l.update(0.02, at(20), none, o); l.update(0.02, at(20), none, o); assert.equal(l.shown, 80); assert.equal(o.green.items.length, 0); assert.deepEqual(seen, [[70, -30, 'raptor'], [80, 10, 'green']]);
});

test('at full life a green onion is left for later, and life never goes over 100', () => {
  const l = new Life(shelf()), o = patch(); l.update(0.02, at(20), none, o); assert.equal(o.green.items.length, 1); l.add(-5); l.update(0.02, at(20), none, o); assert.equal(l.now, 100); assert.equal(o.green.items.length, 0);
});

test('the Beast gives all of it back, however little is left', () => {
  const l = new Life(shelf()); assert.equal(l.add(RULES.beast), 0); for (const lost of [1, 50, 99]) { l.add(-lost); l.add(RULES.beast, 'beast'); assert.equal(l.now, 100); }
});

test('time takes one a minute, a whole game of it 100 minutes, and nothing else does while you stand still', () => {
  const l = new Life(shelf()), minute = () => { for (let i = 0; i < 3600; i++) l.ebb(1 / 60); }, causes = []; l.onChange = (n, by, why) => causes.push([n, by, why]);
  minute(); minute(); minute(); assert.ok(Math.abs(l.now - 97) < 1e-6); l.ebb(0.1); assert.equal(l.shown, 97); assert.deepEqual(causes[0], [99, -1, 'ebb']); assert.ok(causes.every(([, by, why]) => by === -1 && why === 'ebb'));
  const now = l.now; for (let i = 0; i < 600; i++) l.update(1 / 60, out, none, patch()); assert.equal(l.now, now); let end; l.onOver = (why) => (end = why); l.ebb(100 * 60); assert.equal(end, 'ebb'); assert.equal(l.shown, 0);
});

test('whatever gives life says so, even when there is nothing to mend', () => {
  const l = new Life(shelf()), good = []; l.onGive = (why) => good.push(why); l.add(RULES.beast, 'beast'); assert.deepEqual(good, ['beast']); l.add(RULES.red, 'red'); l.ebb(60); assert.equal(good.length, 1); l.add(RULES.green, 'green'); assert.deepEqual(good, ['beast', 'green']);
});

test('scarecrows take one a second between them, only while you are near', () => {
  const l = new Life(shelf()), two = [{ x: 0, z: 0 }, { x: 1, z: 0 }]; for (let i = 0; i < 300; i++) l.update(1 / 60, { x: 0, y: 0, z: 1.75 }, two); assert.equal(l.shown, 95); assert.ok(l.drained);
  for (let i = 0; i < 300; i++) l.update(1 / 60, { x: 0, y: 0, z: RULES.near + 0.5 }, two); assert.equal(l.shown, 95); assert.ok(!l.drained);
});

test('at nothing the game is over, once, and nothing more happens until a new one', () => {
  const s = shelf(), l = new Life(s); let ends = []; l.onOver = (why) => ends.push(why); l.add(-99.5); assert.equal(l.shown, 1); for (let i = 0; i < 90; i++) l.update(1 / 60, at(0), [{ x: 0, z: 0 }]); assert.deepEqual(ends, ['scarecrow']); assert.equal(l.shown, 0); assert.equal(l.add(50), 0);
  assert.equal(new Life(s).shown, 100); l.reset(); assert.equal(l.shown, 100); assert.ok(!l.over);
});

test('life is remembered between visits, and each lesson is given once', () => {
  const s = shelf(), l = new Life(s); l.add(-30); assert.ok(l.first('green')); assert.ok(!l.first('green')); const again = new Life(s); assert.equal(again.shown, 70); assert.ok(!again.first('green'));
});

test('there are as many green onions about as red ones', () => {
  assert.ok(OUT.green >= OUT.red, `${OUT.green} green, ${OUT.red} red`);
});
