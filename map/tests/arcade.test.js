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
import { TUNING } from '../src/tuning.js';
const ODDS = TUNING.coinOdds, RED = TUNING.redOdds;
import { registerHooks } from 'node:module';
import { Purse } from '../src/purse.js';
import { rng } from '../src/world/rng.js';

// the machines draw with pictures, which there are none of here
registerHooks({ load: (url, context, next) => (url.endsWith('.webp') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) }); globalThis.Image ??= class { decode() { return Promise.resolve(); } };
const { Cabinet } = await import('../src/arcade/cabinet.js'), { Fruit } = await import('../src/arcade/fruit.js');

const HOLDERS = { // ways to play: which reels to hold before the next spin
  never: () => [], pairs: (r) => [0, 1, 2].filter((i) => r.pair[i]), one: () => [1], anything: (r) => [0, 1, 2].filter(() => r.random() < 0.5),
};
test('a fruit machine pays a gold coin one go in eight, however it is played', () => {
  assert.equal(ODDS, 8); for (const reel of REELS) { assert.equal(reel.length, STRIP); for (let k = 0; k < KINDS; k++) assert.ok(reel.includes(k)); }
  for (const [name, holds] of Object.entries(HOLDERS)) {
    const r = new Reels(rng(7)), N = 40000; let won = 0, nudged = 0; for (let i = 0; i < N; i++) { r.begin(); let w = false; while (r.spins && !w) { if (r.spins < SPINS) for (const q of holds(r)) if (!r.held[q]) r.hold(q); r.spin(); w = r.win; } if (r.due !== null) { assert.ok(!w); assert.ok(r.nudge() !== null && r.win); w = true; nudged++; } assert.equal(w, r.wins > 0); won += w; }
    assert.ok(Math.abs(won / N - 1 / 8) < 0.006, `${name}: ${won / N}`); assert.ok(nudged > 0);
  }
});
test('a held reel stays where it is, and all three cannot be held', () => {
  const r = new Reels(rng(3)); r.begin(); const a = r.face(0); r.hold(0); r.spin(); assert.equal(r.face(0), a); assert.ok(!r.held.some(Boolean)); r.at = [2, 0, 3]; assert.ok(r.win); r.hold(0); r.hold(1); assert.equal(r.hold(2), false); r.held.fill(false); r.at = [0, 0, 0]; r.hold(0); r.hold(1); assert.deepEqual(r.held, [false, true, false]);
});

const quietly = { sfx() {}, play() {}, stop() {} }, press = (k) => ({ down: {}, hit: k ? { [k]: true } : {} }), pocket = (tokens) => { const p = new Purse({ read: () => ({ tokens }), write() {} }); return { p, slot: { left: () => p.tokens, pay: () => p.spend('tokens'), prize: () => p.add('coins') } }; };
test('every game on an arcade machine takes one token, and so does going on after losing', () => {
  const { p, slot } = pocket(3), c = Object.assign(new Cabinet(null, { id: 'x', first: [], tunes: {} }), { slot, begin() {}, resume() {}, step() {} });
  c.update(1, press(), quietly); assert.equal(p.tokens, 3); c.update(0.1, press('start'), quietly); assert.equal(c.mode, 'play'); assert.equal(p.tokens, 2); c.update(0.1, press('a'), quietly); assert.equal(p.tokens, 2, 'playing costs nothing more');
  for (const left of [1, 0]) { c.lost(); c.update(2, press(), quietly); c.update(0.1, press('start'), quietly); assert.equal(c.mode, 'play'); assert.equal(p.tokens, left); }
  c.lost(); c.update(2, press(), quietly); c.update(0.1, press('start'), quietly); assert.equal(c.mode, 'continue'); assert.equal(p.tokens, 0); c.go('title'); c.update(1, press(), quietly); c.update(0.1, press('start'), quietly); assert.equal(c.mode, 'title');
});
test('every go on a fruit machine takes one token, and none is played without', () => {
  const { p, slot } = pocket(400), f = Object.assign(new Fruit(null, 'tavern'), { slot }); let goes = 0, was = 'rest';
  for (let i = 0; i < 400000 && (p.tokens || f.mode !== 'rest'); i++) { const before = p.tokens; f.update(1 / 20, press(i % 3 ? null : 'start'), quietly); if (was === 'rest' && f.mode === 'spin') { goes++; assert.equal(p.tokens, before - 1); } else assert.equal(p.tokens, before); was = f.mode; }
  assert.equal(goes, 400); assert.equal(p.tokens, 0); assert.equal(p.coins, f.won); assert.ok(p.coins > 20 && p.coins < 85, `${p.coins}`); for (let i = 0; i < 40; i++) f.update(1 / 20, press('start'), quietly); assert.equal(f.mode, 'rest');
});

test('one go in a hundred drops a red token, however the reels fall, and it is kept', () => {
  assert.equal(RED, 100); const r = new Reels(rng(11)), N = 60000; let red = 0, both = 0; for (let i = 0; i < N; i++) { r.begin(); if (r.red) { red++; if (r.wins) both++; } }
  assert.ok(Math.abs(red / N - 0.01) < 0.0015, `${red} in ${N}`); assert.ok(both > 0 && both < red / 4, 'it has nothing to do with the gold coins');
  let kept = null; const store = { read: () => kept, write: (o) => (kept = o) }, p = new Purse(store); p.add('reds'); assert.equal(new Purse(store).reds, 1); p.forget(); assert.equal(new Purse(store).reds, 0);
});
