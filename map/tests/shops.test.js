import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { planShambles, inShambles, ENDS } from '../src/world/shambles.js';
import { SHOPS, DOOR, shopDoors } from '../src/world/shops.js';
import { ShopRooms, Movers } from '../src/build/shops.js';
import { Doors } from '../src/world/pockets.js';
import { MOST } from '../src/fx/pub.js';
import { MeshoptDecoder } from '../src/vendor/meshopt_decoder.js';

const read = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url))), terrain = new Terrain(read('../public/data/world.json')), fits = read('../src/world/shopfits.json');
const physics = new Physics(terrain), plan = planShambles(terrain, physics), street = shopDoors(plan.houses), shops = new ShopRooms(street, fits, physics, '', {});
const model = (id) => read(`../public/models/shops/${id}.json`), S = 0.25;

/** Everywhere you can get to on foot from a spot. */
function reach(x0, z0, y0, keep = () => true) {
  const seen = new Map([['0,0', { x: x0, y: y0, z: z0 }]]), todo = [[0, 0]];
  while (todo.length) { const [i, j] = todo.pop(), here = seen.get(`${i},${j}`); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${i + a},${j + c}`; if (seen.has(k)) continue; const x = x0 + (i + a) * S, z = z0 + (j + c) * S, p = { x, y: here.y, z }; if (!keep(x, z)) continue; physics.resolve(p); if (Math.hypot(p.x - x, p.z - z) > 0.02) continue; const y = physics.ground(x, z, here.y); if (Math.abs(y - here.y) > 0.5) continue; seen.set(k, { x, y, z }); todo.push([i + a, j + c]); } }
  return [...seen.values()];
}
const [ax, az] = [Object.values(ENDS)[0]].map((e) => (Array.isArray(e[0]) ? e[0] : e))[0], lanes = reach(ax, az, terrain.height(ax, az), (x, z) => inShambles(x, z) || Math.hypot(x - ax, z - az) < 5);

for (const s of SHOPS) test(`${s.name}: from the lane through its door, all round the shop, and out again`, () => {
  const doors = new Doors(street, terrain, SHOPS), out = street[s.id], player = { pos: {}, yaw: 0.3, pitch: 0, held: false, place(x, z, yaw, pitch, y = Infinity) { this.pos = { x, z, y: physics.ground(x, z, y) }; this.yaw = yaw; } };
  const step = (dx, dz, want) => { for (let i = 0; i < 400 && !!doors.inside !== want; i++) { if (!player.held) { player.pos.x += dx * 0.05; player.pos.z += dz * 0.05; player.pos.y = physics.ground(player.pos.x, player.pos.z, player.pos.y); physics.resolve(player.pos); } doors.update(0.016, player); } assert.equal(!!doors.inside, want); };
  assert.ok(lanes.some((p) => Math.hypot(p.x - out.x - out.nx * 0.7, p.z - out.z - out.nz * 0.7) < 0.5), 'the lanes lead to its door');
  player.place(out.x + out.nx * 0.7, out.z + out.nz * 0.7, 0, 0); doors.update(0.016, player); assert.equal(doors.going, null, 'the lane is not the door');
  step(-out.nx, -out.nz, true); assert.equal(doors.inside.id, s.id); const at = player.pos; assert.equal(physics.roomAt(at.x, at.y + 1.6, at.z)?.name, s.name); assert.ok(Math.abs(at.y - s.up) < 0.01); assert.ok(s.up >= 420 && s.up + s.h < 700);
  const start = { ...at }; physics.resolve(start); assert.ok(Math.hypot(start.x - at.x, start.z - at.z) < 0.02, 'you do not arrive inside something');
  const all = reach(at.x, at.z, at.y); for (const q of all) assert.ok(Math.abs(q.x - out.x) < s.w / 2 && q.z > out.z - s.d && q.z < out.z + 1.01, 'the walls hold');
  assert.ok(all.length * S * S > s.w * s.d * 0.2, `${(all.length * S * S).toFixed(1)} square metres to walk in`); assert.ok(all.some((q) => q.z - out.z < -s.d * 0.55), 'you can go well in');
  const f = fits[s.id]; assert.ok(f.lamps.length && f.lamps.length <= MOST, `${f.lamps.length} lamps`);
  for (const a of [f.act, ...(f.more || [])]) assert.ok(a.does && a.says);
  for (const a of [f.act, ...(f.more || [])]) assert.ok(all.some((q) => Math.hypot(q.x - out.x - a.at[0], q.y + 1.6 - s.up - a.at[1], q.z - out.z - a.at[2]) - a.size < 1.7), 'its action can be reached');
  step(0, 1, false); assert.ok(Math.hypot(player.pos.x - out.x, player.pos.z - out.z) < 1.2 && player.pos.y < 100); for (let i = 0; i < 60; i++) doors.update(0.016, player); assert.equal(doors.inside, null, 'it does not pull you back in'); assert.equal(doors.veil, 0);
});

test('every shop has its own room, door, window and model, and no two rooms share a height', () => {
  const nodes = model('doors').nodes.map((n) => n.name); assert.equal(new Set(SHOPS.map((s) => s.up)).size, SHOPS.length); assert.equal(plan.houses.filter((h) => h.shop).length, SHOPS.length);
  for (const s of SHOPS) { assert.ok(nodes.includes(`door-${s.id}`) && nodes.includes(`window-${s.id}`), s.id); assert.ok(model(s.id).meshes.length); assert.ok(shops.all[s.id].street.half * 2 <= DOOR.w + 0.01); }
});

test('the packed shapes open again, whole', () => {
  for (const id of ['doors', ...SHOPS.map((s) => s.id)]) { const d = model(id), bin = Buffer.from(d.buffers[0].uri.split(',')[1], 'base64');
    for (const m of d.meshes) for (const p of m.primitives) { const get = (i) => { const e = d.bufferViews[d.accessors[i].bufferView].extensions.EXT_meshopt_compression, to = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(to, e.count, e.byteStride, new Uint8Array(bin.subarray(e.byteOffset, e.byteOffset + e.byteLength)), e.mode, e.filter); return { a: d.accessors[i], to }; }; const pos = get(p.attributes.POSITION), idx = get(p.indices), P = new Float32Array(pos.to.buffer), I = idx.a.componentType === 5125 ? new Uint32Array(idx.to.buffer) : new Uint16Array(idx.to.buffer); assert.ok(I.length && I.length % 3 === 0); for (const i of I) assert.ok(i < pos.a.count); P.forEach((v, i) => assert.ok(v >= pos.a.min[i % 3] - 0.002 && v <= pos.a.max[i % 3] + 0.002, `${id}: ${v}`)); }
    for (const im of d.images || []) if (im.uri) assert.ok(fs.existsSync(new URL(`../public/models/shops/${im.uri}`, import.meta.url)), im.uri); }
});

test('a door whose room does not come lets you go again, and a lid opens and shuts', () => {
  const doors = new Doors(street, terrain, SHOPS), out = street.books, player = { pos: { x: out.x - out.nx * 0.3, y: terrain.height(out.x, out.z), z: out.z - out.nz * 0.3 }, yaw: 0, pitch: 0, held: false, place(x, z) { this.pos = { x, y: 20, z }; } }; let tries = 0; doors.ready = () => (++tries < 5 ? false : null);
  for (let i = 0; i < 200; i++) doors.update(0.016, player); assert.equal(doors.inside, null); assert.equal(player.held, false); assert.equal(doors.veil, 0);
  const lid = new THREE.Object3D(); lid.userData.open = { name: 'lid', axis: 'x', angle: 1, time: 1 }; const body = new THREE.Group(); body.add(lid); const m = new Movers(body); assert.ok(m.toggle('lid')); for (let i = 0; i < 80; i++) m.update(i / 60, 1 / 60); assert.ok(Math.abs(lid.rotation.x - 1) < 0.01); m.toggle('lid'); for (let i = 0; i < 80; i++) m.update(i / 60, 1 / 60); assert.ok(Math.abs(lid.rotation.x) < 0.01);
});

test('the coffin maker is a hall behind a small door, with the great doorway shut at its end', () => {
  const s = SHOPS.find((q) => q.id === 'coffins'), f = fits.coffins; assert.ok(s.w * s.d > 8 * 4 * 5 && s.h > 10, 'far bigger than its house');
  const gate = f.more.find((a) => a.name === 'gates'); assert.ok(gate && !gate.opens, 'shut, until the catacombs are there'); assert.ok(Math.abs(gate.at[0] - s.door.x) < 0.01 && gate.at[2] < -s.d + 2.5, 'straight ahead as you come in');
  const d = model('coffins'), leaf = (n) => d.nodes.find((q) => q.name === n); for (const n of ['gate-left', 'gate-right']) { const l = leaf(n); assert.equal(l.extras.open.name, n); assert.equal(l.extras.open.axis, 'y'); }
  assert.ok(leaf('gate-left').translation[0] < 0 && leaf('gate-right').translation[0] > 0); assert.ok(leaf('gate-left').extras.open.angle * leaf('gate-right').extras.open.angle < 0, 'they swing apart');
});
