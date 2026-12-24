import test from 'node:test';
import assert from 'node:assert/strict';
import { FinaleMusic, bar, BAR, FIREWORK, FIRST, ROUND } from '../src/fx/finale-music.js';
import { rng } from '../src/world/rng.js';

const DRUMS = /^(kick|snare|tabor|jingle|crash|sweep|timpani)$/, all = Array.from({ length: 2 * ROUND - FIRST }, (_, i) => FIRST + i);

test('every bar has music, in F major, on instruments that exist', () => {
  const scale = new Set([5, 7, 9, 10, 0, 2, 4]);
  for (const n of all) for (const x of bar(n, rng(1))) { assert.equal(typeof FinaleMusic.prototype[x.voice], 'function', x.voice); assert.ok(x.beat >= 0 && x.beat < 4 && x.len > 0 && x.vel > 0 && Math.abs(x.pan) <= 1, `${n} ${x.voice}`); assert.ok(DRUMS.test(x.voice) || (scale.has(x.midi % 12) && x.midi >= 33 && x.midi <= 99), `${n} ${x.voice} ${x.midi}`); }
});

test('the first firework and the words each meet the start of a phrase', () => { assert.ok(FIREWORK + FIRST * BAR >= 0 && FIREWORK + FIRST * BAR < BAR); assert.equal(FIREWORK + 8 * BAR, 62); });

/** Play it against a clock that can stall, and note when each bar began. */
function perform(scene, seconds) {
  const m = Object.create(FinaleMusic.prototype), began = []; Object.assign(m, { ctx: { currentTime: 0 }, random: rng(2), on: true, n: FIRST, next: null, play(voice, midi, at) { if (began.at(-1)?.n !== this.n || began.at(-1).next !== this.next) began.push({ n: this.n, next: this.next }); assert.ok(at >= this.ctx.currentTime); } });
  for (let t = 0; t < seconds; t += 0.05) { m.ctx.currentTime = t; const s = scene(t); if (s !== null) m.update(s); } return began;
}

test('it keeps time, and goes round without a gap', () => {
  const b = perform((t) => t, 300); for (let i = 1; i < b.length; i++) { assert.equal(b[i].n, b[i - 1].n + 1); assert.ok(Math.abs(b[i].next - b[i - 1].next - BAR) < 0.02); }
  assert.ok(Math.abs(b.find((x) => x.n === 0).next - FIREWORK) < 0.03); assert.ok(b.at(-1).n > 4 * ROUND);
});

test('on a slow machine the tune still waits for the first firework', () => {
  const slow = perform((t) => t * 0.8, 90); assert.ok(Math.abs(slow.find((x) => x.n === 0).next * 0.8 - FIREWORK) < 0.5, `${slow.find((x) => x.n === 0).next * 0.8}`);
  const stall = perform((t) => (t < 20 ? t : t < 25 ? null : t - 5), 90); assert.ok(Math.abs(stall.find((x) => x.n === 0).next - 5 - FIREWORK) < 0.3, `${stall.find((x) => x.n === 0).next}`);
});
