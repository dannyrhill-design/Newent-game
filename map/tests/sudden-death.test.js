import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COUNT, CROWN, DOOM, FINAL, FLASH, LINES, hail, scene } from '../src/foodfight/doom.js';
import { HALL } from '../src/foodfight/hall.js';
import { Match, RULES } from '../src/foodfight/rules.js';
import { SAYS } from '../src/foodfight/says.js';
import { AHEAD, Drums, STEPS, struck } from '../src/fx/drums.js';
import { MENU } from '../src/fx/menu-music.js';
import { Physics } from '../src/world/physics.js';
import { rng } from '../src/world/rng.js';

test('the last round begins on the drop of its record, ten seconds of countdown after the break', () => {
  const m = new Match(new Physics([]), { random: rng(4) }), play = (id) => { while (m.phase !== 'play') m.update(1 / 30); m.play = () => {}; for (const f of m.all) f.score = 0; m.get(id).score = 5; m.flying.length = 0; m.left = 0.001; m.update(1 / 30); };
  for (const id of ['lips', 'lips', 'horse', 'horse']) { play(id); assert.ok(!m.doom); assert.ok(m.left <= RULES.pause); }
  play('event'); assert.ok(m.doom); let t = 0; while (m.phase === 'break') { m.update(1 / 60); t += 1 / 60; } assert.ok(Math.abs(t - DOOM.end) < 0.05); assert.ok(m.sudden && !m.doom); while (m.phase === 'intro') { m.update(1 / 60); t += 1 / 60; }
  assert.ok(Math.abs(t - DOOM.press - FINAL.drop) < 0.1, `${t}`); assert.equal(COUNT, 10); play('blob'); assert.equal(m.phase, 'end'); assert.ok(m.left > RULES.end + CROWN - 0.1, 'the crowd first, then the winner');
});
test('the Forsaken says all four things, one after another, before the button is pressed', () => {
  const long = JSON.parse(fs.readFileSync(new URL('../public/foodfight/voices/voices.json', import.meta.url), 'utf8')); let end = DOOM.taunt;
  for (const l of LINES) { assert.ok(SAYS[l.id]); assert.ok(l.at >= end - 1e-9, l.id); end = l.at + long[l.id] - 0.95; /* the hall's echo may run on under the next */ assert.ok(fs.existsSync(new URL(`../public/foodfight/voices/${l.id}.mp3`, import.meta.url))); } assert.ok(end < DOOM.desk && DOOM.desk < DOOM.press - 1); assert.ok(long.crowd > CROWN);
});
test('the camera stays inside the hall, and nothing flashes fast', () => {
  const button = [-0.17, 6.9, -15.6]; for (let t = DOOM.enough; t <= DOOM.end; t += 0.05) { const v = scene(t, button); assert.ok([...v.at, ...v.to, v.fov, v.tilt, v.rush].every(Number.isFinite)); assert.ok(Math.abs(v.at[0]) < HALL.hx && Math.abs(v.at[2]) < HALL.hz && v.at[1] > 0.5, `${t}: ${v.at}`); }
  for (let l = CROWN; l >= 0; l -= 0.1) { const v = hail(l); assert.ok(Math.abs(v.at[0]) < HALL.hx && Math.abs(v.at[2]) < HALL.hz); } assert.ok(FLASH < 1.5); assert.ok(1 / FINAL.beat < 3);
});
test('the drums of a scarecrow: on the beat, busier as life goes, and silent once you are clear', () => {
  const count = (life) => Array.from({ length: STEPS }, (_, n) => struck(n, life).length).reduce((a, b) => a + b); assert.equal(struck(0)[0][0], 'press'); assert.ok(count(100) < count(50) && count(50) < count(20));
  const c = { currentTime: 1, createGain: () => ({ gain: { cancelScheduledValues() {}, setTargetAtTime(v) { this.to = v; } }, connect: (o) => o }), createWaveShaper: () => ({ connect: (o) => o }) }, hits = [], m = { ctx: c, town: {}, far: {}, thump: (t) => hits.push(t), puff: (t) => hits.push(t), struck: () => c.createGain(), tone() {} }, d = new Drums(m);
  d.update(false, 80); assert.equal(hits.length, 0); const run = (on, s) => { for (let i = 0; i < s * 60; i++) { c.currentTime += 1 / 60; d.update(on, 80); } }; run(true, 4); assert.ok(hits[0] < 1.1, 'at once'); assert.ok(hits.every((t, i) => t >= 1 && (!i || t >= hits[i - 1] - 0.2))); assert.equal(d.out.gain.to, 0.6);
  run(false, 2); assert.equal(d.out.gain.to, 0); const n = hits.length; run(false, 3); assert.equal(hits.length, n); c.currentTime += 60; d.update(true, 80); assert.ok(hits.length - n < 20 && hits.at(-1) < c.currentTime + AHEAD + 0.1, 'a page that slept does not catch up');
});
test('the music of the menu is only for the menu', () => {
  for (const s of ['ready', 'paused']) assert.match(s, MENU); for (const s of ['loading', 'playing', 'film', 'over', 'failed']) assert.doesNotMatch(s, MENU); assert.ok(fs.statSync(new URL('../public/sounds/menu.mp3', import.meta.url)).size < 2.5e6);
});
