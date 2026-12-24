import test from 'node:test';
import assert from 'node:assert/strict';
import { Whisperers, HEARING, lips, speaking } from '../src/world/whisperers.js';
import fs from 'node:fs';
import { rng } from '../src/world/rng.js';

const grove = Array.from({ length: 60 }, (_, i) => ({ x: (i % 10) * 5 - 22, y: 1.8, z: Math.floor(i / 10) * 5 - 12 }));
function listen(ear, yaw, trees, seconds = 300, seed = 1) { const w = new Whisperers(rng(seed)), out = []; for (let t = 0; t < seconds; t += 0.05) { const s = w.update(0.05, ear, yaw, trees, 14); if (s) { out.push({ ...s, t }); w.lasts(1.6); } } return out; }

test('trees near you whisper often, one at a time each, and never more than two at once', () => {
  const said = listen({ x: 0, z: 0 }, 0, grove); assert.ok(said.length > 50 && said.length < 220, `${said.length} in five minutes`);
  for (const s of said) { assert.ok(Math.hypot(s.tree.x, s.tree.z) <= HEARING); assert.ok(s.near >= 0 && s.near <= 1); assert.ok(!said.some((o) => o !== s && o.tree === s.tree && o.t >= s.t && o.t < s.t + 1.5)); assert.ok(said.filter((o) => o.t <= s.t && o.t > s.t - 1.5).length <= 2); }
  assert.ok(new Set(said.map((s) => s.tree)).size > 15); assert.ok(new Set(said.map((s) => s.phrase)).size > 8);
});

test('the wood is silent once you have left it, and with no trees', () => {
  assert.equal(listen({ x: 200, z: 0 }, 0, grove).length, 0); assert.equal(listen({ x: 0, z: 0 }, 0, []).length, 0);
});

test('more whispers come from behind you, and some are passed from tree to tree', () => {
  const ring = Array.from({ length: 24 }, (_, i) => ({ x: Math.cos(i * 0.2618 + 0.1) * 8, y: 2, z: Math.sin(i * 0.2618 + 0.1) * 8 })), said = listen({ x: 0, z: 0 }, 0, ring, 1500);
  const behind = said.filter((s) => s.tree.z > 0).length; assert.ok(behind > said.length * 0.52, `${behind} of ${said.length}`); // facing yaw 0 looks along -z
  assert.ok(said.some((s, i) => i && said[i - 1].phrase === s.phrase && s.t - said[i - 1].t < 3.4 && s.tree !== said[i - 1].tree));
});

test('the phrases are there, with the ones asked for coming up most', () => {
  const all = JSON.parse(fs.readFileSync(new URL('../public/sounds/whispers.json', import.meta.url))), often = new Set(all.filter((p) => p.often).map((p) => p.says));
  assert.deepEqual([...often], ['Titmouse.', 'Chaka Khan.', 'Smell my socks.']); assert.ok(new Set(all.map((p) => p.says)).size >= 20); for (const p of all) assert.ok(p.data.length > 8000 && p.lead > 1, p.says);
});

test('a face speaks its words: still in the pauses, open on the syllables, awake only while it talks', () => {
  const rate = 8000, sound = Float32Array.from({ length: rate * 3 }, (_, i) => { const t = i / rate, on = t < 1 ? 0.1 : [[1, 1.2], [1.5, 1.8], [2.1, 2.3]].some(([a, b]) => t >= a && t < b) ? 0.8 : 0.02; return on * Math.sin(i * 1.7); }), mouth = lips(sound, rate, 1);
  assert.ok(speaking(1.1, 1, mouth).open > 0.7 && speaking(1.65, 1, mouth).open > 0.7); assert.ok(speaking(1.35, 1, mouth).open < 0.12 && speaking(1.95, 1, mouth).open < 0.12);
  assert.equal(speaking(-0.8, 1, mouth).here, 0); assert.ok(speaking(0.9, 1, mouth).here > 0.95 && speaking(2.2, 1, mouth).here > 0.95); assert.equal(speaking(4.2, 1, mouth).here, 0);
});
