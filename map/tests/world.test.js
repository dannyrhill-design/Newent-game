import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { town as layTown } from '../src/world/town.js';
import { church, churchyard } from '../src/build/church.js';
import { boundaryWalls } from '../src/build/props.js';
import { Batch } from '../src/build/batch.js';
import { plots, houseCollider } from '../src/build/houses.js';
import { marketHouse } from '../src/build/marketHouse.js';
import { Weather } from '../src/fx/weather.js';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url))));
const physics = new Physics(terrain), houses = plots(terrain);
houses.forEach((p) => physics.addBox(houseCollider(p)));
const mh = marketHouse(new Batch(), terrain, physics);
const stMary = church(new Batch(), terrain, physics); churchyard(new Batch(), terrain, physics); boundaryWalls(new Batch(), terrain, physics);
const town = layTown(terrain.data, terrain, physics), chunks = [...town.chunks.values()];
const at = (x, z) => mh.hall.clone().set(x, 0, z).applyMatrix4(mh.local);
const free = (x, z, r = 0.3) => { const p = { x, y: physics.ground(x, z, terrain.height(x, z)), z }; physics.resolve(p, r); return Math.hypot(p.x - x, p.z - z) < 0.01; };

/** Walk in a straight line, as the player does. */
function walk(from, to) {
  const p = { ...from };
  for (let i = 0; i < 4000; i++) {
    const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz); if (d < 0.1) break;
    p.x += (dx / d) * 0.03; p.z += (dz / d) * 0.03; physics.resolve(p);
    const g = physics.ground(p.x, p.z, p.y); p.y = g;
  }
  return p;
}

test('known places carry their real names, on real buildings', () => {
  const got = new Set(town.buildings.map((b) => b.label).filter(Boolean));
  for (const n of ['MEMORIAL HALL', 'NEWENT LIBRARY', 'PICKLENASH SCHOOL', 'FIRE STATION', 'THE CO-OPERATIVE FOOD']) assert.ok(got.has(n), n);
  assert.ok(town.buildings.length > 2300, `${town.buildings.length} buildings`);
});

test('ground is finite and the kerb is a step, not a cliff', () => {
  for (let x = -120; x <= 120; x += 7) for (let z = -120; z <= 120; z += 7) assert.ok(Number.isFinite(terrain.height(x, z)));
  assert.ok(terrain.height(8, -18) - terrain.height(8, -12) < 0.6);
});

test('the steps lead up to the hall and in through the door', () => {
  const foot = at(2.3, 4.05), top = at(-3.85, 4.0), inside = at(-3.85, 2.1), table = at(3, 0);
  let p = walk({ x: foot.x, y: physics.ground(foot.x, foot.z, 1), z: foot.z }, top);
  assert.ok(p.y > mh.base + 3.1, `reached the landing at ${(p.y - mh.base).toFixed(2)} m`);
  p = walk(p, inside); p = walk(p, table);
  assert.ok(p.y > mh.base + 3.1 && Math.hypot(p.x - table.x, p.z - table.z) < 0.3, 'walked into the hall');
});

test('hall walls hold, and you can walk beneath the hall', () => {
  const a = at(3, 0), out = at(3, -9), p = walk({ x: a.x, y: mh.base + 3.2, z: a.z }, out);
  assert.ok(p.y > mh.base + 3.1, 'did not fall through the wall');
  const s = at(0, -6), e = at(0, 1.6), q = walk({ x: s.x, y: terrain.height(s.x, s.z), z: s.z }, e);
  assert.ok(Math.hypot(q.x - e.x, q.z - e.z) < 0.3 && q.y < mh.base + 1);
});

test('line of sight: clear across the square, blocked by a house', () => {
  const eye = (x, z) => ({ x, y: terrain.height(x, z) + 1.6, z });
  assert.equal(physics.lineOfSight(eye(5, -10), eye(-8, -12)), true);
  const h = houses[0], cx = h.x + (h.dx * h.w) / 2, cz = h.z + (h.dz * h.w) / 2;
  assert.equal(physics.lineOfSight(eye(cx - h.dz * 2, cz + h.dx * 2), eye(cx + h.dz * 12, cz - h.dx * 12)), false);
});

test('nothing is parked inside a house or planted in the road', () => {
  const solid = [...houses.map(houseCollider), ...town.buildings.map((b) => b.box)], within = (x, z, pad) => solid.find((b) => { const rx = x - b.x, rz = z - b.z; return Math.abs(rx * b.dx + rz * b.dz) < b.hx + pad && Math.abs(-rx * b.dz + rz * b.dx) < b.hz + pad; });
  for (const l of town.lamps) { assert.ok(terrain.roadEdge(l.x, l.z) > 0.2, `lamp in road ${l.x},${l.z}`); assert.ok(!within(l.x, l.z, 0.05), `lamp in wall ${l.x},${l.z}`); }
  for (const c of town.cars) for (const k of [-1.9, 0, 1.9]) assert.ok(!within(c.x + Math.sin(c.a) * k, c.z + Math.cos(c.a) * k, 0.7), `car ${c.x},${c.z}`);
  for (const c of chunks) for (const [x, z] of [...c.trees, ...c.evergreens]) assert.ok(!within(x, z, 0.2) && terrain.roadEdge(x, z) > 0, `tree ${x},${z}`);
  for (const h of houses) for (const u of [0.02, 0.5, 0.98]) { const x = h.x + h.dx * h.w * u, z = h.z + h.dz * h.w * u; assert.ok(terrain.roadEdge(x, z) > 0, `${h.terrace} ${h.listed || h.shop || ''} stands in the road`); }
  for (const b of town.buildings) for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const x = b.cx + (b.dx * b.w * u + b.nx * b.depth * v) / 2, z = b.cz + (b.dz * b.w * u + b.nz * b.depth * v) / 2; assert.ok(terrain.roadEdge(x, z) > 0, `${b.kind} on ${b.street} at ${x.toFixed()},${z.toFixed()} stands in the road`); }
});

// flood outwards from the start, half a metre at a time
const S = 0.5, W = 4400, seen = new Uint8Array(W * W), cell = (x, z) => (Math.round((z - terrain.cz) / S) + W / 2) * W + Math.round((x - terrain.cx) / S) + W / 2;
const point = (k) => [((k % W) - W / 2) * S + terrain.cx, (Math.floor(k / W) - W / 2) * S + terrain.cz];
{ const q = [cell(8.2, -10.6)]; seen[q[0]] = 1; while (q.length) { const k = q.pop(); for (const n of [k + 1, k - 1, k + W, k - W]) { if (seen[n]) continue; const [x, z] = point(n); if (terrain.beyond(x, z) > 0 || physics.blocked(x, z, 0.3)) continue; seen[n] = 1; q.push(n); } } }
const reached = (x, z, r = 4) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (seen[cell(x + a * S, z + b * S)]) return true; return false; };

test('every street in town can be walked to from the Market House', () => {
  const lost = [], names = new Set();
  for (const r of terrain.roads) for (let i = 1; i < r.pts.length; i++) { const x = (r.pts[i][0] + r.pts[i - 1][0]) / 2, z = (r.pts[i][1] + r.pts[i - 1][1]) / 2; if (terrain.beyond(x, z) > -4) continue; if (r.name) names.add(r.name); if (!reached(x, z)) lost.push(`${r.name || r.cls} ${x.toFixed()},${z.toFixed()}`); }
  assert.deepEqual(lost, []); assert.ok(names.size > 90, `${names.size} streets`);
  for (const [name, x, z] of [['church door', stMary.door.x - 0.1, stMary.door.z + 1.2], ['north of the church', 100, -146], ['lake side', 160, -262], ['station', -250, -500], ['cemetery', -640, 325], ['school', -400, 380], ['arboretum', -860, 360]]) assert.ok(reached(x, z, 12), name);
});

test('the mist always puts you back somewhere you can stand, inside the town', () => {
  let tried = 0; const ok = (x, z) => !physics.blocked(x, z, 0.5);
  for (let x = -1000; x <= 960; x += 23) for (let z = -830; z <= 1130; z += 23) {
    if (terrain.beyond(x, z) < 0 || terrain.beyond(x, z) > 12) continue;
    const p = terrain.wayBack(x, z, ok); tried++; assert.ok(terrain.beyond(p.x, p.z) < -10 && free(p.x, p.z) && reached(p.x, p.z), `${x},${z} -> ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  }
  assert.ok(tried > 100, `${tried}`);
});

test('nobody can wade into the lake', () => {
  const lake = terrain.data.lakes.reduce((a, b) => (b.pts.length > a.pts.length ? b : a)), cx = lake.pts.reduce((s, p) => s + p[0], 0) / lake.pts.length, cz = lake.pts.reduce((s, p) => s + p[1], 0) / lake.pts.length;
  assert.ok(!reached(cx, cz, 2));
});

test('you cannot walk into the church or through its railings', () => {
  const inYard = walk({ x: 118, y: 1, z: -78 }, { x: 108, y: 0, z: -92 }); assert.ok(terrain.roadEdge(inYard.x, inYard.z) < 4, 'railings hold');
  const nave = walk({ x: stMary.door.x, y: stMary.base, z: stMary.door.z + 3 }, { x: stMary.door.x - 2, y: 0, z: stMary.door.z - 12 }); assert.ok(Math.hypot(nave.x - stMary.door.x, nave.z - stMary.door.z) < 2.5, 'tower door holds');
});

test('lightning never flashes more than three times a second; reduced mode is one soft glow', () => {
  for (const calm of [false, true]) {
    const w = new Weather(); w.reducedFlashing = calm; w.setMode('storm'); w.rain = 1;
    let prev = 0, rising = false; const peaks = []; let top = 0, jump = 0;
    for (let t = 0; t < 600; t += 1 / 60) { w.update(1 / 60); const up = w.flash > prev + 1e-4; if (up && !rising) peaks.push(t); rising = up; top = Math.max(top, w.flash); jump = Math.max(jump, w.flash - prev); prev = w.flash; }
    for (let i = 3; i < peaks.length; i++) assert.ok(peaks[i] - peaks[i - 3] >= 1, `four flashes inside a second at ${peaks[i]}`);
    assert.ok(peaks.length > 20);
    if (calm) assert.ok(top <= 0.31 && jump < 0.03, `soft: top ${top}, jump ${jump}`);
  }
});

test('random weather brings both rain and dry spells', () => {
  const w = new Weather(); let wet = 0, dry = 0;
  for (let t = 0; t < 3600; t += 0.1) { w.update(0.1); w.rain > 0.2 ? wet++ : w.rain < 0.02 && dry++; }
  assert.ok(wet > 3000 && dry > 3000, `${wet} ${dry}`);
});
