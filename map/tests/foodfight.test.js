import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Physics } from '../src/world/physics.js';
import { rng } from '../src/world/rng.js';
import { FLAT, HALL, STARTS, TABLES } from '../src/foodfight/hall.js';
import { FIGHTERS, FOOD, Match, RULES, TOUCH } from '../src/foodfight/rules.js';
import { HallSounds, REEL } from '../src/foodfight/sounds.js';
import { Clip, REPLAY, Recorder, caption, direct, when } from '../src/foodfight/replay.js';
import { OUCH, SAYS } from '../src/foodfight/says.js';
import { CHANGES, LORD, TWISTS, atLord } from '../src/foodfight/twists.js';

const begin = (seed = 5, on) => { const r = rng(seed); return new Match(new Physics(FLAT), { random: () => r(), on }); }, run = (m, s, each) => { for (let t = 0; t < s; t += 1 / 30) { each?.(); m.update(1 / 30); } };
/** Playing, with everybody else out of the way and doing nothing. */
const alone = (seed) => { const m = begin(seed); run(m, RULES.intro + 0.1); for (const f of m.all) { f.x = f === m.you ? 0 : 9.4; f.z = f === m.you ? 12 : -16 + m.all.indexOf(f); f.wait = 0; } m.play = () => {}; m.flying.length = 0; return m; };

test('the four are as they were asked for', () => {
  const { you, horse, lips, event, blob } = FIGHTERS; assert.equal(you.speed, horse.speed); assert.equal(you.range, 20); assert.deepEqual([horse, lips, event, blob].map((f) => f.range), [15, 8, 10, 20]); assert.ok(event.speed > horse.speed && horse.speed > lips.speed && lips.speed > blob.speed); assert.ok(horse.off > lips.off && lips.off > event.off && event.off >= blob.off); assert.equal(blob.guards, 0.85); assert.ok([horse, lips, event].every((f) => !f.guards)); assert.deepEqual([RULES.round, RULES.pause, RULES.wins, RULES.down, RULES.back], [180, 15, 3, 2, 4]);
});

test('everybody begins on open floor, and can walk to every table', () => {
  const m = begin(); for (const f of m.all) { if (!f.ways) continue; const far = f.ways.from(...STARTS[f.id]); for (const t of TABLES) { const spots = [[t.x + t.hx + 0.6, t.z], [t.x - t.hx - 0.6, t.z], [t.x, t.z + t.hz + 0.6], [t.x, t.z - t.hz - 0.6]]; assert.ok(spots.some(([x, z]) => far[f.ways.at(x, z)] < 80), `${f.id} to table ${t.id}`); } } for (const [x, , id] of Object.values(STARTS)) assert.ok(Math.abs(x) < HALL.hx, id);
});

test('food is picked up by walking to it, two at most, and is back after four seconds', () => {
  const m = alone(), t = m.tables[0]; m.you.x = t.x - Math.sign(t.x) * (t.hx + 0.5); m.you.z = t.z; m.update(1 / 30); assert.equal(m.you.hands.length, 1); assert.equal(t.food, null); m.you.x = 0; m.you.z = 12; run(m, 3.8); assert.equal(t.food, null); run(m, 0.4); assert.ok(FOOD.includes(t.food)); m.you.hands = ['pie', 'pie']; m.you.x = t.x - Math.sign(t.x) * (t.hx + 0.5); m.you.z = t.z; run(m, 0.2); assert.equal(m.you.hands.length, 2);
});

test('a hit is a point and two seconds on the floor, and nobody can be hit while down', () => {
  const m = alone(), h = m.get('horse'); h.x = 0; h.z = 14.5; m.you.z = 10.5; m.you.hands = ['cake', 'cake']; const eye = { x: 0, y: 1.66, z: 10.5 }; assert.ok(m.shoot(eye, { x: 0, y: -0.04, z: 1 })); run(m, 0.6); assert.equal(m.you.score, 1); assert.ok(h.down > 1.4); m.you.wait = 0; m.shoot(eye, { x: 0, y: -0.04, z: 1 }); run(m, 0.6); assert.equal(m.you.score, 1); run(m, 1.3); assert.equal(h.down, 0);
});

test('nothing in your hand, nothing to throw; and food does not go through a table top on its side', () => {
  const heard = [], m = alone(); m.on = (w) => heard.push(w); assert.equal(m.shoot({ x: 0, y: 1.66, z: 12 }, { x: 0, y: 0, z: 1 }), null); assert.deepEqual(heard, ['empty']); const swan = { x: 0, z: 9.6 }; const h = m.get('lips'); h.x = 0; h.z = 7.4; m.you.hands = ['tomato']; m.shoot({ x: 0, y: 1.2, z: 12 }, { x: 0, y: -0.02, z: -1 }); run(m, 1); assert.equal(m.you.score, 0, `the swan at ${swan.z} is in the way`);
});

test('Blobber knocks down most of what comes, while there is something in hand', () => {
  let ok = 0, no = 0, got = 0; const N = 300, m = alone(9); m.on = (w, o) => { if (w === 'guard') o.good ? ok++ : no++; if (w === 'hit') got++; }; const b = m.get('blob'); for (let i = 0; i < N; i++) { Object.assign(b, { x: 3, z: 14, down: 0, safe: 0, hands: ['pie'], wait: 0 }); Object.assign(m.you, { x: -3, z: 14, hands: ['cake'], wait: 0, down: 0, safe: 9 }); m.left = 100; m.toss(m.you, { x: b.x, y: 1.4, z: b.z }); run(m, 0.7); }
  assert.ok(ok + no > N * 0.95, `${ok + no} tries`); assert.ok(Math.abs(ok / (ok + no) - 0.85) < 0.06, `${ok} of ${ok + no}`); b.hands = []; const was = ok + no; b.down = b.safe = 0; m.you.hands = ['cake']; m.you.wait = 0; m.toss(m.you, { x: b.x, y: 1.4, z: b.z }); run(m, 0.7); assert.equal(ok + no, was); assert.ok(got > 0);
});

test('most points takes the round, a draw is nobody\'s, and three rounds take the game', () => {
  const heard = [], m = begin(3, (w, o) => heard.push([w, o])); const play = (id) => { while (m.phase !== 'play') m.update(1 / 30); for (const f of m.all) f.score = 0; if (id) m.get(id).score = 5; m.flying.length = 0; m.left = 0.001; m.update(1 / 30); }; play('lips'); assert.equal(m.phase, 'break'); assert.equal(m.ahead.id, 'lips'); play(null); assert.equal(m.last, null); play('you'); play('you'); assert.equal(m.phase, 'break'); play('you'); assert.equal(m.phase, 'end'); assert.equal(m.champion.id, 'you'); run(m, RULES.end + 0.1); assert.equal(m.phase, 'over'); assert.equal(heard.at(-1)[0], 'over');
});

test('it is each for themselves: you are not the target of all four', () => {
  const by = {}; const m = begin(21, (w, o) => { if (w === 'hit') by[o.who.id] = (by[o.who.id] || 0) + 1; }); run(m, RULES.intro + 90); const all = Object.values(by).reduce((a, b) => a + b, 0); assert.ok(all > 15, `${all} hits`); assert.ok((by.you || 0) < all * 0.4, JSON.stringify(by));
});

test('everything said is recorded, and has its length', () => { const long = JSON.parse(fs.readFileSync(new URL('../public/foodfight/voices/voices.json', import.meta.url), 'utf8')); for (const id of Object.keys(SAYS)) { assert.ok(fs.existsSync(new URL(`../public/foodfight/voices/${id}.mp3`, import.meta.url)), id); assert.ok(long[id] > 0.3, id); } });

test('on a touch screen the four and the food are slower, and the clock is not', () => {
  const both = [1, TOUCH.pace].map((pace) => { const m = alone(); m.pace = pace; const h = m.get('horse'); h.x = 9; h.z = 0; m.play = (f, dt) => { if (f === h) m.move(h, 0, 5, dt); }; m.you.hands = ['cake']; const left = m.left, p = m.shoot({ x: 0, y: 1.66, z: 12 }, { x: 0, y: 0, z: 1 }), at = m.flying[0].z; for (let i = 0; i < 6; i++) m.update(1 / 60); return { clock: left - m.left, food: m.flying[0].z - at, walked: h.z }; });
  assert.ok(Math.abs(both[0].clock - both[1].clock) < 1e-9); assert.ok(Math.abs(both[1].food / both[0].food - TOUCH.pace) < 0.02, `${both[1].food / both[0].food}`); assert.ok(both[1].walked < both[0].walked * 0.75); assert.ok(TOUCH.legs > TOUCH.pace);
});

/** Playing, and the Forsaken has just been hit: `id` is what came out of the hat. */
const after = (id, seed) => { const m = alone(seed); m.change(id); return m; };
test('food that hits the Forsaken changes one thing, once a round, and never the same again until all have been', () => {
  const heard = [], m = alone(); m.on = (w, o) => heard.push([w, o]); const at = () => { m.you.hands = ['pie']; m.you.wait = 0; Object.assign(m.you, { x: 0, z: -9 }); assert.ok(m.shoot({ x: 0, y: 1.66, z: -9 }, { x: 0, y: 0.05, z: -1 })); run(m, 0.8); }; at(); assert.equal(m.you.score, 0); assert.ok(m.twist in TWISTS); const first = m.twist; at(); assert.equal(heard.filter(([w]) => w === 'lord').length, 2); assert.deepEqual(heard.filter(([w]) => w === 'twist').map(([, o]) => o), [first]);
  const seen = [first]; while (seen.length < Object.keys(TWISTS).length) { m.begin(); assert.equal(m.twist, null); m.change(); seen.push(m.twist); } assert.equal(new Set(seen).size, seen.length); assert.ok(atLord({ x: 0, y: 2, z: LORD.z })); assert.ok(!atLord({ x: 0, y: 2, z: 0 }));
});
test('ricochet: a hit goes on to whoever is nearest, and is two points in all', () => {
  const m = after('bounce'), h = m.get('horse'), l = m.get('lips'); Object.assign(h, { x: 0, z: 14.5 }); Object.assign(l, { x: 2.5, z: 15.5 }); Object.assign(m.you, { x: 0, z: 10.8, hands: ['cake'], wait: 0 }); m.shoot({ x: 0, y: 1.66, z: 10.8 }, { x: 0, y: -0.04, z: 1 }); run(m, 1); assert.equal(m.you.score, 2); assert.ok(h.down > 0 && l.down > 0); assert.equal(m.flying.length, 0);
});
test('heavy food is slower, giant food is easier to hit with, and hot food is gone after five seconds', () => {
  const far = (id) => { const m = id ? after(id) : alone(); m.you.hands = ['cake']; m.shoot({ x: 0, y: 1.66, z: 12 }, { x: 0, y: 0, z: 1 }); const p = m.flying[0], z = p.z; run(m, 0.15); return p.z - z; }; assert.ok(Math.abs(far('heavy') / far() - CHANGES.heavy) < 0.05);
  const near = (id) => { const m = id ? after(id) : alone(); const h = m.get('horse'); Object.assign(h, { x: 0.8, z: 15 }); m.you.hands = ['cake']; m.launch(m.you, 'cake', { x: 0, y: 1.5, z: 11 }, { x: 0, y: 1.3, z: 16 }); run(m, 0.8); return m.you.score; }; assert.equal(near(), 0); assert.equal(near('giant'), 1);
  const m = after('hot'), gone = []; m.on = (w, o) => w === 'gone' && o.who === m.you && gone.push(o.food); m.you.hands = ['pie', 'jelly']; run(m, 4.8); assert.deepEqual(gone, []); run(m, 0.4); assert.deepEqual(gone, ['pie']); run(m, 4.4); assert.deepEqual(m.you.hands, ['jelly']); run(m, 0.6); assert.deepEqual(m.you.hands, []);
});
test('the strobe is ten seconds, the leader is worth three, rubber food bounces, and the Forsaken has no score', () => {
  const s = after('strobe'); run(s, 9.8); assert.equal(s.twist, 'strobe'); run(s, 0.4); assert.equal(s.twist, null); assert.ok(s.twisted);
  const b = after('bounty'), h = b.get('horse'); h.score = 4; Object.assign(h, { x: 0, z: 14.5 }); b.launch(b.you, 'pie', { x: 0, y: 1.5, z: 11 }, { x: 0, y: 1.3, z: 14.5 }); run(b, 0.5); assert.equal(b.you.score, 3);
  const r = after('rubber'); let n = 0; r.on = (w) => { if (w === 'boing') n++; }; r.launch(r.you, 'pie', { x: 0, y: 1.5, z: 12 }, { x: 2, y: 2, z: 17 }); run(r, 4); assert.ok(n > 0 && n <= CHANGES.bounces, `${n}`); assert.equal(r.flying.length, 0);
  const l = after('lord'); let got = 0, threw = 0; l.on = (w, o) => { if (w === 'throw' && o.by === LORD) threw++; if (w === 'hit' && o.by === LORD) got++; }; run(l, 40); assert.ok(threw > 10 && got > 0, `${threw} ${got}`); assert.equal(LORD.score, 0); assert.ok(l.all.every((f) => f.score === 0 && f.foe !== LORD));
});
test('no winner after five rounds: sudden death, which cannot be drawn and wins everything', () => {
  const heard = [], m = begin(3, (w) => heard.push(w)), play = (id) => { while (m.phase !== 'play') m.update(1 / 30); m.play = () => {}; for (const f of m.all) f.score = 0; if (id) m.get(id).score = 5; m.flying.length = 0; m.left = 0.001; m.update(1 / 30); }; for (const id of ['lips', 'lips', 'horse', 'horse', null]) { assert.equal(m.sudden, false); play(id); assert.equal(m.phase, 'break'); }
  play(null); assert.equal(m.round, 6); assert.ok(m.sudden && m.golden); assert.equal(m.phase, 'play'); run(m, 3); assert.equal(m.phase, 'play'); assert.equal(heard.filter((w) => w === 'golden').length, 1); m.get('blob').score = 1; run(m, 0.1); assert.equal(m.phase, 'end'); assert.equal(m.champion.id, 'blob'); assert.equal(m.champion.wins, 1);
});
test('whoever is hit says something new each time, in a bubble and not aloud; and the strobe is slow', () => {
  for (const id of ['horse', 'lips', 'event', 'blob']) { assert.ok(OUCH[id].length >= 10); assert.equal(new Set(OUCH[id]).size, OUCH[id].length); assert.ok(OUCH[id].every((l) => l.length < 60)); } assert.ok(!Object.keys(SAYS).some((id) => /hit/.test(id))); const src = fs.readFileSync(new URL('../src/foodfight/index.js', import.meta.url), 'utf8'); assert.ok(+src.match(/STROBE = ([\d.]+)/)[1] < 1.5); assert.match(fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /Warning: flashing lights/);
});

test('the replay has its own music, and the drop comes as the first shot hits', () => {
  assert.ok(Math.abs(when(REEL)) < 1e-6); assert.ok(fs.existsSync(new URL('../public/foodfight/replay.mp3', import.meta.url)));
  const el = (plays) => ({ paused: true, currentTime: 0, play() { if (!plays) return Promise.reject(new Error('no')); this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }), hall = (plays) => { const h = Object.create(HallSounds.prototype); h.track = h.record = el(true); h.track.paused = false; h.reel = el(plays); return h; };
  const a = hall(true), b = hall(false); a.cue(); b.cue(); return new Promise((r) => setTimeout(r, 5)).then(() => { assert.equal(a.track, a.reel); assert.ok(a.record.paused && !a.reel.paused); a.reel.currentTime = 3; a.drop(); assert.equal(a.reel.currentTime, REEL); assert.equal(b.track, b.record); assert.ok(!b.record.paused, 'his record goes on if it will not play'); });
});
test('the replay: five moments at most, yours first among equals, four seconds each, and nobody in them stands where they never stood', () => {
  const rec = new Recorder(), r = rng(11), m = new Match(new Physics(FLAT), { random: () => r(), on: (what, o) => { if (!rec) return; if (what === 'hit') rec.event('hit', o); if (what === 'blocked') rec.event('blocked', { p: o.p, who: m.get('blob') }); if (what === 'lord') rec.event('lord', { p: o }); } }); rec.round = 1;
  const seen = []; for (let t = 0; t < 120; t += 1 / 30) { m.update(1 / 30); if (m.phase === 'play') { rec.note(1 / 30, m); seen.push([rec.t, ...m.all.map((f) => [f.x, f.z])]); } } rec.close(); const best = rec.best(); assert.ok(rec.kept.length <= REPLAY.keep); assert.equal(best.length, REPLAY.clips); for (let i = 1; i < best.length; i++) assert.ok(best[i].good >= best[i - 1].good, 'the best last');
  for (const a of best) for (const b of best) if (a !== b) assert.ok(Math.abs(a.t - b.t) >= REPLAY.before * 0.9); assert.ok(best.every((c) => c.film.byteLength < 45000), 'and it is small');
  const clips = best.map((c) => new Clip(c)), views = direct(clips, { clear: (a, b) => m.physics.lineOfSight(a, b), solid: (x, y, z) => m.solid(x, y, z) }); assert.equal(new Set(views.map((v) => v.name)).size, 5, 'five different places');
  for (const [i, c] of clips.entries()) {
    for (let s = 0; s <= REPLAY.long; s += 0.05) { const t = when(s); c.read(t); const { at, to, fov } = views[i].look(t); for (const v of [at.x, at.y, at.z, to.x, to.y, to.z, fov]) assert.ok(Number.isFinite(v)); assert.ok(Math.abs(at.x) < HALL.hx && Math.abs(at.z) < HALL.hz && at.y > 0.2); c.read(t); const real = seen.reduce((a, b) => (Math.abs(b[0] - c.t - t) < Math.abs(a[0] - c.t - t) ? b : a)); if (t > c.first && t < c.last) c.all.forEach((f, k) => assert.ok(Math.hypot(f.x - real[k + 1][0], f.z - real[k + 1][1]) < 0.75)); }
    if (c.what === 'hit') { c.read(-0.1); assert.equal(c.get(c.who).down, 0); c.read(0.2); assert.ok(c.get(c.who).down > 0, 'they fall when they are hit'); } assert.ok(caption(c, { you: 'You', horse: 'Bad Horse', lips: 'Liver Lips', event: 'The Event', blob: 'Blobber' }).length > 10);
  }
  const far = { x0: 0, z0: 0, x: 9, y: 1, z: 0, n: 1, food: 'pie' }, a = new Recorder(); a.event('hit', { p: far, by: m.you, who: m.get('lips') }); a.event('hit', { p: far, by: m.get('horse'), who: m.get('lips') }); assert.ok(a.waiting[0].good > a.waiting[1].good);
  assert.ok(Math.abs(when(0) + REPLAY.before) < 1e-9); assert.ok(when(REPLAY.long) <= REPLAY.after + 0.05 && when(REPLAY.long) > 0.6); for (let s = 0; s < 4; s += 0.01) assert.ok(when(s + 0.01) > when(s));
});
