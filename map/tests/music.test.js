import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Moods, MOOD_NAMES } from '../src/world/moods.js';
import { Score, SCORE } from '../src/fx/score.js';
import { SONGS, DRUMS, Band } from '../src/fx/songs.js';
import { Music, pubIn } from '../src/fx/music.js';
import { waltz } from '../src/fx/organ.js';
import { GROUNDS } from '../src/world/grounds.js';
import { rng } from '../src/world/rng.js';

const moods = new Moods(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url))));
const most = (x, z, room) => Object.entries(moods.at(x, z, room)).sort((a, b) => b[1] - a[1])[0][0];

test('each part of Newent has its own mood', () => {
  assert.equal(most(8, -10), 'square'); assert.equal(most(-92, -71), 'square');
  assert.equal(most(97, -112), 'church'); assert.equal(most(-700, 330), 'church', 'the cemetery');
  assert.equal(most(78, -252), 'lake'); assert.equal(most(-228, -512), 'railway');
  assert.equal(most(-90, 400), 'homes'); assert.equal(most(700, 900), 'fields');
  for (const [g, m] of [['fayre', 'fayre'], ['mews', 'birds'], ['butts', 'scarecrows'], ['crofts', 'scarecrows'], ['halt', 'railway']]) assert.equal(most(...GROUNDS[g].at), m, g);
  assert.equal(most(-50, -38, 'The Circle Club'), 'club'); assert.equal(most(90, -115, "St Mary's Church"), 'church');
});

test('moods add up to one and never jump as you walk', () => {
  for (let z = -900; z <= 1100; z += 100) {
    let last = null;
    for (let x = -950; x <= 950; x += 2) {
      const m = moods.at(x, z); assert.ok(Math.abs(Object.values(m).reduce((s, v) => s + v, 0) - 1) < 1e-9);
      if (last) for (const n of MOOD_NAMES) assert.ok(Math.abs(m[n] - last[n]) < 0.09, `${n} jumps at ${x},${z}`);
      last = m;
    }
  }
});

test('any two moods share a scale, so they can sound together', () => {
  const scale = new Set([5, 7, 9, 10, 0, 2, 4]); // F major
  for (const [mood, m] of Object.entries(SCORE)) for (const c of m.chords) { assert.equal(c.length, 8); for (const n of c) assert.ok(scale.has(n % 12), `${mood}: ${n}`); }
  assert.deepEqual([...Object.keys(SCORE), ...Object.keys(SONGS)].sort(), [...MOOD_NAMES].sort());
  for (const mood of Object.keys(SONGS)) for (let seed = 0; seed < 40; seed++) for (const b of SONGS[mood](rng(seed)).bars) for (const n of b.notes) if (!DRUMS.has(n.voice)) assert.ok(scale.has(n.midi % 12) && n.midi >= 29 && n.midi <= 96, `${mood}: ${n.voice} ${n.midi}`);
});

/** Run the composer as the page does, a quarter of a second at a time. */
function compose(seed, seconds, shares) { const s = new Score(rng(seed)), out = []; for (let t = 0; t < seconds; t += 0.25) out.push(...s.advance(t + 0.6, shares(t)).map((n) => ({ ...n, due: t }))); return out; }

test('every mood keeps playing, slowly, and never the same twice', () => {
  for (const mood of Object.keys(SCORE)) {
    const a = compose(1, 600, () => ({ [mood]: 1 })), b = compose(2, 600, () => ({ [mood]: 1 }));
    assert.ok(a[0].at < 4, `${mood} is slow to start`); assert.ok(a.length > 60 && a.length < 1000, `${mood}: ${a.length} notes`);
    for (let i = 0; i < a.length; i++) { assert.ok(a[i].at >= a[i].due - 0.001 && a[i].at < a[i].due + 0.61, 'notes are handed over on time'); if (i) assert.ok(a[i].at - a[i - 1].at < 26, `${mood} falls silent at ${a[i - 1].at}`); }
    assert.notDeepEqual(a.map((n) => n.midi), b.map((n) => n.midi));
    const half = (from) => a.filter((n) => n.at >= from && n.at < from + 300).map((n) => n.midi); assert.notDeepEqual(half(0), half(300));
  }
});

test('a new place is heard soon after you arrive, and the old one stops', () => {
  const notes = compose(3, 120, (t) => (t < 60 ? { square: 1 } : { lake: 1 }));
  assert.ok(notes.find((n) => n.mood === 'lake').at < 65); assert.ok(!notes.some((n) => n.mood === 'square' && n.at > 61)); assert.ok(!notes.some((n) => n.mood === 'lake' && n.at < 60));
});

test('coming back to a hidden tab does not play everything that was missed', () => {
  const s = new Score(rng(4)); s.advance(0.6, { lake: 1 }); s.advance(1, { lake: 1 });
  assert.ok(s.advance(900, { lake: 1 }).length < 4);
});

test('each pub has its own band, which starts when you come in and stops when you leave', () => {
  assert.equal(most(40, -25, 'The George Hotel'), 'george'); assert.equal(most(40, -25, 'The Black Dog'), 'blackdog'); assert.equal(most(40, -25, 'The Red Lion'), 'redlion');
  for (const mood of Object.keys(SONGS)) {
    const notes = compose(6, 90, (t) => (t < 60 ? { [mood]: 1 } : { square: 1 })), band = notes.filter((n) => n.mood === mood);
    assert.ok(band[0].at < 2, `${mood} is slow to start`); assert.ok(band.at(-1).at < 61); assert.ok(notes.some((n) => n.mood === 'square'));
    for (const n of band) assert.ok(n.at >= n.due - 0.001 && n.at < n.due + 0.61 && n.len > 0.05, `${mood}: ${n.voice} at ${n.at}`);
  }
});

test('pub songs last a few minutes at most, and each one is new', () => {
  for (const mood of Object.keys(SONGS)) {
    const seen = new Set();
    for (let seed = 0; seed < 30; seed++) { const s = SONGS[mood](rng(seed)), beats = s.bars.reduce((n, b) => n + b.beats, 0), secs = beats * 60 / s.bpm; assert.ok(secs > 45 && secs < 240, `${mood}: ${secs} s`); seen.add(JSON.stringify(s.bars.map((b) => b.notes.map((n) => n.midi)))); for (const b of s.bars) for (const n of b.notes) assert.ok(n.beat >= 0 && n.beat < b.beats + 0.2); }
    assert.ok(seen.size > 27, `${mood} repeats itself`);
  }
  const b = new Band('redlion', rng(2)); let last = 0; for (let t = 0; t < 600; t += 0.25) for (const n of b.advance(t, t + 0.25, true)) { assert.ok(n.at - last < 9, 'the band stops for too long'); last = n.at; }
});

test('the organ always has a waltz ready: three beats to the bar, bass on the first', () => {
  for (let seed = 0; seed < 40; seed++) { const bars = waltz(rng(seed)); assert.equal(bars.length, 8); for (const b of bars) { assert.ok(b.some((n) => n.part === 'bass' && n.beat === 0)); assert.ok(b.some((n) => n.part === 'tune')); for (const n of b) assert.ok(n.beat >= 0 && n.beat < 3 && n.len > 0); } }
});

test('you are in a pub in each of the three, and nowhere else', () => {
  assert.equal(pubIn(moods.at(40, -25, 'The George Hotel')), 'george'); assert.equal(pubIn(moods.at(40, -25, 'The Black Dog')), 'blackdog'); assert.equal(pubIn(moods.at(40, -25, 'The Red Lion')), 'redlion');
  assert.equal(pubIn(moods.at(40, -25, 'Chamber 22')), 'glam'); for (const room of [undefined, 'The Circle Club', "St Mary's Church"]) assert.equal(pubIn(moods.at(40, -25, room)), null); assert.equal(pubIn({}), null);
});

test('every voice written for is an instrument that exists', () => {
  const voices = new Set(Object.values(SCORE).flatMap((m) => m.loops.map((l) => l.voice))); for (const mood of Object.keys(SONGS)) for (let seed = 0; seed < 10; seed++) for (const b of SONGS[mood](rng(seed)).bars) for (const n of b.notes) voices.add(n.voice);
  for (const v of voices) assert.equal(typeof Music.prototype[v], 'function', v);
});

test('the beat can be danced to: it only goes forward, at the tempo of the song', () => {
  const b = new Band('glam', rng(3)); let last = 0, moving = 0; assert.equal(b.beatAt(0), 0);
  for (let t = 0; t < 400; t += 0.05) { b.advance(t, t + 0.6, true); const now = b.beatAt(t), step = now - last; assert.ok(step >= -1e-9 && step < 0.25, `${step} at ${t}`); if (step > 0.04) moving++; last = now; }
  assert.ok(moving > 7500, `${moving}`); assert.ok(last > 400 && last < 800);
});

test('the club band is funk: a guitar on every sixteenth, a drum on every beat, and people shouting', () => {
  for (let seed = 0; seed < 30; seed++) {
    const { bars, bpm } = SONGS.glam(rng(seed)), shouts = bars.filter((b) => b.notes.some((n) => ['hey', 'hah', 'yow'].includes(n.voice))); assert.ok(bpm >= 112 && bpm <= 121); assert.ok(shouts.length > bars.length / 3, `${shouts.length} of ${bars.length}`);
    for (const b of bars.slice(0, -1)) {
      const on = (voices) => new Set(b.notes.filter((n) => voices.includes(n.voice) && n.pan <= 0).map((n) => Math.floor(n.beat * 4 + 0.01)));
      assert.equal(on(['chank', 'damp']).size, 16); for (const i of [0, 4, 8, 12]) assert.ok(on(['boom']).has(i));
    }
  }
});
