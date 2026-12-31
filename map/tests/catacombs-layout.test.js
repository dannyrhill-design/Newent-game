import assert from 'node:assert/strict';
import test from 'node:test';
import { CLEAR, DOOR, ROOMS, STYLES, THEMES, VIALS, bridges, corners, into, lay, out, overlap, steps } from '../src/catacombs/layout.js';

const plans = Array.from({ length: 60 }, (_, i) => lay(i * 104729 + 1));

test('eighty rooms, with a vial in one of each kind', () => {
  assert.equal(VIALS.length, 7); assert.equal(new Set(VIALS.map((v) => STYLES[v].theme)).size, THEMES.length);
  for (const p of plans) {
    assert.equal(p.rooms.length, ROOMS); assert.equal(p.rooms.filter((r) => r.vial).length, 7); for (const v of VIALS) assert.equal(p.rooms[p.vials[v]].style, v);
    for (const s of Object.keys(STYLES)) assert.ok(p.rooms.filter((r) => r.style === s).length >= 3, s);
    const far = steps(p, 0); for (const v of VIALS) assert.ok(far[p.vials[v]] > CLEAR && CLEAR === 5, 'none within five rooms of the start');
  }
});

test('every room can be reached, has two ways out at least, and no tunnel is the only way anywhere', () => {
  for (const p of plans) { const b = bridges(ROOMS, p.tunnels.map((t) => [t.a, t.b])); assert.ok(b.whole); assert.equal(b.found.length, 0); for (const r of p.rooms) { assert.ok(r.doors.length >= 2); assert.ok(r.doors.length <= (r.id ? 6 : 7)); } }
});

test('nothing stands in anything else', () => {
  for (const p of plans) {
    const boxes = p.rooms.map((r) => (r.round ? Array.from({ length: 16 }, (_, i) => ({ x: Math.cos(i * 0.3927) * (r.w / 2 + 1), z: Math.sin(i * 0.3927) * (r.w / 2 + 1) })) : corners(r, 0.9)));
    boxes.forEach((a, i) => { for (let j = i + 1; j < boxes.length; j++) assert.ok(!overlap(a, boxes[j]), `rooms ${i} and ${j}, plan ${p.seed}`); });
    const lanes = p.tunnels.map((t) => t.path.slice(1).map((b, i) => { const a = t.path[i], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = ((b.z - a.z) / l) * 1.5, nz = (-(b.x - a.x) / l) * 1.5; return [{ x: a.x + nx, z: a.z + nz }, { x: b.x + nx, z: b.z + nz }, { x: b.x - nx, z: b.z - nz }, { x: a.x - nx, z: a.z - nz }]; }));
    p.tunnels.forEach((t, i) => { for (const lane of lanes[i]) p.rooms.forEach((r, j) => { if (j !== t.a && j !== t.b) assert.ok(!overlap(lane, corners(r, 0.3)), `tunnel ${i}, room ${j}, plan ${p.seed}`); }); for (let j = i + 1; j < lanes.length; j++) for (const a of lanes[i]) for (const b of lanes[j]) assert.ok(!overlap(a, b), `tunnels ${i} and ${j}, plan ${p.seed}`); });
  }
});

test('doorways are in their walls and clear of one another, and sizes run from a squash court to several tennis courts', () => {
  const sizes = plans.flatMap((p) => p.rooms.slice(1).map((r) => r.w * r.d)); assert.ok(Math.min(...sizes) >= 9.75 * 6.4 && Math.min(...sizes) < 110); assert.ok(Math.max(...sizes) > 23.77 * 10.97 * 2);
  for (const p of plans) for (const r of p.rooms.slice(1)) for (const d of r.doors) { assert.ok(Math.abs(d.at) + DOOR / 2 + 0.5 < (d.nx ? r.d : r.w) / 2); for (const e of r.doors) if (e !== d && e.side === d.side) assert.ok(Math.abs(e.at - d.at) > 4); const q = out(r, d.x, d.z), b = into(r, q.x, q.z); assert.ok(Math.hypot(b.x - d.x, b.z - d.z) < 1e-9); }
});

test('the same number gives the same catacombs', () => { assert.deepEqual(lay(5), lay(5)); assert.notDeepEqual(lay(5).rooms[3], lay(6).rooms[3]); });
