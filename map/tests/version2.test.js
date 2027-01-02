import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LIMITS, TUNING, tune, tuneFrom, inWords } from '../src/tuning.js';
import { RULES } from '../src/life.js';
import { Quest } from '../src/quest.js';
import { ENDINGS, winning } from '../src/world/wins.js';
import { SCENES, after } from '../src/world/scenes.js';
import { asked, isSaved, shown } from '../src/world/saved.js';
import { PUZZLES } from '../src/world/lobbies.js';

const store = (o = null) => ({ read: () => o, write: (v) => { o = structuredClone(v); } }), here = (f) => new URL(`../${f}`, import.meta.url);

test('the owner can change the numbers, but never to something nobody can play', () => {
  tune({ mazeSeconds: 90.4, riverTries: 0, redOnion: 1e9, coinOdds: 'often', belowSeconds: NaN, nonsense: 4 });
  assert.equal(TUNING.mazeSeconds, 90); assert.equal(TUNING.riverTries, LIMITS.riverTries[1]); assert.equal(TUNING.redOnion, 100); assert.equal(RULES.red, -100); assert.equal(TUNING.coinOdds, 8); assert.equal(TUNING.belowSeconds, 3600); assert.ok(!('nonsense' in TUNING));
  tune(null); for (const [k, [made, least, most]] of Object.entries(LIMITS)) { assert.equal(TUNING[k], made); assert.ok(least <= made && made <= most, k); } assert.equal(inWords(210), 'three and a half minutes');
});

test('the last settings are used at once, and new ones when they come; without the website, its own', async () => {
  const box = { getItem: () => '{"redOnion":20}', setItem(k, v) { this.v = v; } }; const later = tuneFrom({ on: true, settings: async () => ({ redOnion: 5 }) }, box); assert.equal(TUNING.redOnion, 20); await later; assert.equal(TUNING.redOnion, 5); assert.equal(box.v, '{"redOnion":5}');
  tune(null); await tuneFrom({ on: false, settings: () => assert.fail('asked') }, box); assert.equal(TUNING.redOnion, 10);
});

test('going on after an ending keeps the puzzles, and the endings seen do not come again', () => {
  const kept = store(), q = new Quest(['a', 'b'], kept); q.begin(); q.solve('a'); q.solve('b'); q.rise(); q.save('lake'); q.goOn(['lake']);
  const again = new Quest(['a', 'b'], kept); assert.ok(again.open && again.all && !again.saved && !again.risen); assert.deepEqual(again.past, ['lake']);
  const seen = []; for (let i = 0; i < 6; i++) { const e = winning({ puzzles: true, finds: 11, reds: 1, past: seen }); if (!e) break; assert.ok(!seen.includes(e)); seen.push(e); } assert.equal(seen.length, 5); // somebody with everything can see all five
  q.forget(); assert.deepEqual(new Quest(['a', 'b'], kept).past, []);
});

test('there is a portrait for every bar, and each photographer is named', () => {
  for (const f of ['tavern', 'roadhouse', 'gastro', 'glam', 'glam-2']) assert.ok(fs.existsSync(here(`public/portrait/bars/${f}.jpg`)), f);
  const credits = fs.readFileSync(here('public/credits.html'), 'utf8'); for (const who of ['Chris McAndrew', 'Msubrizi', 'JaceMerlyn', 'Al Beaulieu', 'Joel Bernstein', 'DJ T-Rex']) assert.ok(credits.includes(who), who);
});

test('the scene in which you are taken plays, though the game under it is stopped', () => {
  const s = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), take = s.slice(s.indexOf('takeMe = ('), s.indexOf('takeMe = (') + 900); assert.match(take, /freeze\(true\)/); const gate = /const frame = \(now\) => \{\s*if \((.*?)\) \{ last = now; return; \}/.exec(s)[1];
  const stopped = (game, claimed, ui) => new Function('game', 'claimed', 'ui', 'keepsake', 'ordering', `return !!(${gate})`)(game, claimed, ui, { on: false }, false), ui = { howto: { open: false } }; assert.equal(stopped({}, { on: false }, ui), true); assert.equal(stopped(null, { on: false }, ui), false); assert.equal(stopped({}, { on: true }, ui), false, 'or it hangs at its first picture');
});

test("every cut scene is on the owner's list, opens by itself, and goes back to where it was opened from", () => {
  const list = JSON.parse(fs.readFileSync(here('public/scenes.json'), 'utf8')), ids = list.map((o) => /^\.\/(catacombs\.html)?\?show=([a-z0-9-]+)$/.exec(o.page)[2]); assert.deepEqual([...ids].sort(), [...SCENES, ...ENDINGS, 'saved', 'triumph', 'failure'].sort());
  for (const o of list) { assert.ok(o.group && o.name && o.note); if (!o.page.includes('catacombs')) { const search = `?show=${/show=(.*)/.exec(o.page)[1]}`; assert.ok(shown({ search })); assert.ok(asked({ search })); } } for (const id of SCENES) { assert.equal(asked({ search: `?show=${id}` }), 'scene'); assert.equal(isSaved('scene', { saved: true }), false); } for (const p of PUZZLES) assert.ok(SCENES.includes(`flower-${p.id}`));
  assert.equal(after({ search: '?show=death&back=admin' }), '/newent-count/admin.php#scenes'); assert.equal(after({ search: '?show=death&back=https://elsewhere.example' }), './endings.html');
});

test('time never runs backwards, or a scene would stop for good at its first moment', () => {
  assert.match(fs.readFileSync(here('src/main.js'), 'utf8'), /const raw = Math\.max\(0, now - last\) \/ 1000/);
});

test('with the hat on, the last words are yours, after his and before the dark', () => {
  const s = fs.readFileSync(here('src/fx/taken.js'), 'utf8'), num = (src) => Object.fromEntries([...src.matchAll(/(\w+): ([\d.]+)/g)].map((m) => [m[1], +m[2]])), plain = num(/TAKEN = \{(.*?)\}/.exec(s)[1]), hatted = { ...plain, ...num(/HATTED = \{(.*?)\}/.exec(s)[1]) };
  assert.ok(hatted.hat > plain.words + 3.4); assert.ok(hatted.dark > hatted.hat + 1.6); assert.ok(hatted.end > hatted.dark); assert.ok(!('hat' in plain)); assert.ok(fs.statSync(here('src/catacombs/files/sound/my-hat.mp3')).size > 4000);
});
