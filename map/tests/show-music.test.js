import test from 'node:test';
import assert from 'node:assert/strict';
import { ShowMusic, jig, notes, plan } from '../src/fx/show-music.js';
import { rng } from '../src/world/rng.js';

const MARKS = {
  journey: [{ doors: 0, station: 1.875, rise: 14, high: 34, words: 56 }],
  fair: [{ dance: 0, rise: 20, dusk: 45, fireworks: 54, words: 72 }, { dance: 3, rise: 11, dusk: 16, fireworks: 20.5, words: 25 }],
  full: [{ flowers: 0, scarecrows: 12, fair: 22, street: 36, globe: 50, shatter: 62 }, { flowers: 1, scarecrows: 30, fair: 34, street: 70, globe: 75, shatter: 79 }],
  opening: [{ day: 0, globe: 9, decay: 14, menu: 23 }, { day: 0, globe: 4, decay: 8, menu: 40 }],
};
const DRUMS = /^(kick|snare|tabor|jingle|crash|sweep|timpani|clap|brush)$/, SCALE = new Set([5, 7, 9, 10, 0, 2, 4]), every = Object.entries(MARKS).flatMap(([kind, list]) => list.map((marks) => [kind, marks]));

test('each part begins on its mark, whatever the times, and at a tempo you can dance to', () => {
  for (const [kind, marks] of every) { const { bars } = plan(kind, marks); for (const [name, at] of Object.entries(marks)) assert.ok(bars.some((b) => Math.abs(b.at - at) < 1e-6), `${kind} ${name}`); for (const b of bars) assert.ok(b.style === 'hush' || (b.long > 1.7 && b.long < 2.9), `${kind} ${b.style} ${b.long}`); }
  assert.throws(() => plan('fair', { dance: 0 }), /rise|missing/); assert.throws(() => plan('nope', {}));
});

test('every note is in F major, on an instrument that exists', () => {
  for (const [kind, marks] of every) { const m = Object.assign(Object.create(ShowMusic.prototype), { plan: plan(kind, marks) }); for (let n = 0; n < 60; n++) { const b = m.bar(n); if (!b) break; for (const x of notes(b, rng(n))) { assert.equal(typeof ShowMusic.prototype[x.voice], 'function', x.voice); assert.ok(x.beat >= 0 && x.beat < 4 && x.len > 0 && x.vel > 0 && Math.abs(x.pan) <= 1, `${b.style} ${x.voice} ${x.beat} ${x.pan}`); assert.ok(DRUMS.test(x.voice) || (SCALE.has(x.midi % 12) && x.midi >= 33 && x.midi <= 101), `${b.style} ${x.voice} ${x.midi}`); } } }
});

test('the jig fills every bar, and nothing is left ringing when the glass breaks', () => {
  for (let i = 0; i < 16; i++) assert.ok(Math.abs(jig(i).reduce((s, [, , l]) => s + l, 0) - 4) < 1e-9);
  const last = plan('full', MARKS.full[0]).bars.filter((b) => b.style === 'globe').at(-1); for (const x of notes(last, rng(1))) if (!/bell|timpani/.test(x.voice)) assert.ok(x.beat + x.len <= 4, x.voice);
});

function perform(kind, marks, scene, seconds, from = 0) {
  const m = Object.assign(Object.create(ShowMusic.prototype), { ctx: { currentTime: 0 }, random: rng(2), on: true, n: null, next: null, played: [], count: 0, marks, plan: plan(kind, marks), sag() {}, play(v, midi, at) { assert.ok(at >= this.ctx.currentTime); const b = this.bar(this.n); if (began.at(-1)?.next !== this.next) began.push({ style: b.style, i: b.i, at: b.at, next: this.next }); } }), began = []; let beat = 0;
  for (let t = from; t < seconds; t += 0.05) { m.ctx.currentTime = t; const s = scene(t); if (s !== null) m.update(s); assert.ok(m.beat >= beat - 1e-9, 'beats only go forward'); beat = m.beat; } return began;
}

test('it keeps to the marks, also on a slow machine and when it joins half way', () => {
  for (const [kind, marks] of every) for (const [name, scene, from] of [['steady', (t) => t, 0], ['slow', (t) => t * 0.85, 0], ['late', (t) => t, 7.3], ['stalled', (t) => (t < 10 ? t : t < 14 ? null : t - 4), 0]]) {
    const b = perform(kind, marks, scene, 130, from); assert.ok(b.length, `${kind} ${name}`); const back = name === 'slow' ? (t) => t * 0.85 : name === 'stalled' ? (t) => (t < 14 ? t : t - 4) : (t) => t, firsts = b.filter((x) => x.i === 0 && x.at > (name === 'stalled' ? 24 : from + 3));
    for (const x of firsts) assert.ok(Math.abs(back(x.next) - x.at) < (name === 'steady' || name === 'late' ? 0.08 : 1.2), `${kind} ${name} ${x.style}: ${back(x.next)} for ${x.at}`);
  }
});

test('the endings go on for ever and the opening ends', () => {
  assert.ok(perform('fair', MARKS.fair[0], (t) => t, 300).at(-1).next > 297); assert.ok(perform('full', MARKS.full[0], (t) => t, 300).at(-1).next > 297); assert.ok(perform('opening', MARKS.opening[0], (t) => t, 60).at(-1).next < 26);
});
