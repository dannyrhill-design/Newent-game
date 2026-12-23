import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Moods, MOOD_NAMES } from '../src/world/moods.js';
import { Score, SCORE } from '../src/fx/score.js';
import { rng } from '../src/world/rng.js';

const moods = new Moods(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url))));
const most = (x, z, room) => Object.entries(moods.at(x, z, room)).sort((a, b) => b[1] - a[1])[0][0];

test('each part of Newent has its own mood', () => {
  assert.equal(most(8, -10), 'square'); assert.equal(most(-92, -71), 'square');
  assert.equal(most(97, -112), 'church'); assert.equal(most(-700, 330), 'church', 'the cemetery');
  assert.equal(most(180, -290), 'lake'); assert.equal(most(-228, -512), 'railway');
  assert.equal(most(-90, 400), 'homes'); assert.equal(most(700, 900), 'fields');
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
  assert.deepEqual(Object.keys(SCORE).sort(), [...MOOD_NAMES].sort());
});

/** Run the composer as the page does, a quarter of a second at a time. */
function compose(seed, seconds, shares) { const s = new Score(rng(seed)), out = []; for (let t = 0; t < seconds; t += 0.25) out.push(...s.advance(t + 0.6, shares(t)).map((n) => ({ ...n, due: t }))); return out; }

test('every mood keeps playing, slowly, and never the same twice', () => {
  for (const mood of MOOD_NAMES) {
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
