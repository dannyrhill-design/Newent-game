import assert from 'node:assert/strict';
import test from 'node:test';
import { lay, out } from '../src/catacombs/layout.js';
import { Solid, inside } from '../src/catacombs/solid.js';
import { build } from '../src/catacombs/rooms/index.js';
import { tunnel } from '../src/catacombs/rooms/tunnel.js';

const run = (g) => { let q; do q = g.next(); while (!q.done); return q.value; };
const place = (at, rooms) => ({ id: at.id, at, ...(at.tunnel ? run(tunnel(at, rooms)) : run(build(at))), toWorld: (x, y, z) => ({ ...(at.tunnel || at.round ? { x, z } : out(at, x, z)), y }) });
const G = 0.2;
/** Every spot that can be walked to from a point, on a fine grid: 'i,j' -> where. */
function walk(solid, from, limit) {
  const found = new Map(), queue = []; const go = (x, z, y, i, j) => { const key = `${i},${j}`; if (found.has(key) || !limit(x, z)) return; const g = solid.ground(x, z, y), p = { x, y: g, z }; solid.resolve(p); if (Math.hypot(p.x - x, p.z - z) > 0.02) return; found.set(key, p); queue.push([i, j, p]); };
  go(from.x, from.z, 0, Math.round(from.x / G), Math.round(from.z / G)); for (const [i, j, p] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) go((i + a) * G, (j + b) * G, p.y, i + a, j + b); return found;
}
for (const seed of (process.env.SEEDS || '3,11').split(',').map(Number)) test(`every room of game ${seed} can be walked through, and what is in it reached`, () => {
  const plan = lay(seed), bad = [];
  for (const at of plan.rooms) {
    const p = place(at, plan.rooms), solid = new Solid(); solid.add(p); const name = `${at.id} ${at.style}${at.vial ? ' with a vial' : ''}`, doors = at.doors.map((d) => at.round ? { x: at.x + d.x - d.nx * 0.8, z: at.z + d.z - d.nz * 0.8 } : out(at, d.x - d.nx * 0.7, d.z - d.nz * 0.7)); if (at.round) { const q = plan.tunnels.filter((t) => t.a === 0 || t.b === 0).map((t) => (t.a === 0 ? t.path[0] : t.path.at(-1))); q.forEach((e, i) => { const l = Math.hypot(e.x, e.z); doors[i] = { x: e.x * (1 - 0.8 / l), z: e.z * (1 - 0.8 / l) }; }); }
    const can = walk(solid, doors[0], (x, z) => inside(at, x, z, 0.35)), spots = [...can.values()], near = (q, by) => spots.some((s) => Math.hypot(s.x - q.x, s.z - q.z) < by); for (const s of spots) if (!inside(at, s.x, s.z, -0.2) && !doors.some((d) => Math.hypot(s.x - d.x, s.z - d.z) < 1.7)) { bad.push(`${name}: you can walk into a wall`); break; }
    doors.forEach((d, i) => { if (!near(d, 0.45)) bad.push(`${name}: no way to door ${i}`); }); if (can.size * G * G < at.w * at.d * 0.25) bad.push(`${name}: hardly room to move, ${((can.size * G * G * 100) / at.w / at.d).toFixed()}%`);
    for (const a of p.kit.acts) { const q = p.toWorld(a.x, a.y, a.z), eye = (s) => Math.hypot(s.x - q.x, s.y + 1.66 - q.y, s.z - q.z) - (a.size ?? 0.3); if (!spots.some((s) => eye(s) < (a.reach ?? 1.9) - 0.15)) bad.push(`${name}: out of reach: ${a.does}, ${Math.min(...spots.map(eye)).toFixed(2)} of ${a.reach}`); }
    assert.equal(!!at.vial, p.kit.acts.some((a) => a.vial), name); assert.equal(p.kit.statues.length, at.vial ? 1 : 0, name); if (at.vial) { const s = p.kit.statues[0], v = p.kit.vial; if (Math.hypot(s.x - v.x, s.z - v.z) > 9.5) bad.push(`${name}: he points from too far away`); }
  }
  for (const t of plan.tunnels) { const p = place(t, plan.rooms), solid = new Solid(); solid.add(p); const [a, b] = [t.path[0], t.path.at(-1)], mid = { x: (t.path[0].x * 0.1 + t.path[1].x * 0.9), z: t.path[0].z * 0.1 + t.path[1].z * 0.9 }, box = [Math.min(a.x, b.x, ...t.path.map((q) => q.x)) - 3, Math.max(a.x, b.x, ...t.path.map((q) => q.x)) + 3, Math.min(a.z, b.z, ...t.path.map((q) => q.z)) - 3, Math.max(a.z, b.z, ...t.path.map((q) => q.z)) + 3], can = [...walk(solid, mid, (x, z) => x > box[0] && x < box[1] && z > box[2] && z < box[3]).values()]; for (const e of [a, b]) if (!can.some((s) => Math.hypot(s.x - e.x, s.z - e.z) < 0.5)) bad.push(`tunnel ${t.id}: no way through`); }
  assert.deepEqual(bad, []);
});
