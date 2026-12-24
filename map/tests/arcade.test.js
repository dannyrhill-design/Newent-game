import test from 'node:test';
import assert from 'node:assert/strict';
import * as songs from '../src/arcade/songs.js';
import { Synth, pitch } from '../src/arcade/synth.js';

test('every arcade tune keeps time and only uses notes there are', () => {
  for (const [name, s] of Object.entries(songs)) {
    for (const part of ['lead', 'second']) for (const [i, bar] of (s[part] || []).entries()) { const n = bar.split(/\s+/); assert.equal(n.length, 16, `${name} ${part} bar ${i + 1}`); for (const q of n) if (q !== '.' && q !== '-') assert.ok(pitch(q) > 60 && pitch(q) < 4000, `${name}: ${q}`); }
    for (const p of [s.bass, s.comp].flat()) assert.equal(p.length, 16, `${name}: ${p}`);
    for (const line of s.drums.flatMap((d) => d.split('/'))) assert.equal(line.length, 17, `${name}: ${line}`);
  }
});
test('the arcade machines are silent, not broken, without a sound card', () => {
  const s = new Synth(null); s.play(songs.beast); s.tick(); s.sfx('roar'); s.drone('engine')(80, 0.1); s.close();
});
import { Reels, REELS, STRIP, KINDS, SPINS } from '../src/arcade/reels.js';
import { rng } from '../src/world/rng.js';

/** One go on the fruit machine: hold a pair when there is one, and use a nudge when it helps. */
function go(r) {
  r.begin(); while (r.spins) { const p = r.pair; if (r.spins < SPINS && p.some(Boolean)) p.forEach((v, i) => v && !r.held[i] && r.hold(i)); r.spin(); if (r.win) return true; }
  while (r.nudges) { const p = r.pair, odd = p.indexOf(false), want = p.some(Boolean) ? r.face(p.indexOf(true)) : null; let k = odd; for (let i = 0; i < 3 && want === null; i++) if (r.face((i + 1) % 3) === r.face(i, -1)) k = i; r.nudge(want === null && k < 0 ? 0 : k); if (r.win) return true; }
  return false;
}
test('a fruit machine pays a gold coin for three alike, about one go in three', () => {
  for (const reel of REELS) { assert.equal(reel.length, STRIP); for (let k = 0; k < KINDS; k++) assert.ok(reel.includes(k)); }
  const r = new Reels(rng(7)); let won = 0; for (let i = 0; i < 20000; i++) won += go(r); assert.ok(won / 20000 > 0.26 && won / 20000 < 0.42, `${won / 20000}`); console.log(`# a good player wins ${((won / 20000) * 100).toFixed(1)}% of goes`);
  const lazy = new Reels(rng(8)); let some = 0; for (let i = 0; i < 20000; i++) { lazy.begin(); let w = false; while (lazy.spins && !w) { lazy.spin(); w = lazy.win; } some += w; } assert.ok(some / 20000 < 0.15, `${some / 20000}`);
});
test('a held reel stays where it is, and all three cannot be held', () => {
  const r = new Reels(rng(3)); r.begin(); const a = r.face(0); r.hold(0); r.spin(); assert.equal(r.face(0), a); assert.ok(!r.held.some(Boolean)); r.hold(0); r.hold(1); assert.equal(r.hold(2), false); r.nudges = 1; const above = r.face(2, -1); assert.ok(r.nudge(2)); assert.equal(r.face(2), above); assert.ok(!r.nudge(2));
});
