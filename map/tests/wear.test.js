import test from 'node:test';
import assert from 'node:assert/strict';
import { Actions } from '../src/actions.js';
import { Wearables, WEAR, EYE, BOOTS, HAT, FAR, QUICK } from '../src/wearables.js';
import { answer, flash, LONG } from '../src/fx/storm.js';

const none = { read: () => ({ has: [], done: [] }), write() {} }, dressed = (...ids) => { const a = new Actions(undefined, none); ids.forEach((i) => a.has.add(i)); return new Wearables(a); };

test('with nothing on, nothing is different', () => { const w = dressed(); assert.ok(!w.eye && !w.boots && !w.hat); assert.equal(w.pace, 1); assert.equal(w.worn.length, 0); });
test('the boots make you a tenth quicker, and nothing else does', () => { assert.equal(QUICK, 1.1); assert.equal(dressed(BOOTS).pace, 1.1); assert.equal(dressed(EYE, HAT).pace, 1); });
test('the eye sees thirty metres', () => { assert.equal(FAR, 30); assert.equal(dressed(EYE).sees, 30); assert.notEqual(dressed(HAT, BOOTS).sees, 30); });
test('everything that can be worn has a name and says what it does', () => { assert.deepEqual(WEAR.map((o) => o.id).sort(), [EYE, BOOTS, HAT].sort()); for (const o of WEAR) assert.ok(o.name && o.about); assert.equal(dressed(EYE, BOOTS, HAT).worn.length, 3); });

test('thunder answers the fifth, the tenth and the eleventh find', () => {
  const heard = Array.from({ length: 11 }, (_, i) => answer(i + 1, 11)); assert.deepEqual(heard.map((k, i) => (k ? `${i + 1} ${k}` : '')).filter(Boolean), ['5 rumble', '10 clap', '11 storm']);
});
test('the lightning is over in a few seconds, and never flashes twice within half a second', () => {
  assert.ok(LONG > 2 && LONG < 12); const up = []; let was = 0; for (let t = 0; t < LONG + 2; t += 1 / 60) { const k = flash(t); if (k > 0.5 && was <= 0.5) up.push(t); was = k; }
  assert.ok(up.length >= 2, `${up.length} flashes`); for (let i = 1; i < up.length; i++) assert.ok(up[i] - up[i - 1] > 0.5, `${up[i - 1]} and ${up[i]}`); assert.ok(flash(LONG + 1) < 1e-3);
});
