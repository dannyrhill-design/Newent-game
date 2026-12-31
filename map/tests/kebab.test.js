import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BURGER, INSIDE, KEBAB, KebabHouse, LINES, TACO } from '../src/world/kebab.js';

const box = () => { let v = null; return { read: () => v, write: (o) => { v = o; } }; }, make = (o = {}) => new KebabHouse({ ready: () => true, store: box(), ...o });

test('it stays shut until the Beast has been met and something is collected', () => { let ready = false; const k = make({ ready: () => ready }); assert.equal(k.open(), false); ready = true; assert.equal(k.open(), true); });

test('three dishes, all different, and always the chicken burger', () => { for (let n = 0; n < 200; n++) { const m = make().menu(); assert.equal(m.length, 4); assert.equal(new Set(m.map((d) => d.asks)).size, 4); assert.equal(m.filter((d) => d === BURGER).length, 1); } });

test('one order in a game, whatever it was, and starting over gives another', () => {
  const store = box(), k = make({ store }); assert.equal(k.serve('fed'), true); assert.equal(k.serve('contender'), false); assert.equal(k.contender, false); assert.equal(k.open(), false); assert.equal(k.open(true), true, 'nobody is locked in'); assert.equal(make({ store }).served, true, 'remembered'); k.forget(); assert.equal(k.open(), true);
});

test('the door grows, waits, bursts and can be walked into only once it gapes', () => {
  const k = make(), heard = []; k.onMoment = (m) => heard.push(m); const at = [-KEBAB.w / 2 + 0.5, INSIDE.taco.z]; k.serve('contender'); assert.equal(k.entered(...at), false); for (let t = 0; t < TACO.grow + TACO.wait + TACO.open + 0.2; t += 0.05) k.update(0.05);
  assert.deepEqual([...heard].sort(), ['flood', 'open', 'shiver', 'spill', 'split', 'swell']); assert.ok(heard.indexOf('split') < heard.indexOf('flood') && heard.indexOf('flood') < heard.indexOf('open')); assert.equal(k.entered(...at), true); assert.equal(k.entered(0, INSIDE.taco.z), false); k.leave(); assert.equal(k.entered(...at), false); assert.equal(k.open(), false);
});

test('every line of his is recorded', () => { for (const id of Object.keys(LINES)) assert.ok(fs.existsSync(new URL(`../public/sounds/kebab/${id}.mp3`, import.meta.url)), id); });
