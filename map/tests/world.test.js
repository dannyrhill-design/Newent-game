import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { town as layTown, inPoly } from '../src/world/town.js';
import { church, churchyard } from '../src/build/church.js';
import { boundaryWalls } from '../src/build/props.js';
import { CHURCH, VENUES } from '../src/world/layout.js';
import { Batch } from '../src/build/batch.js';
import { plots, house, houseCollider, houseSolids } from '../src/build/houses.js';
import { venue, houseRoom } from '../src/build/venues.js';
import { marketHouse } from '../src/build/marketHouse.js';
import { Orbs } from '../src/world/orbs.js';
import { Beast, network } from '../src/world/beast.js';
import { Meeting } from '../src/meeting.js';
import { startingPlaces, pickStart } from '../src/world/start.js';
import { Weather } from '../src/fx/weather.js';
import { Deep, CLIPS } from '../src/world/deep.js';
import { Player } from '../src/player.js';
import { AREA, MIDDLE, past } from '../src/world/area.js';
import { CIRCLE } from '../src/world/arrange.js';
import { GROUNDS, groundAt } from '../src/world/grounds.js';
import { LINE, under } from '../src/world/line.js';
import { planShambles } from '../src/world/shambles.js';
import { Actions } from '../src/actions.js';
import { Collection } from '../src/collection.js';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url))));
const physics = new Physics(terrain), houses = plots(terrain);
houses.forEach((p) => houseSolids(p, terrain, physics)); planShambles(terrain, physics);
const signs = { get: () => ({ w: 400, h: 64, uv: undefined }) }; VENUES.forEach((v) => venue(new Batch(), v, terrain, physics, signs)); const george = houses.find((h) => h.enter === 'george'); houseRoom(new Batch(), george, terrain, physics, signs);
const mh = marketHouse(new Batch(), terrain, physics);
const stMary = church(new Batch(), terrain, physics); churchyard(new Batch(), terrain, physics); boundaryWalls(new Batch(), terrain, physics);
const town = layTown(terrain.data, terrain, physics), chunks = [...town.chunks.values()];
const at = (x, z) => mh.hall.clone().set(x, 0, z).applyMatrix4(mh.local);
const free = (x, z, r = 0.3) => { const p = { x, y: physics.ground(x, z, terrain.height(x, z)), z }; physics.resolve(p, r); return Math.hypot(p.x - x, p.z - z) < 0.01; };

const at2 = (x, z) => ({ x: CHURCH.x + x * CHURCH.dx - z * CHURCH.dz, z: CHURCH.z + x * CHURCH.dz + z * CHURCH.dx });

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
  for (const n of ['THE ARK CAFE', 'MEMORIAL HALL']) assert.ok(got.has(n), n);
  assert.ok(town.buildings.length > 120, `${town.buildings.length} buildings`);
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
  assert.deepEqual(lost, []); assert.ok(names.size > 12, `${names.size} streets`);
  for (const [name, x, z] of [['church door', stMary.door.x - 0.1, stMary.door.z + 1.2], ['north of the church', 100, -146], ['lake side', 60, -290], ['far side of the lake', 180, -268], ['the lake\'s far end', 268, -240], ['the end of Culver Street', -85, 45], ['the west', -150, 0], ['over the hill', 160, 20], ['the north', 20, -360]]) assert.ok(reached(x, z, 12), name);
});

test('nobody can walk out through the glass, and it can be reached on every side', () => {
  const mx = (AREA.x0 + AREA.x1) / 2, mz = (AREA.z0 + AREA.z1) / 2; let near = 0;
  for (let a = 0; a < 360; a += 3) {
    const c = Math.cos((a * Math.PI) / 180), d = Math.sin((a * Math.PI) / 180); let r = 100; while (past(mx + c * r, mz + d * r) < 0) r += 1;
    if (reached(mx + c * (r - 4), mz + d * (r - 4), 8)) near++;
    for (const far of [-0.2, 0.3, 3, 40]) { const p = { x: mx + c * (r + far), y: 0, z: mz + d * (r + far) }; p.y = terrain.height(p.x, p.z); physics.resolve(p); assert.ok(past(p.x, p.z) < 0.01, `${a} degrees, ${far}: ${past(p.x, p.z)}`); }
  }
  assert.ok(near > 60, `${near} of 120 directions lead right up to the glass`);
});

test('nobody can wade into the lake', () => {
  const lake = terrain.data.lakes.reduce((a, b) => (b.pts.length > a.pts.length ? b : a)), cx = lake.pts.reduce((s, p) => s + p[0], 0) / lake.pts.length, cz = lake.pts.reduce((s, p) => s + p[1], 0) / lake.pts.length;
  assert.ok(!reached(cx, cz, 2));
});

test('the church railings hold, but its tower door lets you in, as far as the altar rail and the chapel', () => {
  const inYard = walk({ x: 118, y: 1, z: -78 }, { x: 108, y: 0, z: -92 }); assert.ok(terrain.roadEdge(inYard.x, inYard.z) < 4, 'railings hold');
  let p = { x: stMary.door.x, y: terrain.height(stMary.door.x, stMary.door.z), z: stMary.door.z }; const { porch, nave, chancel, chapel } = stMary.inside;
  for (const [name, q] of Object.entries({ porch, aisle: at2(8.3, -2.2), corner: at2(15.2, -2.4), nave, chancel, back: nave, chapel })) { p = walk(p, q); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.3 && Math.abs(p.y - stMary.floor) < 0.05, `reached the ${name}`); }
  assert.equal(physics.roomAt(p.x, p.y + 1.6, p.z).name, "St Mary's Church");
  const wall = at2(17.5, -26), out = walk({ ...nave, y: stMary.floor }, wall); assert.ok(physics.roomAt(out.x, out.y + 1, out.z), 'walls hold from inside');
});

test('the Circle Club can be entered from Broad Street, and its walls hold', () => {
  const h = houses.find((q) => q.enter === true), at3 = (x, z) => ({ x: h.x + h.dx * x - h.dz * z, z: h.z + h.dz * x + h.dx * z }), start = at3(1.68, 2.2);
  assert.ok(free(start.x, start.z) && reached(start.x, start.z, 1), 'street door is clear');
  let p = walk({ ...start, y: terrain.height(start.x, start.z) }, at3(1.68, -3)); const q = at3(1.68, -3); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.3); assert.equal(physics.roomAt(p.x, p.y + 1.6, p.z).name, 'The Circle Club');
  for (let u = 0.5; u < 7.5; u += 0.5) for (let v = -7; v < -0.6; v += 0.5) { const t = at3(u, v); assert.ok(terrain.height(t.x, t.z) < physics.ground(t.x, t.z, h.y + 1), `earth through the floor at ${u},${v}`); }
  p = walk(p, at3(1.68, -12)); assert.ok(physics.roomAt(p.x, p.y + 1, p.z), 'back wall holds');
});

test('every venue can be walked into from the street and through its rooms, and its walls hold', () => {
  const inside = { chamber: [[5.75, -3.4], [5, -8]], library: [[18.2, -2.6], [15.3, -5], [9.2, -5.4], [15.3, -5], [22.3, -5]], dog: [[12.87, -1], [10.4, -2.4], [7.6, -5]], lion: [[12.7, -1], [12.2, -3.3], [16.5, -5.4], [16.5, -7.4], [12.2, -7.6], [12.2, -5.5], [10.6, -4.3]], surgery: [[18.4, -1.2], [18.4, -5.5], [22.9, -4.8], [25.6, -4.8], [26.4, -7], [25.6, -4.8], [22.9, -4.8], [18.4, -5.5], [10.7, -5.6], [10.7, -3.2], [10.7, -5.6], [4.9, -5.6], [4.9, -7.2], [4.9, -5.6], [4.9, -3], [4.9, -5.6], [10.7, -5.6], [18, -5.6]] };
  for (const v of VENUES) {
    const at4 = (x, z) => ({ x: v.x + v.dx * x - v.dz * z, z: v.z + v.dz * x + v.dx * z }), [x0, z0, x1, z1] = v.way, start = { x: x1, y: terrain.height(x1, z1), z: z1 }; void x0; void z0;
    assert.ok(reached(x1, z1, 2), `${v.name}: the way in can be reached`);
    let p = walk(start, at4(v.door, 0.6)); for (const to of inside[v.kind]) { const t = at4(...to); p = walk(p, t); assert.ok(Math.hypot(p.x - t.x, p.z - t.z) < 0.3, `${v.name}: stuck on the way to ${to}`); }
    assert.equal(physics.roomAt(p.x, p.y + 1.6, p.z)?.name, v.room); const floor = p.y;
    for (let u = 1; u < v.w - 1; u += 0.5) for (let k = 1; k < v.depth - 1; k += 0.5) { const t = at4(u, -k); if (!physics.roomAt(t.x, floor + 1.2, t.z)) continue; assert.ok(terrain.height(t.x, t.z) < floor, `${v.name}: earth through the floor at ${u},${-k}`); }
    for (const out of [[v.w + 6, -5], [-6, -5], [v.w / 2, -v.depth - 6]]) { const q = walk(p, at4(...out)); assert.ok(physics.roomAt(q.x, q.y + 1, q.z), `${v.name}: wall holds towards ${out}`); }
  }
});

test('nothing solid-looking stands across a room where you can walk: a wall seen from one side only would hide the way out', () => {
  const drawn = [], draw = (f) => { const b = Object.assign(new Batch(), { small: new Batch(), inside: new Batch() }); f(b); drawn.push(b, b.small, b.inside); };
  const spare = new Physics(terrain), still = Object.assign(Object.create(terrain), { sink() {} }); // draw it all again without filing it twice
  for (const v of VENUES) draw((b) => venue(b, v, still, spare, signs)); draw((b) => marketHouse(b, still, spare)); draw((b) => church(b, still, spare));
  for (const h of houses) draw((b) => house(b, h, signs)); draw((b) => houseRoom(b, george, still, spare, signs));
  // every upright piece as wide as a door or wider, by the metre squares it stands over
  const cells = new Map(), cell = (x, z) => Math.floor(x) * 8192 + Math.floor(z);
  for (const b of drawn) for (const [mat, p] of b.parts) for (let i = 0; i < p.idx.length; i += 3) {
    const [a, c, d] = [0, 1, 2].map((k) => p.pos.slice(p.idx[i + k] * 3, p.idx[i + k] * 3 + 3)); if (Math.abs(p.nor[p.idx[i] * 3 + 1]) > 0.7) continue;
    const lo = (k) => Math.min(a[k], c[k], d[k]), hi = (k) => Math.max(a[k], c[k], d[k]), mid = [(lo(0) + hi(0)) / 2, (lo(1) + hi(1)) / 2, (lo(2) + hi(2)) / 2]; if (Math.max(hi(0) - lo(0), hi(2) - lo(2)) < 0.7 || !physics.rooms.some((r) => Math.hypot(mid[0] - r.x, mid[2] - r.z) < 45)) continue;
    for (let x = Math.floor(lo(0)); x <= hi(0); x++) for (let z = Math.floor(lo(2)); z <= hi(2); z++) { const k = cell(x, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push({ mat, a, c, d }); }
  }
  const crosses = ({ a, c, d }, o, e) => { const s = (u, v) => [v[0] - u[0], v[1] - u[1], v[2] - u[2]], x = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], e1 = s(a, c), e2 = s(a, d), dir = s(o, e), h = x(dir, e2), q = dot(e1, h); if (Math.abs(q) < 1e-9) return false; const w = s(a, o), u = dot(w, h) / q; if (u < 0 || u > 1) return false; const g = x(w, e1), v = dot(dir, g) / q; if (v < 0 || u + v > 1) return false; const t = dot(e2, g) / q; return t >= 0 && t <= 1; };
  const bad = new Map(), S = 0.25; let looked = 0;
  for (const r of physics.rooms) for (let u = -r.hx - 0.8; u <= r.hx + 0.8; u += S) for (let v = -r.hz - 0.8; v <= r.hz + 0.8; v += S) {
    const spot = (u, v) => { const x = r.x + u * r.dx - v * r.dz, z = r.z + u * r.dz + v * r.dx, y = physics.ground(x, z, r.y0 + 0.4), p = { x, y, z }; physics.resolve(p); return Math.hypot(p.x - x, p.z - z) < 0.01 && [x, y, z]; }, here = spot(u, v); if (!here) continue;
    for (const next of [spot(u + S, v), spot(u, v + S)]) if (next && Math.abs(next[1] - here[1]) < 0.4 && [here, next].some((q) => physics.roomAt(q[0], q[1] + 1, q[2]))) for (const up of [1, 1.6]) { looked++; const o = [here[0], here[1] + up, here[2]], e = [next[0], next[1] + up, next[2]]; for (const q of new Set([...(cells.get(cell(o[0], o[2])) || []), ...(cells.get(cell(e[0], e[2])) || [])])) if (crosses(q, o, e)) { const k = `${r.name}: ${q.mat}`; bad.set(k, [...(bad.get(k) || []), `${(u + r.hx).toFixed(1)},${(v - r.hz).toFixed(1)}`]); } }
  }
  assert.ok(looked > 5000, `${looked} steps looked at`); assert.deepEqual([...bad].map(([k, at]) => `${k} x${at.length} at ${at.slice(0, 6).join(' ')}`), []);
});

test('the George is entered through its coach arch, and its walls hold', () => {
  const h = george, on = (x, z) => ({ x: h.x + h.dx * x - h.dz * z, z: h.z + h.dz * x + h.dx * z }), start = on(8.16, 3); assert.ok(reached(start.x, start.z, 2), 'the arch can be reached');
  let p = { ...start, y: terrain.height(start.x, start.z) }; for (const to of [[8.16, -3.2], [5.6, -3.2], [4, -2.6], [4.3, -5.4]]) { const t = on(...to); p = walk(p, t); assert.ok(Math.hypot(p.x - t.x, p.z - t.z) < 0.3, `stuck on the way to ${to}`); }
  assert.equal(physics.roomAt(p.x, p.y + 1.6, p.z)?.name, 'The George Hotel');
  for (let u = 0.6; u < 6.4; u += 0.5) for (let k = 0.6; k < 8.6; k += 0.5) { const t = on(u, -k); assert.ok(terrain.height(t.x, t.z) < p.y, `earth through the floor at ${u},${-k}`); }
  for (const out of [[-6, -5], [4, 6], [4, -15]]) { const q = walk(p, on(...out)); assert.ok(physics.roomAt(q.x, q.y + 1, q.z), `wall holds towards ${out}`); }
});

test('no wall, fence, hedge, railing, grave or tree stands on any road, path or drive', () => {
  const parked = (b) => Math.abs(b.hx - 2.15) < 0.001 && Math.abs(b.hz - 0.86) < 0.001, built = new Set([...houses.map((h) => houseCollider(h)), ...town.buildings.map((b) => b.box)]), bad = new Set();
  const banks = (b) => b.hz === 0.25; // the lake's edge, where a path runs out over the water
  const check = (pts, hw, what) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l; for (let s = 0; s <= l; s += 0.25) for (const o of [-hw, 0, hw]) { const x = ax + dx * s - dz * o, z = az + dz * s + dx * o; if (terrain.beyond(x, z) > 0) continue; for (const b of physics.near(x, z).boxes) { if (parked(b) || banks(b) || built.has(b) || b.y1 - b.y0 > 8) continue; const rx = x - b.x, rz = z - b.z; if (Math.abs(rx * b.dx + rz * b.dz) < b.hx && Math.abs(-rx * b.dz + rz * b.dx) < b.hz) bad.add(`${what} at ${x.toFixed()},${z.toFixed()}`); } } } };
  for (const r of terrain.roads) check(r.pts, r.hw - 0.3, r.name || r.cls); for (const p of terrain.data.paths) check(p, 0.5, 'path'); assert.deepEqual([...bad], []);
  // fallen fences have nothing solid about them, so look at every piece too
  const ways = (x, z) => terrain.roadEdge(x, z) > 0 && terrain.pathLines.distance(x, z) > 0;
  for (const c of chunks) for (const i of [...c.barriers, ...c.hedges]) for (const f of [-0.5, 0, 0.5]) { const x = i.x + i.dx * i.w * f, z = i.z + i.dz * i.w * f; assert.ok(ways(x, z), `${i.type} at ${x.toFixed()},${z.toFixed()}`); for (const [ax, az, bx, bz, w] of town.drives) { const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, s = (x - ax) * dx + (z - az) * dz; assert.ok(s < 0 || s > l || Math.abs(-(x - ax) * dz + (z - az) * dx) > w / 2, `${i.type} across a drive at ${x.toFixed()},${z.toFixed()}`); } }
});

test('there is no lightning left in any weather', () => {
  for (const heft of [0.6, 1]) { const w = new Weather(Math.random, false, heft); for (let t = 0; t < 120; t += 0.1) { w.update(0.1); assert.ok(!('flash' in w) && !('strike' in w)); assert.ok(w.moon >= 0.3 && w.moon <= 1); } }
});

test('random weather brings both snow and clear spells', () => {
  const w = new Weather(); let wet = 0, dry = 0;
  for (let t = 0; t < 36000; t += 0.1) { w.update(0.1); w.snow > 0.2 ? wet++ : w.snow < 0.02 && dry++; }
  assert.ok(wet > 6000 && dry > 6000, `${wet} ${dry}`);
});

test('Mobile gets lighter snow than Desktop, and nobody is asked about the weather', () => {
  const most = (heft) => { const w = new Weather(Math.random, false, heft); let m = 0; for (let t = 0; t < 36000; t += 0.1) { w.update(0.1); m = Math.max(m, w.snow); } return m; };
  assert.ok(most(0.6) <= 0.6 && most(1) > 0.8); const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), front = page.slice(page.indexOf('<div class="front">'), page.indexOf('<div class="extra">'));
  assert.ok(!page.includes('name="weather"')); assert.deepEqual([...front.matchAll(/name="(\w+)"/g)].map((m) => m[1]), ['name', 'image', 'image', 'volume', 'brightness']);
});

test('lake orbs roam without passing through anything: a touch puts one out, and it returns a few metres away', () => {
  assert.ok(town.orbs.length > 110, `${town.orbs.length} orbs`); for (const c of ['green', 'orange']) assert.ok(town.orbs.filter((o) => o[2] === c && town.surface(o[0], o[1]) > terrain.height(o[0], o[1])).length > 18, `${c} orbs over the water`);
  const orbs = new Orbs({ homes: town.orbs, surface: town.surface, physics, trees: town.lakeTrees }), gone = new Map(), hops = []; let touches = 0, moved = 0;
  orbs.onTouch = (o) => { touches++; gone.set(o, [o.x, o.z]); };
  for (let i = 0; i < 60 * 240; i++) {
    const was = orbs.list.map((o) => o.lit && [o.x, o.z]); orbs.update(1 / 60);
    orbs.list.forEach((o, k) => {
      if (!o.lit) return; assert.ok(Number.isFinite(o.x + o.y + o.z)); assert.ok(!orbs.touching(o.x, o.y, o.z, 0.05, [], o), 'an orb is inside something'); assert.ok(Math.hypot(o.x - o.hx, o.z - o.hz) < 16 && o.y - town.surface(o.x, o.z) < 4.5, 'strayed');
      if (gone.has(o)) { const [x, z] = gone.get(o); hops.push(Math.hypot(o.x - x, o.z - z)); gone.delete(o); } else if (was[k]) moved = Math.max(moved, Math.hypot(o.x - was[k][0], o.z - was[k][1]) * 60);
    });
  }
  assert.ok(touches > 40, `${touches} touches`); assert.ok(hops.every((d) => d > 2.4 && d < 6.1), 'comes back 2.5 to 6 m away'); assert.ok(moved < 2.5, `fastest ${moved.toFixed(2)} m/s`);
  assert.ok(orbs.list.filter((o) => o.lit).length > orbs.list.length * 0.8, 'most are lit at any time');
  const o = orbs.list.find((q) => q.lit); let hit = false; orbs.onTouch = (q) => { hit ||= q === o; }; orbs.update(1 / 60, [{ x: o.x, z: o.z, y0: o.y - 1, y1: o.y + 0.8, r: 0.32 }]); assert.ok(hit && !o.lit, 'touching the player puts it out');
});

test('the lakeside is wooded, and nothing grows on or blocks its paths', () => {
  assert.ok(town.lakeTrees.length > 650, `${town.lakeTrees.length} trees`);
  for (const t of town.lakeTrees) assert.ok(terrain.trailLines.distance(t.x, t.z) > 0.3, `tree on the path at ${t.x},${t.z}`);
});

test('the Beast strolls the lake paths, waves when you come near, and up to three orbs take turns to dance round him', () => {
  const ok = (x, z) => town.stroll(x, z) && terrain.roadEdge(x, z) > 1.5 && !physics.blocked(x, z, 0.45), spots = network(town.trails, ok); assert.ok(spots.length > 250, `${spots.length} spots`);
  const beast = new Beast({ spots, physics, terrain }), orbs = new Orbs({ homes: town.orbs, surface: town.surface, physics, trees: town.lakeTrees }), been = new Set(), danced = new Set(), spells = []; let most = 0, three = 0, n = 0, walked = 0;
  for (let i = 0; i < 60 * 600; i++) {
    beast.update(1 / 60, null); const p = beast.pos; orbs.update(1 / 60, [{ x: p.x, z: p.z, y0: p.y, y1: p.y + 2.3, r: 0.9 }], beast); been.add(`${Math.round(p.x / 10)},${Math.round(p.z / 10)}`); if (beast.doing === 'walk') walked++;
    assert.ok(!physics.blocked(p.x, p.z, 0.2) && Math.hypot(beast.vx, beast.vz) < 1.1, `stuck at ${p.x},${p.z}`);
    const now = orbs.list.filter((o) => o.dance > 0); most = Math.max(most, now.length); n++; if (now.length === 3) three++; now.forEach((o) => { danced.add(o); if (o.dance < 5) spells.push(Math.hypot(o.x - p.x, o.z - p.z)); });
  }
  assert.ok(been.size > 20 && walked > n * 0.6, `went to ${been.size} places`); assert.equal(most, 3); assert.ok(three > n * 0.18, `three dancing ${(100 * three / n).toFixed()}% of the time`); assert.ok(danced.size > 25, `${danced.size} took a turn`);
  spells.sort((a, b) => a - b); assert.ok(spells[spells.length >> 1] < 2.6, `dance ${spells[spells.length >> 1]} m away`);
  let waves = 0, facing = 9; for (let i = 0; i < 60 * 30; i++) { const p = beast.pos, eye = { x: p.x + 5, y: p.y + 1.66, z: p.z + 3 }; if (!physics.lineOfSight({ x: p.x, y: p.y + 1.9, z: p.z }, eye)) { beast.update(1 / 60, null); continue; } beast.update(1 / 60, eye); if (beast.doing === 'wave') { waves++; facing = Math.abs(beast.yaw - Math.atan2(5, 3)); } }
  assert.ok(waves > 60 && facing < 0.2, `waved for ${waves} frames, ${facing}`);
});

test('a visit begins on a different street each time, somewhere you can stand and see along', () => {
  const places = startingPlaces(terrain, physics), streets = new Set(places.map((p) => p.street)); assert.ok(places.length > 100 && streets.size > 12, `${places.length} places on ${streets.size} streets`);
  for (const p of places) assert.ok(free(p.x, p.z) && terrain.beyond(p.x, p.z) < -14 && !physics.roomAt(p.x, terrain.height(p.x, p.z) + 1.6, p.z), `${p.street} ${p.x},${p.z}`);
  const seen = new Set(), him = { x: 50, z: -290 }; let clear = 0;
  for (let i = 0; i < 200; i++) { const s = pickStart(places, physics, terrain, Math.random, him); seen.add(s.street); assert.ok(Math.hypot(s.x - him.x, s.z - him.z) > 40); const y = terrain.height(s.x, s.z) + 1.66, ex = s.x - Math.sin(s.yaw) * 5, ez = s.z - Math.cos(s.yaw) * 5; if (physics.lineOfSight({ x: s.x, y, z: s.z }, { x: ex, y: terrain.height(ex, ez) + 1.66, z: ez })) clear++; }
  assert.ok(seen.size > 9, `${seen.size} streets`); assert.ok(clear > 185, `${clear} of 200 look along the street`);
});

test('meeting the Beast: he speaks once, and is far away along the lake when the screen clears', () => {
  const spots = network(town.trails, (x, z) => town.stroll(x, z) && terrain.roadEdge(x, z) > 1.5 && !physics.blocked(x, z, 0.45)), starts = new Set();
  for (let seed = 1; seed <= 20; seed++) {
    const beast = new Beast({ spots, physics, terrain, seed }), p = { ...beast.pos }, log = []; starts.add(`${Math.round(p.x / 10)},${Math.round(p.z / 10)}`);
    const eye = { x: p.x + 1.4, y: p.y + 1.66, z: p.z + 1 }, m = new Meeting({ length: 4, speak: (t) => log.push(['speak', t]), hush: () => log.push(['hush']), moved: () => { assert.equal(m.fade, 1); beast.slipAway(eye); log.push(['moved']); } });
    assert.ok(!m.meets({ x: p.x + 9, y: eye.y, z: p.z }, beast, physics)); if (!m.meets(eye, beast, physics)) continue;
    m.begin(); let on = 0; for (let i = 0; i < 60 * 8; i++) { const held = i > 120 && i < 160; m.update(1 / 60, held); if (m.face) on++; }
    assert.deepEqual(log.map((l) => l[0]), ['speak', 'hush', 'speak', 'hush', 'moved']); assert.ok(log[2][1] > 1 && on > 230 && !m.on && m.fade === 0, 'picks up where he left off, then ends');
    const q = beast.pos, d = Math.hypot(q.x - p.x, q.z - p.z); assert.ok(d > 50, `only ${d} m away`); assert.ok(!m.meets(eye, beast, physics));
    for (let i = 0; i < 60 * 30; i++) { beast.update(1 / 60, null); assert.ok(!physics.blocked(q.x, q.z, 0.2)); }
  }
  assert.ok(starts.size > 12, `${starts.size} different beginnings`);
});

test('the game is the centre and the whole of the lake, and the mist closes it off', () => {
  for (const [x, z] of terrain.lake.pts) assert.ok(past(x, z) < -8, `the lake at ${x},${z} is inside`);
  for (const [x, z] of [[-150, -100], [220, -290], [0, 0], [20, 100]]) assert.ok(past(x, z) < 0, `${x},${z}`);
  for (let a = 0; a < 6.28; a += 0.1) assert.ok(Math.abs(past(MIDDLE[0] + CIRCLE.r * Math.cos(a), MIDDLE[1] + CIRCLE.r * Math.sin(a))) < 1e-6, 'a circle');
  for (const v of VENUES) assert.ok(past(v.x, v.z) < -20, v.name); for (const g of Object.values(GROUNDS)) assert.ok(past(...g.at) < -10, g.name);
  assert.ok(past(AREA.x0 - 1, 0) > 0 && past(0, AREA.z1 + 1) > 0 && past(-250, -500) > 60);
  for (const [name, x, z] of [['Foley Road', 220, 140], ['Foley Road', 110, 155], ['Onslow Road', 405, 180], ['The Crease', 250, 50], ['Hills View', 380, 0]]) assert.ok(past(x, z) > 10, `${name} is gone`);
  assert.ok(!terrain.roads.some((r) => /Foley|Onslow|Hills View|Russett|Reevers|Perry Close|Ash Tree/.test(r.name || '')));
});

test('each hidden find has its own clearing among the trees, and can be walked to', () => {
  assert.equal(town.finds.length, 11); assert.equal(new Set(town.finds.map((f) => f.id)).size, 11);
  for (const f of town.finds) {
    assert.ok(reached(f.x, f.z, Math.ceil(f.r / S)), `${f.id} can be reached`); assert.ok(terrain.lake.signed(f.x, f.z) > 3 && terrain.offWays(f.x, f.z, 3, 2), `${f.id} stands clear`);
    for (const g of town.finds) if (g !== f) assert.ok(Math.hypot(f.x - g.x, f.z - g.z) > 20, `${f.id} and ${g.id}`);
  }
});

test('the finds are spread over the whole town, so that five cannot be had from one part of it', () => {
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); for (const f of town.finds) for (const g of town.finds) if (f !== g) assert.ok(far(f, g) > 70, `${f.id} and ${g.id}: ${far(f, g).toFixed(0)} m`);
  assert.ok(town.finds.filter((f) => town.byLake(f.x, f.z)).length <= 3, 'most are away from the lake'); for (const f of town.finds) assert.ok(past(f.x, f.z) < -10, `${f.id} is well inside the glass`);
  for (const f of town.finds) { const near = town.finds.map((g) => far(f, g)).sort((a, b) => a - b); assert.ok(near[4] > 110, `five round ${f.id} within ${near[4].toFixed(0)} m`); }
  for (const g of Object.values(GROUNDS)) for (const f of town.finds) assert.ok(groundAt(f.x, f.z) !== Object.keys(GROUNDS).find((k) => GROUNDS[k] === g), `${f.id} leaves ${g.name} free`);
  const off = (f) => Math.min(...terrain.roads.flatMap((r) => r.pts.slice(1).map(([x1, z1], i) => { const [x0, z0] = r.pts[i], u = x1 - x0, v = z1 - z0, k = Math.max(0, Math.min(1, ((f.x - x0) * u + (f.z - z0) * v) / (u * u + v * v || 1))); return Math.hypot(f.x - x0 - k * u, f.z - z0 - k * v); })));
  for (const f of town.finds) assert.ok(off(f) > 25, `${f.id} is ${off(f).toFixed(0)} m from a road`);
});

test('nothing grows, lies or stands on a road or a path', () => {
  const flat = /^(edging|waymark|deck|plate|platform|ramp|board|lake-board|lifebelt)$/; let n = 0;
  for (const f of town.flora.values()) for (const [kind, list] of Object.entries(f.plants)) if (kind !== 'ivy') for (const [x, z] of list) { n++; assert.ok(terrain.roadEdge(x, z) > 0 && terrain.pathLines.distance(x, z) > 0, `${kind} at ${x},${z}`); }
  for (const c of chunks) for (const q of c.props) if (!flat.test(q.kind)) assert.ok(terrain.roadEdge(q.x, q.z) > 0 && terrain.pathLines.distance(q.x, q.z) > 0, `${q.kind} at ${q.x},${q.z}`);
  assert.ok(n > 15000 && town.poles.length > 35, `${n} plants, ${town.poles.length} poles`);
});

test('an arm comes up only over deep water, well away from you, and always sinks again', () => {
  let seed = 9; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, lake = terrain.lake, deck = town.decks[0], eye = { x: deck.x, z: deck.z }, deep = new Deep(lake, random), quiet = new Deep(lake, random); let ups = 0, gone = 0, slaps = 0; const waits = []; let last = 0, t = 0;
  deep.onBreak = (a) => { ups++; waits.push(t - last); last = t; assert.ok(lake.signed(a.x, a.z) < -4 && Math.hypot(a.x - eye.x, a.z - eye.z) > 9, `${a.x},${a.z}`); }; deep.onGone = () => gone++; deep.onSlap = (a, x, z) => { slaps++; assert.ok(lake.signed(x, z) < 0); };
  for (let i = 0; i < 20 * 3600; i++) { t += 0.05; deep.update(0.05, eye, 0); quiet.update(0.05, { x: 0, z: 0 }, 0); }
  assert.ok(ups > 20 && ups < 130 && slaps > 3, `${ups} in an hour, ${slaps} slaps`); assert.ok(ups - gone <= 3); assert.equal(quiet.arms.length, 0, 'none in the town'); assert.ok(Math.max(...waits) - Math.min(...waits) > 30, 'at no fixed time'); assert.ok(CLIPS.rise.up > 0);
});

test('you walk at one speed, and there is no torch', () => {
  const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'); assert.equal(typeof Player, 'function');
  assert.match(read('src/player.js'), /SPEED = 5\.6/); assert.ok(!/shift/i.test(read('src/player.js')), 'no running key');
  for (const f of ['src/main.js', 'src/player.js', 'src/ui.js', 'src/fx/post.js', 'src/fx/materials.js', 'index.html']) assert.ok(!/torch/i.test(read(f)), f);
});

test('whatever comes out of the lake is back under within ten seconds', () => {
  let seed = 4; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, deck = town.decks[0], eye = { x: deck.x, z: deck.z }; let shows = 0;
  for (const kind of ['peek', 'arm', 'several']) for (let k = 0; k < 40; k++) {
    const deep = new Deep(terrain.lake, random); let first = null, last = 0, t = 0; deep.wait = 1e9; deep.onBreak = () => { first ??= t; }; deep.onGone = () => { last = t; };
    if (!deep.stir(eye, 0, kind)) continue; for (; t < 40; t += 1 / 60) deep.update(1 / 60, eye, 0);
    assert.ok(first !== null && last > first && !deep.arms.length, `${kind} came and went`); assert.ok(last - first <= 10, `${kind} was up for ${(last - first).toFixed(1)} s`); shows++;
  }
  assert.ok(shows > 100, `${shows}`);
});

test('nothing in the game can ask for a microphone or a camera', () => {
  const read = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? read(new URL(`${f.name}/`, dir)) : /\.(js|html)$/.test(f.name) ? [[f.name, fs.readFileSync(new URL(f.name, dir), 'utf8')]] : []));
  for (const [name, text] of [...read(new URL('../src/', import.meta.url)), ['index.html', fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')]]) assert.ok(!/getUserMedia|mediaDevices|SpeechRecognition|MediaRecorder/.test(text), name);
});

test('fronts set out from photographs use only the letters the builder knows', () => {
  let n = 0; for (const p of [...houses, ...town.buildings.flatMap((b) => b.plots || [])]) if (p.ground !== undefined) { n++; assert.match(p.ground, /^[wdab.]+$/, p.terrace || p.listed); assert.ok(p.w / p.ground.length > 1.1, `${p.terrace || p.listed}: ${p.w.toFixed(1)} m for ${p.ground}`); }
  assert.ok(n > 40, `${n} fronts`);
});

test('every find can be collected from the ground round it, looking at its foot, its middle or its top', () => {
  let at; const actions = new Actions((a, b) => physics.lineOfSight(a, b), { read: () => ({ has: [], done: [] }), write() {} }); new Collection(town.finds, actions, { eye: () => at });
  for (const f of town.finds) {
    const wide = f.solid.posts ? 2.6 : Math.hypot(f.solid.box[0], f.solid.box[2]) / 2, top = f.tall || f.solid.height || f.solid.box[1]; let sides = 0;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 2 * Math.PI, d = wide + 1.2, x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d; if (!free(x, z)) continue; sides++;
      for (const h of [0.2, top / 2, top - 0.15, 1.66]) { at = { x, z, y: terrain.height(x, z) + 1.66, yaw: Math.atan2(x - f.x, z - f.z) }; at.pitch = Math.atan2(f.y + h - at.y, d); assert.equal(actions.look(at)?.id, `find-${f.id}`, `${f.id} from side ${k} at ${h}`); }
      at.yaw += Math.PI; at.pitch = 0; assert.equal(actions.look(at), null, `${f.id} from behind you`);
    }
    assert.ok(sides >= 6, `${f.id}: room to stand on ${sides} sides`);
  }
});

test('nothing stands on the railway but the train', () => {
  const clear = (x, z, what) => { const [u, v] = LINE.take(x, z); assert.ok(Math.abs(u) > 1.9 || under(v, 1), `${what} on the rails, ${v.toFixed()} m along`); };
  for (const { plants } of town.flora.values()) for (const [kind, list] of Object.entries(plants)) for (const p of list) clear(p[0], p[1], kind); // the train goes through none of it
  for (const c of chunks) { for (const p of c.props) if (Number.isFinite(p.x)) clear(p.x, p.z, p.kind); for (const p of c.cars) clear(p.x ?? p[0], p.z ?? p[1], 'a car'); for (const p of [...c.trees, ...c.evergreens]) clear(p[0], p[1], 'a tree'); for (const p of c.lamps) clear(p.x ?? p[0], p.z ?? p[1], 'a lamp'); }
  for (let z = 0; z < LINE.long; z += 0.25) if (!under(z) && LINE.tunnel.every((q) => Math.abs(q - z) > 5)) for (const x of [-1.4, 0, 1.4]) { const p = LINE.platform; if (x < 0 && z > p.z0 - 14 && z < p.z1 + 5) continue; const [X, Z] = LINE.put(x, z); assert.ok(!physics.blocked(X, Z, 0.2), `a wall on the rails, ${z} m along`); }
});
