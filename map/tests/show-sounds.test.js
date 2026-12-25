import test from 'node:test';
import assert from 'node:assert/strict';
import { ShowSounds, TownSounds } from '../src/fx/show-sounds.js';

/** An audio context that only checks what it is told: real ones throw at a time in the past or a curve to zero. */
function stage() {
  const seen = { nodes: 0 }, ok = (...v) => { for (const x of v) assert.ok(Number.isFinite(x), `${v}`); }, param = () => ({ value: 0, setValueAtTime: (v, t) => ok(v, t), linearRampToValueAtTime: (v, t) => ok(v, t), exponentialRampToValueAtTime: (v, t) => { ok(v, t); assert.ok(v > 0); }, setTargetAtTime: (v, t, k) => { ok(v, t, k); assert.ok(k > 0); } });
  const node = () => { seen.nodes++; const n = { connect: (to) => to, disconnect() {}, start: (t = 0) => { ok(t); assert.ok(t >= 0); }, stop: (t = 0) => ok(t) }; for (const p of ['gain', 'frequency', 'Q', 'pan', 'detune']) n[p] = param(); return n; };
  const ctx = { currentTime: 5, createGain: node, createOscillator: node, createBufferSource: node, createBiquadFilter: node, createStereoPanner: node }, sound = { ctx, cabinet: node(), white: {}, brown: {}, from: () => ({ k: 0.5, pan: 0.2 }), burst: (b, type, f0, f1, peak, dur, pan = 0, attack = 0.004, delay = 0) => { ok(f0, f1, peak, dur, pan, attack, delay); assert.ok(f1 > 0 && peak > 0 && dur > attack && delay >= 0, `${[f0, f1, peak, dur, attack, delay]}`); seen.nodes++; }, slide: (t, f0, f1, peak, dur, pan = 0, delay = 0, attack = 0.02) => { ok(f0, f1, peak, dur, pan, delay, attack); assert.ok(dur > attack && delay >= 0); seen.nodes++; } };
  return { seen, sound, ctx };
}

test('every sound of the scenes can be made', () => {
  for (let k = 0; k < 10; k++) for (const act of [(s) => s.flower(k % 5, 0.3), (s) => s.wings(-0.4), (s) => s.cheer(0.5), (s) => s.laugh(), (s) => s.crack(0.2), (s) => s.shatter(), (s) => s.globe(), (s) => s.freeze(9), (s) => s.bloom(), (s) => { s.crowd(0.8); s.thaw(0.5); for (let i = 0; i < 100; i++) s.update(0.05); }]) { const { seen, sound } = stage(), s = new ShowSounds(sound), before = seen.nodes; act(s); assert.ok(seen.nodes > before); }
});

test('the doorway and the big top can be heard in the town, and wait for sound to be allowed', () => {
  for (const act of [(s) => s.rise({ x: 1, z: 2 }, 6), (s) => s.thud({ x: 1, z: 2 }), (s) => s.tent({ x: 1, z: 2 }, 6), (s) => s.tent({ x: 1, z: 2 }, 3, 0.25)]) { const { seen, sound } = stage(), before = seen.nodes; act(new TownSounds(sound)); assert.ok(seen.nodes > before); act(new TownSounds({ ...sound, ctx: undefined })); }
});
