import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHANCE, COOL, Clues, speakers } from '../src/clues.js';
import { CLUES, KINDS, ODDS } from '../src/world/clues.js';
import { CLUBBERS } from '../src/world/clubbers.js';
import { CAST, SPOTS } from '../src/world/regulars.js';
import { rng } from '../src/world/rng.js';

const make = (o = {}) => { const mem = { l: [], read() { return this.l; }, write(l) { this.l = [...l]; } }, r = rng(o.seed ?? 3); return new Clues({ past: () => false, beast: () => true, random: () => r.range(0, 1), store: mem, ...o }); };

test('each visit nobody to three people have a question mark, and never two of the same colour', () => {
  const c = make(), seen = new Set(); assert.ok(Math.abs(CHANCE.reduce((a, b) => a + b) - 1) < 1e-9);
  for (const venue of Object.keys(ODDS)) for (let i = 0; i < 400; i++) { c.enter(venue); const m = c.marks; assert.ok(m.length <= 3); assert.equal(new Set(m.map((q) => q.kind)).size, m.length); assert.equal(new Set(m.map((q) => q.id)).size, m.length); for (const q of m) assert.ok(speakers[venue][q.id]); seen.add(m.length); c.leave(); }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]); c.enter('clocks'); assert.equal(c.marks.length, 0);
});

test('each place has a likelihood of its own for each kind', () => {
  const c = make(), often = {}; for (const venue of Object.keys(ODDS)) { assert.ok(Math.abs(Object.values(ODDS[venue]).reduce((a, b) => a + b) - 1) < 1e-9); const n = {}; for (let i = 0; i < 1500; i++) { c.enter(venue); for (const m of c.marks) n[m.kind] = (n[m.kind] ?? 0) + 1; } often[venue] = Object.entries(n).sort((a, b) => b[1] - a[1])[0][0]; }
  assert.deepEqual(often, { tavern: 'red', roadhouse: 'purple', gastro: 'blue', glam: 'green' });
});

test('one clue a visit, and then half a minute and the door before the next', () => {
  const c = make(); const until = (v) => { do c.enter(v); while (!c.chosen.length); }; until('tavern'); const { id, kind } = c.marks[0], a = c.ask(id); assert.equal(a.kind, kind); assert.equal(a.venue, 'tavern'); assert.ok('wm'.includes(a.voice)); assert.equal(c.marks.length, 0); assert.equal(c.ask(id), null);
  c.update(COOL + 1); assert.equal(c.marks.length, 0, 'not without going out'); until('tavern'); assert.ok(c.marks.length); c.ask(c.marks[0].id); until('gastro'); assert.equal(c.marks.length, 0, 'too soon'); c.update(COOL - 1); assert.equal(c.marks.length, 0); c.update(1.01); assert.ok(c.marks.length);
});

test('nobody speaks of what is done, nor of puzzles before the Beast, and new lines come before old ones', () => {
  const c = make({ past: (a) => a === 'eye' || a === 'statue-4' }); assert.ok(!c.lines('tavern', 'red').some((l) => l.about === 'eye')); assert.ok(!c.lines('tavern', 'blue').some((l) => l.about === 'statue-4'));
  for (const v of Object.keys(ODDS)) assert.deepEqual([...new Set(make({ beast: () => false }).lines(v, 'green').map((l) => l.about))], ['beast']);
  const heard = new Set(); for (let i = 0; i < 8; i++) { do c.enter('roadhouse'); while (!c.chosen.some((m) => m.kind === 'purple')); c.left = 0; heard.add(c.ask(c.chosen.find((m) => m.kind === 'purple').id).id); } assert.equal(heard.size, 8);
});

test('there are plenty of clues, some vague and some clear, and every one is recorded as it is written', () => {
  const kept = JSON.parse(fs.readFileSync(new URL('../public/sounds/clues/clues.json', import.meta.url))); assert.ok(CLUES.length >= 100); assert.equal(Object.keys(kept).length, CLUES.length);
  for (const v of Object.keys(ODDS)) for (const k of Object.keys(KINDS)) { const l = CLUES.filter((c) => c.venue === v && c.kind === k); assert.ok(l.length >= 7); if (k !== 'purple') { assert.ok(l.some((c) => c.clear)); assert.ok(l.some((c) => !c.clear)); } }
  for (const c of CLUES) { assert.equal(kept[c.id].says, c.says, `record ${c.id} again: tools/make_clues.py`); for (const s of 'wm') { assert.ok(fs.existsSync(new URL(`../public/sounds/clues/${c.id}-${s}.mp3`, import.meta.url))); assert.ok(kept[c.id][s][1] > 1); } }
  for (const a of ['eye', 'boots', 'hat', 'doors', 'grave', 'train']) assert.ok(CLUES.some((c) => c.about === a)); for (const a of ['five', 'ten', 'eleven']) assert.ok(CLUES.some((c) => c.about === a));
});

test('everybody who can speak is there, with a model of their own', () => {
  for (const [v, all] of Object.entries(speakers)) for (const id of Object.keys(all)) { if (v === 'glam') { assert.ok(CLUBBERS[id] && !CLUBBERS[id].dances); continue; } assert.ok(CAST[v].includes(id)); }
  for (const [v, ids] of Object.entries(CAST)) { assert.ok(v === 'kebab' ? ids.length === 1 : ids.length >= 14); assert.equal(new Set(ids).size, ids.length); for (const id of ids) { assert.ok(SPOTS[v].some((s) => s.id === id)); for (const far of ['', '-far']) assert.ok(fs.existsSync(new URL(`../public/models/people/${v}-${id}${far}.json`, import.meta.url))); } }
});
