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
