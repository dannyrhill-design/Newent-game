import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { town as layTown } from '../src/world/town.js';
import { church, churchyard } from '../src/build/church.js';
import { boundaryWalls } from '../src/build/props.js';
import { VENUES } from '../src/world/layout.js';
import { Batch } from '../src/build/batch.js';
import { plots, houseSolids } from '../src/build/houses.js';
import { venue, houseRoom } from '../src/build/venues.js';
import { marketHouse } from '../src/build/marketHouse.js';
import { planShambles, crossing, toWorld, inShambles, ENDS, XS, ZS } from '../src/world/shambles.js';
import { inForest, gape } from '../src/world/forest.js';
import { POCKETS, Doors, streetDoors } from '../src/world/pockets.js';
import { SPOTS } from '../src/world/regulars.js';
import { pubs } from '../src/build/pubs.js';
import { Whisperers } from '../src/world/whisperers.js';
import { ROOM_MOODS } from '../src/world/moods.js';
import { Meeting } from '../src/meeting.js';
import * as THREE from 'three';
import { Machines } from '../src/build/machines.js';
import { FRUITS, FRUIT_SIZE, MACHINES, SIZE as ARCADE } from '../src/world/machines.js';
import { MOST } from '../src/fx/pub.js';
import { kebabDoor } from '../src/world/kebab.js';
import { CLUB } from '../src/build/club.js';

const terrain = new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url))));
const physics = new Physics(terrain), houses = plots(terrain); houses.forEach((p) => houseSolids(p, terrain, physics)); const plan = planShambles(terrain, physics);
const signs = { get: () => ({ w: 400, h: 64, uv: undefined }) }; VENUES.forEach((v) => venue(new Batch(), v, terrain, physics, signs)); const george = houses.find((h) => h.enter === 'george'); houseRoom(new Batch(), george, terrain, physics, signs);
marketHouse(new Batch(), terrain, physics); church(new Batch(), terrain, physics); churchyard(new Batch(), terrain, physics); boundaryWalls(new Batch(), terrain, physics);
const town = layTown(terrain.data, terrain, physics);
const mats = new Proxy({}, { get: (_, k) => (typeof k === 'string' ? new THREE.MeshBasicMaterial({ name: k }) : undefined), has: () => true }), street = { ...streetDoors(george), kebab: kebabDoor() }, rooms = pubs(street, terrain, physics, signs, mats);

/** Everywhere you can get to on foot from a spot, on a half-metre grid. */
function reach(x0, z0, keep, y0 = terrain.height(x0, z0), S = 0.35) {
  const seen = new Map(), key = (i, j) => `${i},${j}`, todo = [[0, 0]]; seen.set('0,0', { x: x0, y: physics.ground(x0, z0, y0), z: z0 });
  while (todo.length) { const [i, j] = todo.pop(), here = seen.get(key(i, j)); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + c); if (seen.has(k)) continue; const p = { x: x0 + (i + a) * S, y: here.y, z: z0 + (j + c) * S }, x = p.x, z = p.z; if (!keep(x, z)) continue; physics.resolve(p); if (Math.hypot(p.x - x, p.z - z) > 0.02) continue; const y = physics.ground(x, z, here.y); if (Math.abs(y - here.y) > 0.5) continue; seen.set(k, { x, y, z }); todo.push([i + a, j + c]); } }
  return [...seen.values()];
}

test('the Shambles can be walked right through, and every way in joins the same maze', () => {
  const ends = Object.values(ENDS).map(([x, z]) => (Array.isArray(x) ? x : [x, z])), [ax, az] = ends[0], all = reach(ax, az, (x, z) => { const d = Math.min(...ends.map((e) => Math.hypot(x - e[0], z - e[1]))); return inShambles(x, z) || d < 5; });
  for (const [x, z] of ends) assert.ok(all.some((p) => Math.hypot(p.x - x, p.z - z) < 0.9), `way in at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  assert.ok(all.length * 0.35 * 0.35 > 120, 'plenty of lane');
  assert.ok(plan.lanterns.length > 8 && plan.houses.length > 20);
});

test('buildings stand over the lanes of the Shambles on both sides', () => { for (const h of plan.houses) assert.ok(h.h > 4 || h.H > 4 || h.floors >= 2 || h.storeys >= 2 || h.top > 4, JSON.stringify(h).slice(0, 200)); });

test('trees with faces stand beside the forest paths, never on them, and some of them move', () => {
  assert.ok(town.faces.length > 60); assert.ok(town.faces.filter((f) => f.awake).length > 30 && town.faces.some((f) => !f.awake)); assert.ok(new Set(town.faces.map((f) => f.face)).size >= 4);
  for (const f of town.faces) { assert.ok(inForest(f.x, f.z)); assert.ok(terrain.offWays(f.x, f.z, 0.5), `${f.x}, ${f.z}`); }
  let widest = 0, shut = 1; for (let t = 0; t < 8; t += 0.05) { const near = gape(t, 0.3, 3), far = gape(t, 0.3, 40); assert.ok(near >= 0 && near <= 1 && far <= near); widest = Math.max(widest, near); shut = Math.min(shut, near); } assert.ok(widest > 0.9 && shut === 0);
});

test('trees near you whisper, and only those', () => {
  const w = new Whisperers(() => 0.4), ear = town.faces[10]; let heard = 0; for (let t = 0; t < 60; t += 0.05) { const s = w.update(0.05, { x: ear.x + 3, z: ear.z }, 0, town.faces, 5); if (s) { heard++; w.lasts(2); assert.ok(Math.hypot(s.tree.x - ear.x - 3, s.tree.z - ear.z) < 18.1); } } assert.ok(heard > 3);
  assert.equal(w.update(5, { x: 0, z: 0 }, 0, [], 5), null);
});

for (const p of POCKETS) test(`${p.name}: through the street door into a room bigger than the building, all of it reachable, and out again`, () => {
  const doors = new Doors(street, terrain), out = street[p.id], player = { pos: {}, yaw: 0.3, pitch: 0, held: false, place(x, z, yaw, pitch, y = Infinity) { this.pos = { x, z, y: physics.ground(x, z, y) }; this.yaw = yaw; } };
  const step = (dx, dz, want) => { for (let i = 0; i < 400 && !!doors.inside !== want; i++) { if (!player.held) { player.pos.x += dx * 0.05; player.pos.z += dz * 0.05; player.pos.y = physics.ground(player.pos.x, player.pos.z, player.pos.y); physics.resolve(player.pos); } doors.update(0.016, player); } assert.equal(!!doors.inside, want); };
  player.place(out.x + out.nx * 1.1, out.z + out.nz * 1.1, 0, 0); doors.update(0.016, player); assert.equal(doors.going, null, 'the pavement is not the door');
  step(-out.nx, -out.nz, true); const at = player.pos; assert.equal(physics.roomAt(at.x, at.y + 1.6, at.z)?.name, p.name); assert.ok(Math.abs(at.y - p.up) < 0.01);
  const own = p.id === 'roadhouse' ? george.w * 8 : VENUES.find((v) => v.room === p.name).w * VENUES.find((v) => v.room === p.name).depth; assert.ok(p.w * p.d > own * 1.15, `${p.w * p.d} against ${own}`);
  const all = reach(at.x, at.z, (x, z) => Math.abs(x - out.x) < p.w && Math.abs(z - out.z) < p.d + 3, at.y); assert.ok(all.length * 0.35 ** 2 > p.w * p.d * 0.42, `${all.length * 0.35 ** 2} square metres`);
  for (const q of all) assert.ok(Math.abs(q.x - out.x) < p.w / 2 && q.z > out.z - p.d && q.z < out.z + 1, 'the walls hold');
  for (const s of SPOTS[p.id]) { assert.ok(Math.abs(s.x) < p.w / 2 && s.z < 0 && s.z > -p.d); if (s.kind === 'seat' || s.kind === 'bench' || s.kind === 'stool' || s.kind === 'booth') assert.ok(all.some((q) => Math.hypot(q.x - out.x - s.x, q.z - out.z - s.z) < 2.2), `${s.id} can be seen up close`); }
  step(0, 1, false); assert.ok(Math.hypot(player.pos.x - out.x, player.pos.z - out.z) < 1.2); assert.ok(player.pos.y < 100); for (let i = 0; i < 60; i++) doors.update(0.016, player); assert.equal(doors.inside, null, 'it does not pull you back in'); assert.equal(doors.veil, 0);
  assert.ok(rooms[p.id].lamps.length > 8 && rooms[p.id].lamps.length <= 28, `${rooms[p.id].lamps.length} lamps`); assert.ok(ROOM_MOODS[p.name], 'has its own music');
});

test('the club: its stairs lead to the balcony, which can be walked from end to end, and nobody falls off it or gets on to the stage', () => {
  const p = POCKETS.find((q) => q.id === 'glam'), { x, z } = street.glam, inside = (a, c) => Math.abs(a - x) < p.w && Math.abs(c - z) < p.d + 3, below = reach(x, z - 1.5, inside, p.up), top = below.find((q) => q.y > p.up + CLUB.balcony - 0.01); assert.ok(top, 'the stairs can be climbed'); const all = [...below, ...reach(top.x, top.z, inside, top.y)], high = all.filter((q) => q.y > p.up + CLUB.balcony - 0.01), low = all.filter((q) => q.y < p.up + 0.01), near = (list, a, c) => list.some((q) => Math.hypot(q.x - x - a, q.z - z - c) < 0.6);
  for (const [a, c] of [[-11.4, -23], [11.4, -23], [14, -8], [3.4, -8.2], [2, -3.2], [-4, -3]]) assert.ok(near(high, a, c), `upstairs at ${a}, ${c}`); for (const [a, c] of [[0, -17], [-5, -12], [5, -22], [-9.5, -23], [9.5, -23], [-14, -11], [7, -10]]) assert.ok(near(low, a, c), `downstairs at ${a}, ${c}`);
  assert.ok(high.every((q) => q.z - z > CLUB.over.z || Math.abs(q.x - x) > CLUB.over.x)); assert.ok(all.every((q) => q.z - z > CLUB.stage.z || q.x - x > CLUB.stage.x || q.x - x < -CLUB.stage.x));
  for (const q of all.filter((o) => o.y > p.up + 0.3 && o.y < p.up + CLUB.balcony - 0.3)) assert.ok(q.x - x < CLUB.stairs.x1, 'only the stairs lie between');
});

test('rooms far above the town do not count when things are planted or built in it', () => {
  const d = street.gastro; assert.equal(physics.boxes.filter((b) => b.pocket).every((b) => b.y0 > 200), true); const x = d.x + d.nx * 6, z = d.z + d.nz * 6; assert.ok(physics.ground(x, z) < 100); assert.equal(physics.blocked(x, z, 0.3), false);
});

test('starting over drops a meeting that was under way', () => { let hushed = 0; const m = new Meeting({ length: 5, speak() {}, hush: () => hushed++, moved() {} }); m.begin(); for (let i = 0; i < 60; i++) m.update(0.05); assert.ok(m.on); m.reset(); assert.ok(!m.on && m.fade === 0 && hushed === 1); });

test('each pub has an arcade machine and a fruit machine in a corner, clear of everything, with room to stand at it', () => {
  const list = new Doors(street, terrain).list, box = (m, u, v) => ({ x: m.x + Math.cos(m.face) * u + Math.sin(m.face) * v, z: m.z - Math.sin(m.face) * u + Math.cos(m.face) * v });
  const inns = list.filter((p) => MACHINES[p.id]); assert.equal(inns.length, 3);
  for (const p of inns) for (const [spots, SIZE] of [[MACHINES, ARCADE], [FRUITS, FRUIT_SIZE]]) {
    const m = spots[p.id]; assert.ok(m, p.name); for (const u of [-SIZE.w / 2, 0, SIZE.w / 2]) for (const v of [0, SIZE.d / 2, SIZE.d]) { const c = box(m, u, v); assert.ok(Math.abs(c.x) < p.w / 2 - 0.05 && c.z < -0.05 && c.z > -p.d + 0.05, `${p.name}: ${c.x.toFixed(2)}, ${c.z.toFixed(2)}`); const q = { x: p.x + c.x, y: p.y, z: p.z + c.z }, was = { ...q }; physics.resolve(q, 0.02); assert.ok(Math.hypot(q.x - was.x, q.z - was.z) < 0.01, `${p.name} machine is inside something at ${c.x.toFixed(2)}, ${c.z.toFixed(2)}`); }
  }
  const { all, fruits } = new Machines(rooms, list, physics, null, '', {}); for (const m of [...Object.values(all), ...Object.values(fruits)]) physics.addBox(m.box);
  for (const p of inns) for (const m of [all[p.id], fruits[p.id]]) { const q = { ...m.stand }; physics.resolve(q); assert.ok(Math.hypot(q.x - m.stand.x, q.z - m.stand.z) < 0.01, `room to stand in ${p.name}`); assert.ok(rooms[p.id].lamps.length <= MOST); }
});
