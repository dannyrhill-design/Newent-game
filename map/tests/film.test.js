import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FILM, stages } from '../src/world/film.js';

test('the film goes from day to globe to decay to menu, with time to see each', () => {
  const marks = [FILM.day, FILM.globe, FILM.decay, FILM.menu]; assert.equal(marks[0], 0);
  for (let i = 1; i < marks.length; i++) assert.ok(marks[i] - marks[i - 1] >= 4, `mark ${i} comes too soon`);
});

test('no globe and no decay at first, all of both by the menu, and nothing goes backwards', () => {
  const first = stages(0), last = stages(FILM.menu); assert.equal(first.globe, 0); assert.equal(first.rot, 0); assert.ok(last.globe > 0.999 && last.rot > 0.999);
  let was = first; for (let t = 0; t <= FILM.menu + 2; t += 0.1) { const s = stages(t); assert.ok(s.globe >= was.globe - 1e-9 && s.rot >= was.rot - 1e-9, `at ${t.toFixed(1)} s`); was = s; }
  assert.ok(stages(FILM.globe - 0.01).globe < 0.01, 'no globe before its time'); assert.ok(stages(FILM.decay - 0.01).rot < 0.01, 'no decay before the globe'); assert.ok(stages(FILM.decay).globe > 0.9, 'the globe is closed when the decay begins');
});
