import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TOUCHES } from '../src/world/touches.js';
import { SHOPS } from '../src/world/shops.js';
import { POCKETS } from '../src/world/pockets.js';
import { readFx } from '../src/build/touches.js';
import { TOUCH_SOUNDS } from '../src/fx/touch-sounds.js';

const rooms = [...SHOPS, ...POCKETS], fits = JSON.parse(fs.readFileSync(new URL('../src/world/shopfits.json', import.meta.url)));
test('every shop and every pub has things to touch, and no other room has', () => assert.deepEqual(Object.keys(TOUCHES).sort(), rooms.map((r) => r.id).sort()));
test('the bigger rooms have more of them', () => { const area = (id) => { const r = rooms.find((q) => q.id === id); return r.w * r.d; }; for (const [id, list] of Object.entries(TOUCHES)) assert.ok(list.length >= (area(id) > 300 ? 11 : area(id) > 200 ? 9 : 5), `${id}: ${list.length}`); });
for (const [id, list] of Object.entries(TOUCHES)) test(`${id}: each is in the room, can be told from the rest, and does something`, () => {
  const { w, d, h } = rooms.find((r) => r.id === id); assert.equal(new Set(list.map((o) => o.does)).size, list.length);
  for (const o of list) { const [x, y, z] = o.at; assert.ok(Math.abs(x) <= w / 2 && z <= 0 && z >= -d && y >= 0 && y < h, o.does); assert.ok(o.sound && TOUCH_SOUNDS[o.sound], `${o.does}: ${o.sound}`); assert.ok(o.fx || o.stir || o.lamps || o.says, `${o.does} shows nothing`); if (o.fx) readFx(o.fx); if (o.says) assert.ok(o.says.length < 90, o.says); }
});
test('nothing to touch lies on top of a shop\'s main thing', () => { for (const s of SHOPS) { const a = fits[s.id].act; for (const o of TOUCHES[s.id]) assert.ok(Math.hypot(...o.at.map((v, i) => v - a.at[i])) > 0.2, `${s.id}: ${o.does}`); } });
