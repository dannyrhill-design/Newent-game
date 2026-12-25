/**
 * How long does the curtain maze take somebody who has never seen it? `node tools/walk_maze.mjs`
 * Pretend newcomers walk it with the game's own Player, physics and clock, by keyboard and by joystick in turn. They stop to
 * think where lanes meet, turn back at blind ends, have only a rough idea of where the middle is, and forget some of where
 * they have been. It prints ten walks one by one, then how many of 300 get there within each time.
 * Run it after changing TIME or the lanes in src/world/maze.js.
 */
const el = () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, append() {}, addEventListener() {}, firstChild: { style: {} } });
globalThis.addEventListener = () => {}; globalThis.matchMedia = () => ({ matches: false }); globalThis.document = { createElement: el, body: el(), pointerLockElement: null };
const { readFileSync } = await import('node:fs'); const { Terrain } = await import('../src/world/terrain.js'), { Physics } = await import('../src/world/physics.js'), L = await import('../src/world/lobbies.js'), M = await import('../src/world/maze.js'), { Quest } = await import('../src/quest.js'), { Trials } = await import('../src/trials.js'), { Player } = await import('../src/player.js'), { rng } = await import('../src/world/rng.js');
const { W, H, middle, open, steps, GOAL, ENTRY } = M, P = L.PUZZLES, terrain = new Terrain(JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url)))), DT = 1 / 60, toGoal = steps(GOAL), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const near = ([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([u, v]) => u >= 0 && v >= 0 && u < W && v < H && open(x, y, u, v));
const hall = ([x, y]) => x >= 7 && x <= 11 && y >= 4 && y <= 6, same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

/** One walk. `memory`: the chance of remembering a lane already tried. `sense`: how strongly the middle draws them. `knows`: walks the shortest way. */
async function walk(seed, { stick = false, memory = 0.75, dither = 1, knows = false, cap = 1800, sense = 0.5 } = {}) {
  const rnd = rng(seed), physics = new Physics(terrain), halls = new L.Halls(L.entrances({ x: -56, z: -37, dx: 1, dz: 0 }, { market: 3, library: 0, surgery: 0, club: 0, church: 0 })); L.hallSolids(physics, halls);
  const cam = { position: { set() {} }, rotation: { set() {} } }, pl = new Player(cam, physics, el()); pl.enabled = true; pl.guide.doorways = () => []; let won = false; const bank = { o: { open: true, solved: [] }, read() { return this.o; }, write(v) { this.o = v; } }, quest = new Quest(P.map((p) => p.id), bank);
  const trials = new Trials({ quest, halls, player: pl, view: { revive() {}, stop() {} }, sound: { bloom() {}, gong() {}, heartbeat() {} }, ui: { note() {}, clock() {}, flowers() {}, ask() {} }, freeze() {}, stage() {}, away: async () => {}, settings: () => ({}), load: async () => {} });
  halls.toLobby(pl, P[0]); trials.enter(); while (!(halls.maze && !halls.going)) { halls.update(DT, pl); await null; } trials.now.left = 1e6; pl.held = false;
  const o = halls.origin(P[0], true), at = (c) => { const [x, z] = middle(...c); return { x: o.x + x, z: o.z + z }; }, used = new Map(), key = (a, b) => `${a}>${b}`; let cell = ENTRY, prev = null, next = null, pause = knows ? 0 : 2 + rnd() * 3 * dither, t = 0, ends = 0, junctions = 0, backs = 0, seenCells = new Set([`${cell}`]), stuck = 0;
  const choose = () => {
    const all = near(cell); if (knows || hall(cell)) return all.reduce((a, b) => (toGoal.of(...b) < toGoal.of(...a) ? b : a));
    const on = all.filter((c) => !same(c, prev)); if (!on.length) { ends++; pause = 0.4 + rnd() * 0.8 * dither; return prev; }
    if (on.length === 1) return on[0]; junctions++; pause = (0.4 + rnd() * 1.8) * dither;
    const w = on.concat(prev ? [prev] : []).map((c) => { const n = used.get(key(cell, c)) || 0, back = same(c, prev), blind = !hall(c) && near(c).length === 1; if (blind) return 0; let k = back ? 0.04 : 1; if (n && rnd() < memory) k *= 0.1 ** n; if (sense) { const dx = c[0] - cell[0], dy = c[1] - cell[1], gx = GOAL[0] - cell[0], gy = GOAL[1] - cell[1]; k *= Math.exp(sense * (dx * gx + dy * gy) / Math.hypot(gx, gy)); } return k; });
    let q = rnd() * w.reduce((a, b) => a + b); const i = w.findIndex((v) => (q -= v) < 0), c = on.concat([prev])[Math.max(0, i)]; if (same(c, prev)) backs++; return c;
  };
 
  for (; t < cap && !won; t += DT) {
    halls.update(DT, pl); trials.update(DT); if (!trials.now) { won = true; break; }
    if (!next) { next = choose(); if (!next) return { fail: 'no choice', cell }; used.set(key(cell, next), (used.get(key(cell, next)) || 0) + 1); }
    const to = at(next), dx = to.x - pl.pos.x, dz = to.z - pl.pos.z, d = Math.hypot(dx, dz), err = wrap(Math.atan2(-dx, -dz) - pl.yaw);
    if (d < 0.55) { prev = cell; cell = next; next = null; seenCells.add(`${cell}`); stuck = 0; continue; }
    if ((stuck += DT) > 25) return { fail: 'stuck', cell, next, t };
    if (pause > 0) { pause -= DT; pl.keys.clear(); if (stick) { pl.stick.x = 0; pl.stick.y = 0; } pl.update(DT); continue; }
    if (stick) { // a thumb: pushed to the side to turn on the spot, or up and a little over while walking
      const a = Math.abs(err), side = -Math.sign(err); if (a > 0.9) { pl.stick.x = side; pl.stick.y = 0.1; } else { const s = Math.min(0.85, a * 1.5); pl.stick.x = s < 0.1 ? 0 : side * (s + 0.12 * (1 - s)); pl.stick.y = Math.sqrt(Math.max(0.05, 1 - pl.stick.x ** 2)); }
    } else { pl.look(-Math.sign(err) * Math.min(Math.abs(err), 3.2 * DT, Math.abs(err) * 9 * DT + 0.002), 0); Math.abs(err) < 0.8 ? pl.keys.add('KeyW') : pl.keys.delete('KeyW'); }
    pl.update(DT);
  }
  return { seed, how: stick ? 'phone joystick' : 'keyboard and mouse', memory, t: +t.toFixed(1), won, m: Math.round(pl.walked), ends, junctions, backs, squares: seenCells.size };
}

const clock = (s) => `${Math.floor(s / 60)}:${`${Math.floor(s % 60)}`.padStart(2, '0')}`, line = (q) => (q.won ? `${clock(q.t)}  ${q.how}, ${q.m} m, ${q.ends} blind ends` : `NOT FINISHED ${JSON.stringify(q)}`);
for (const stick of [false, true]) console.log('knowing the way:', line(await walk(1, { knows: true, stick })));
for (let i = 0; i < 10; i++) console.log(`${i + 1}`.padStart(2), line(await walk(101 + i * 17, { stick: i % 2 === 1, memory: 0.5 + 0.05 * i })));
const all = []; for (let i = 0; i < 300; i++) all.push(await walk(5000 + i, { stick: i % 2 === 1, memory: 0.5 + (0.45 * ((i * 7) % 10)) / 9 }));
for (const [name, set] of [['all 300', all], ['keyboard', all.filter((q) => !q.how.includes('phone'))], ['joystick', all.filter((q) => q.how.includes('phone'))]]) { const s = set.map((q) => (q.won ? q.t : Infinity)).sort((a, b) => a - b); console.log(`${name}: half are there by ${clock(s[s.length >> 1])};`, [180, 240, 300, 360].map((t) => `${Math.round((100 * s.filter((v) => v <= t).length) / s.length)}% within ${clock(t)}`).join(', ')); }
