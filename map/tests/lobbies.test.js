import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { Halls, LOBBY, MAZE, PUZZLES, entrances, hallSolids } from '../src/world/lobbies.js';
import { CELL, ENTRY, GOAL, H, TIME, W, curtains, junction, middle, near, open, steps } from '../src/world/maze.js';
import { Quest } from '../src/quest.js';
import { STILL, Trials, time } from '../src/trials.js';
import { SPEECHES } from '../src/world/speeches.js';

const terrain = new Terrain(JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url))));
const memory = () => { let o = null; return { read: () => o, write: (v) => { o = structuredClone(v); } }; };
const ids = PUZZLES.map((p) => p.id), CLUB = { x: -56, z: -37, dx: 1, dz: 0 };
/** Somebody to walk about, without a camera. */
const walker = (physics) => ({ pos: { x: 0, y: 0, z: 0 }, vel: { set() {} }, yaw: 0, pitch: 0, held: false, place(x, z, yaw, pitch, y = Infinity) { Object.assign(this.pos, { x, z, y: physics.ground(x, z, y) }); this.yaw = yaw; } });
const make = () => { const physics = new Physics(terrain), halls = new Halls(entrances(CLUB, { market: 3, library: 0, surgery: 0, club: 0, church: 0 })); hallSolids(physics, halls); return { physics, halls, player: walker(physics) }; };
const wait = (halls, player, s = 1) => { for (let t = 0; t < s; t += 0.05) halls.update(0.05, player); };

test('every square of the maze can be reached, and its middle is a good walk from the way in', () => {
  const d = steps(); assert.equal(d.size, W * H); assert.ok(d.of(...GOAL) > 20, `${d.of(...GOAL)} squares`); assert.ok(d.of(...GOAL) * CELL < (TIME * 5.6) / 3, 'long enough on the clock to get lost and still do it'); assert.equal(TIME, 210);
  assert.ok(open(...ENTRY, ENTRY[0] - 1, ENTRY[1]) && open(...ENTRY, ENTRY[0] + 1, ENTRY[1]), 'left or right at once');
});

test('no curtain hangs in the middle of a walkway, or on its own', () => {
  const go = (x, y, u, v) => u >= 0 && v >= 0 && u < W && v < H && open(x, y, u, v);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [i, j] of [[1, 0], [0, 1]]) if (x + i < W && y + j < H && !open(x, y, x + i, y + j)) assert.ok(!(go(x, y, x - i, y - j) && go(x + i, y + j, x + 2 * i, y + 2 * j) && !go(x, y, x + j, y + i) && !go(x, y, x - j, y - i)), `a lane is cut in two between ${x}, ${y} and ${x + i}, ${y + j}`);
  const runs = curtains(), touches = ([x, z], [[ax, az], [bx, bz]]) => { const l = Math.hypot(bx - ax, bz - az), t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l; return t > -0.01 && t < l + 0.01 && Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l < 0.01; };
  for (const r of runs) assert.ok(r.some((end) => runs.some((o) => o !== r && touches(end, o))), 'a curtain joined to nothing');
});

test('stand still at a junction and a finger points the way; move, and it goes', async () => {
  const g = play(), p = PUZZLES[0]; g.quest.begin(); g.halls.toLobby(g.player, p); g.trials.enter(); await tick(g); const o = g.halls.origin(p, true), put = (x, y, dx = 0) => { const [a, b] = middle(x, y); g.player.place(o.x + a + dx, o.z + b, 0, 0, o.y + 1); }; let n = 0;
  put(0, 2); await tick(g, STILL + 1); assert.equal(g.seen.way, null, 'no choice to make here');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (junction(x, y)) {
    n++; put(x, y); await tick(g, STILL - 0.5); assert.equal(g.seen.way, null, 'not yet'); await tick(g, 1); const d = steps(GOAL), w = g.seen.way, [a, b] = middle(x, y), [u, v] = near(x, y).find((c) => d.of(...c) === d.of(x, y) - 1), [s, t] = middle(u, v), l = Math.hypot(s - a, t - b);
    assert.ok(((s - a) * w.x + (t - b) * w.z) / l > 0.99, `the way on from ${x}, ${y}`); put(x, y, 0.3); await tick(g, 0.2); assert.equal(g.seen.way, null);
  }
  assert.equal(n, 6); g.trials.now.left = 100; put(...ENTRY, -1.4); await tick(g, STILL + 0.5); assert.ok(g.seen.way.x > 0.9, 'a step past the junction it still points back');
});

test('the maze can be walked from end to end, and no curtain can be walked through', () => {
  const { physics, halls } = make(), o = halls.origin(PUZZLES[0], true), d = steps(GOAL); let [x, y] = ENTRY; const put = (a, b) => { const [u, v] = middle(a, b); return { x: o.x + u, y: o.y, z: o.z + v }; };
  const p = put(x, y); for (let n = d.of(x, y); n > 1; n--) {
    [x, y] = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].find(([u, v]) => u >= 0 && v >= 0 && u < W && v < H && open(x, y, u, v) && d.of(u, v) === n - 1); const to = put(x, y);
    for (let i = 0; i < 80 && Math.hypot(to.x - p.x, to.z - p.z) > 0.12; i++) { const l = Math.hypot(to.x - p.x, to.z - p.z); p.x += ((to.x - p.x) / l) * 0.1; p.z += ((to.z - p.z) / l) * 0.1; physics.resolve(p); } assert.ok(Math.hypot(to.x - p.x, to.z - p.z) <= 0.13, `stuck near ${x}, ${y}`);
  }
  for (const [[ax, az], [bx, bz]] of curtains()) { const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l, q = { x: o.x + (ax + bx) / 2 + nx * 0.8, y: o.y, z: o.z + (az + bz) / 2 + nz * 0.8 }; for (let i = 0; i < 20; i++) { q.x -= nx * 0.1; q.z -= nz * 0.1; physics.resolve(q); } assert.ok((q.x - o.x - (ax + bx) / 2) * nx + (q.z - o.z - (az + bz) / 2) * nz > 0.3); }
});

test('each lobby stands clear of the others and of everything in the town', () => {
  const { halls, physics } = make(), tall = [...PUZZLES.map((p) => [halls.origin(p).y, LOBBY.h]), [halls.origin(PUZZLES[0], true).y, 5]].sort((a, b) => a[0] - b[0]);
  assert.ok(tall[0][0] >= 800); for (let i = 1; i < tall.length; i++) assert.ok(tall[i][0] > tall[i - 1][0] + tall[i - 1][1] + 8);
  for (const p of PUZZLES) { const o = halls.origin(p); assert.equal(physics.ground(o.x, o.z - 2, o.y + 1), o.y); assert.equal(physics.roomAt(o.x, o.y + 1.6, o.z - 2).puzzle, p.id); assert.ok(physics.ground(o.x, o.z - 2) < 60, 'never stood on from the town'); }
});

test('through the curtain into the lobby, and out of its door to the same spot', () => {
  for (const p of PUZZLES) {
    const { halls, player, physics } = make(), w = halls.ways[p.id]; player.pos = { x: w.x + w.nx * (p.id === 'market' ? 0 : 0.4), y: w.y, z: w.z + w.nz * (p.id === 'market' ? 0 : 0.4) }; wait(halls, player); assert.equal(halls.at, p); assert.equal(player.pos.y, halls.origin(p).y); assert.equal(halls.veil, 0); assert.equal(player.held, false);
    player.pos.z = halls.origin(p).z - 0.35; wait(halls, player); assert.equal(halls.at, null, p.id); assert.ok(Math.hypot(player.pos.x - w.x, player.pos.z - w.z) < 1); wait(halls, player); assert.equal(halls.at, null, 'and does not fall straight back in');
  }
});

test('the Beast opens the puzzles, then hints only at ones still to do, and what is solved is remembered', () => {
  const store = memory(), q = new Quest(ids, store); assert.equal(q.topic(), 'open'); assert.ok(q.begin()); assert.ok(!q.begin()); q.solve('club'); q.solve('market'); let last = null;
  for (let i = 0; i < 60; i++) { const t = q.topic(); assert.ok(['library', 'surgery', 'church'].includes(t)); assert.notEqual(t, last); last = t; assert.ok(SPEECHES[t].length); }
  const again = new Quest(ids, store); assert.deepEqual([again.open, [...again.solved].sort()], [true, ['club', 'market']]); for (const i of ids) again.solve(i); assert.ok(again.all); assert.equal(again.risen, false); again.rise(); assert.ok(new Quest(ids, store).risen); assert.equal(again.topic(), 'done'); assert.ok(SPEECHES.done.length && SPEECHES.open.length);
  again.forget(); assert.deepEqual([again.open, again.solved.size, new Quest(ids, store).open, new Quest(ids, store).risen], [false, 0, false, false]);
});

/** The whole of it, but for the drawing. */
const play = (over = {}) => {
  const { halls, player, physics } = make(), quest = new Quest(ids, memory()), seen = { notes: [], clock: null, ask: null, staged: 0, frozen: 0, away: 0, revived: null };
  const ui = { note: (t) => seen.notes.push(t), clock: (t) => { seen.clock = t; }, flowers: () => {}, ask: (...a) => { seen.ask = a.at(-1); } }, view = { revive: (f) => { seen.revived = f; }, stop() {}, point: (w) => { seen.way = w; } }, sound = { bloom() {}, gong() {}, heartbeat() {} };
  const trials = new Trials({ quest, halls, view, player, ui, sound, stage: (on) => { seen.staged += on ? 1 : -1; return {}; }, freeze: (on) => { seen.frozen = on; player.held = on; }, away: async () => { seen.away++; player.place(5, 5, 0, 0); }, settings: () => ({}), load: async () => { throw new Error('none'); }, ...over }); return { halls, player, quest, trials, seen, physics };
};
const tick = async (g, s = 1) => { for (let t = 0; t < s; t += 0.05) { g.halls.update(0.05, g.player); g.trials.update(0.05); await null; } await new Promise((r) => setTimeout(r)); };

test('the maze: shut until the Beast has spoken, won in the middle, and lost when the clock runs out', async () => {
  const g = play(), p = PUZZLES[0]; g.halls.toLobby(g.player, p); g.trials.enter(); await tick(g); assert.equal(g.halls.maze, false); assert.match(g.seen.notes.at(-1), /Beast/);
  g.quest.begin(); g.trials.enter(); await tick(g); assert.equal(g.halls.maze, true); assert.match(g.seen.notes.at(-1), /three and a half minutes/); await tick(g, 10); assert.match(g.seen.clock, /^3:(1\d|20)$/);
  const o = g.halls.origin(p, true), [x, z] = middle(...GOAL); g.player.place(o.x + x, o.z + z + 1, 0, 0, o.y + 1); await tick(g); assert.ok(g.quest.solved.has('market')); assert.ok(!g.halls.maze && g.halls.at === p && g.player.held && g.seen.clock === null); g.seen.revived(); assert.equal(g.player.held, false); assert.match(g.seen.notes.at(-1), /sunflowers are alive.*Four puzzles to go/);
  g.trials.enter(); await tick(g); g.trials.now.left = 0.2; await tick(g, 1.5); assert.equal(g.seen.away, 1); assert.equal(g.halls.at, null); assert.equal(g.player.held, false); assert.match(g.seen.notes.at(-1), /time ran out/); assert.ok(g.quest.solved.has('market'), 'a flower once alive stays alive');
});

test('quitting asks first, stops the clock meanwhile, and only then puts you out', async () => {
  const g = play(); g.quest.begin(); g.halls.toLobby(g.player, PUZZLES[0]); g.trials.enter(); await tick(g); g.trials.quit(); const at = g.seen.clock; await tick(g, 5); assert.equal(g.seen.clock, at); g.seen.ask(false); assert.equal(g.halls.maze, true); await tick(g, 2); assert.notEqual(g.seen.clock, at);
  g.trials.quit(); g.seen.ask(true); await tick(g); assert.deepEqual([g.halls.at, g.seen.away, g.trials.now, g.quest.solved.size], [null, 1, null, 0]);
});

test('a puzzle at a table: won, failed, quit, and one that will not open', async () => {
  let made = null; const load = async () => (id, o) => (made = { id, ...o, calls: [], pause(on) { this.calls.push(on); }, close() { this.calls.push('close'); } });
  const g = play({ load }), p = PUZZLES[2]; g.quest.begin(); const enter = async () => { g.halls.toLobby(g.player, p); g.trials.enter(); await tick(g); };
  await enter(); assert.equal(made.id, 'surgery'); assert.equal(g.seen.staged, 1); g.trials.quit(); assert.deepEqual(made.calls, [true]); g.seen.ask(false); assert.deepEqual(made.calls, [true, false]);
  made.onEnd('failed'); made.onEnd('won'); await tick(g); assert.deepEqual([g.seen.staged, g.seen.away, g.quest.solved.size], [0, 1, 0]);
  await enter(); g.trials.quit(); g.seen.ask(true); await tick(g); assert.deepEqual([made.calls.at(-1), g.seen.staged, g.seen.away], ['close', 0, 2]);
  await enter(); made.onEnd('won'); await tick(g); assert.ok(g.quest.solved.has('surgery') && g.halls.at === p && g.seen.staged === 0); g.seen.revived();
  const bad = play(), e = console.error; console.error = () => {}; bad.quest.begin(); bad.halls.toLobby(bad.player, p); bad.trials.enter(); await tick(bad); console.error = e; assert.deepEqual([bad.halls.at, bad.trials.now, bad.player.held], [p, null, false]);
});

test('the clock reads as a clock', () => { assert.deepEqual([240, 239.2, 61, 60, 9.01, 0, -3].map(time), ['4:00', '4:00', '1:01', '1:00', '0:10', '0:00', '0:00']); assert.equal(MAZE.time, 210); });
