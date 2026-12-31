import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { into, lay, steps } from '../src/catacombs/layout.js';
import { Seen } from '../src/catacombs/plan.js';

globalThis.localStorage = { kept: {}, getItem(k) { return this.kept[k] ?? null; }, setItem(k, v) { this.kept[k] = String(v); }, removeItem(k) { delete this.kept[k]; } };
const { HOUR, clock, forget, load, save } = await import('../src/catacombs/save.js'), voices = JSON.parse(fs.readFileSync(new URL('../src/catacombs/files/sound/voices.json', import.meta.url)));

test('the hour is told in minutes and seconds, and never below nothing', () => { assert.equal(clock(HOUR), '60:00'); assert.equal(clock(61.2), '1:02'); assert.equal(clock(-3), '0:00'); });

test('a game is kept while there is time left, and not after', () => {
  save({ seed: 5, left: 1200, vials: [3], done: {}, seen: {}, at: 3 }); assert.equal(load().left, 1200); assert.deepEqual(load().vials, [3]); save({ seed: 5, left: 0 }); assert.equal(load(), null); save({ seed: 5, left: 9 }); forget(); assert.equal(load(), null);
  localStorage.setItem('newent-catacombs', 'not a game'); assert.equal(load(), null);
});

test('the map shows only what has been seen, and remembers it', () => {
  const p = lay(9), s = new Seen(p); assert.equal(s.rooms.size, 0); const r = p.rooms[4]; s.look(r, r.x, r.z); assert.ok(s.rooms.has(4)); assert.equal(s.rooms.size, 1); const again = new Seen(p, JSON.parse(JSON.stringify(s.save()))); assert.deepEqual([...again.rooms], [4]); assert.equal(again.of.get(4).size, s.of.get(4).size);
});

test('every clue has a voice, and every room can be led to every vial', () => {
  for (const style of ['banquet', 'skulls', 'goya', 'palms', 'library', 'sandpit', 'pool']) for (const n of [1, 2]) assert.ok(voices[`soul-${style}-${n}`].length > 1 && fs.existsSync(new URL(`../src/catacombs/files/sound/soul-${style}-${n}.mp3`, import.meta.url)));
  const p = lay(77); for (const id of Object.values(p.vials)) assert.ok(steps(p, id).slice(0, 80).every(Number.isFinite)); const middle = into(p.rooms[2], p.rooms[2].x, p.rooms[2].z); assert.ok(Math.hypot(middle.x, middle.z) < 1e-9);
});

test('the words of the grave and of the lift are the ones that were asked for', () => {
  assert.match(voices.grave.text, /^The Forsaken has cursed Newent\..*Resist!$/); assert.match(voices.lift.text, /^By going to Newent Below you enter the service of The Forsaken, all hail his name\./);
});
