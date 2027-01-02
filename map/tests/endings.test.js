import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AFTER, Seen, advice, isErrand, news } from '../src/world/endings.js';
import { ENDINGS } from '../src/world/wins.js';
import { script } from '../src/fx/narration.js';

const store = (o = null) => ({ read: () => o, write: (v) => { o = [...v]; }, get now() { return o; } });

test('endings are remembered from one game to the next', () => { const s = store(), a = new Seen('', s); a.add('fair'); a.add('fair'); a.add('nonsense'); assert.deepEqual(s.now, ['fair']); const b = new Seen('lake', s); assert.deepEqual(s.now, ['fair', 'lake']); assert.deepEqual(b.left, ['full', 'birds', 'journey']); assert.deepEqual(new Seen('', store({ odd: 1 })).list, []); });

test('after any ending there is another to look for, until all have been seen', () => { for (const e of ENDINGS) { const s = new Seen('', store()); s.add(e); const order = []; while (s.next(e)) { const n = s.next(e); assert.ok(!s.list.includes(n)); order.push(n); s.add(n); } assert.deepEqual(order, AFTER[e]); assert.equal(new Set([e, ...order]).size, ENDINGS.length); } });

test('the front page says how many are left, and asks only if there are any', () => { const s = new Seen('lake', store()), one = news(s); assert.match(one.title, /one of the five/); assert.match(one.text, /four others.*search for them\?/); assert.ok(one.ask); s.add('fair'); s.add('birds'); s.add('journey'); assert.match(news(s).text, /is one other.*search for it\?/); s.add('full'); assert.equal(news(s).ask, false); assert.match(news(s).title, /all five/); });

test('the new game begins with what was done and what to do now, one after the other', () => {
  const lines = script('seek', JSON.parse(readFileSync(new URL('../public/sounds/narration-seek.json', import.meta.url)))); for (const just of ENDINGS) for (const next of AFTER[just]) { const [a, b, more] = advice(lines, { just, next }); assert.ok(a && b && !more); assert.ok(b.at >= a.at + a.long); }
  const said = (just, next) => advice(lines, { just, next }).map((l) => l.text).join(' '); assert.match(said('lake', 'fair'), /puzzles were solved, and a door stood open/); assert.match(said('birds', 'lake'), /You need to do the puzzles/);
});

test('only a real errand is carried over', () => { assert.ok(isErrand({ just: 'lake', next: 'fair' })); for (const o of [null, {}, { just: 'lake', next: '' }, { just: 'x', next: 'fair' }]) assert.ok(!isErrand(o)); });
