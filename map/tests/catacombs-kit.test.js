import assert from 'node:assert/strict';
import test from 'node:test';
import { Kit, arc, prop } from '../src/catacombs/kit.js';
import { face, flat, frame, round, ARCHITRAVE, CORNICE, SKIRTING } from '../src/catacombs/shell.js';

/** How much of a kit's surface is seen from its right side. */
export function facing(k) {
  let good = 0, all = 0; for (const p of k.parts.values()) for (let i = 0; i < p.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((j) => p.idx[i + j] * 3), P = p.pos, u = [0, 1, 2].map((j) => P[b + j] - P[a + j]), v = [0, 1, 2].map((j) => P[c + j] - P[a + j]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = Math.hypot(...n); if (s < 1e-9) continue; all += s; const m = [0, 1, 2].map((j) => p.nor[a + j] + p.nor[b + j] + p.nor[c + j]); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0) good += s; }
  return good / all;
}
const room = { w: 12, d: 9, doors: [{ side: 'n', at: 2 }, { side: 'e', at: 0 }, { side: 's', at: -3 }] };
const shapes = {
  box: (k) => k.box('a', 0, 0, 0, 1, 2, 3), chamfered: (k) => k.box('a', 0, 0, 0, 1, 2, 3, { c: 0.1 }), lathe: (k) => k.lathe('a', 0, 0, 0, [[0.5, 0], [0.7, 0.4], [0.2, 1], [0, 1.1]], 12), ball: (k) => k.ball('a', 0, 1, 0, 1, { ry: 2 }), rod: (k) => k.rod('a', 0, 0, 0, 0.2, 1),
  tube: (k) => k.tube('a', [[0, 0, 0], [1, 0.2, 0], [2, 1, 0.5]], 0.1), ring: (k) => k.tube('a', arc(12, 1, 0, Math.PI * 2).slice(0, 12).map(([x, y]) => [x, y, 0]), 0.1, 8, { closed: true }), sheet: (k) => k.sheet('a', 4, 4, (u, v) => [u, v * v, -v]), cut: (k) => k.cut('a', [[0, 0], [2, 0], [2, 1], [0, 1]], 0.2, { holes: [[[0.5, 0.2], [1, 0.2], [1, 0.8], [0.5, 0.8]]] }), backwards: (k) => k.cut('a', [[0, 1], [2, 1], [2, 0], [0, 0]], 0.2),
  mirrored: (k) => k.at({ sx: -1 }, () => { k.box('a', 0, 0, 0, 1, 2, 3, { c: 0.1 }); k.lathe('a', 0, 0, 0, [[0.5, 0], [0.7, 0.4], [0.2, 1]], 12); }), cornice: (k) => round(k, room, 'a', CORNICE, 4), skirting: (k) => round(k, room, 'a', SKIRTING, 0, { gaps: true }), frame: (k) => frame(k, 'a', 0, 0, 2, 3, ARCHITRAVE), wall: (k) => face(k, 'a', 10, 0, 4, [1]), floor: (k) => flat(k, 'a', 5, 6, 0, { holes: [[-1, -1, 1, 1]] }), ceiling: (k) => flat(k, 'a', 5, 6, 3, { up: false }),
};
for (const [name, make] of Object.entries(shapes)) test(`${name} is the right way out`, () => { const k = new Kit(1); make(k); assert.ok(facing(k) > 0.995, `${facing(k)}`); for (const p of k.parts.values()) { assert.equal(p.pos.length, p.n * 3); assert.ok(p.pos.every(Number.isFinite) && p.uv.every(Number.isFinite)); assert.ok(Math.max(...p.idx) < p.n); } });
test('mouldings stick out into the room', () => { for (const gaps of [false, true]) { const k = new Kit(1); round(k, room, 'a', SKIRTING, 0, { gaps }); const { pos } = k.parts.get('a'); for (let i = 0; i < pos.length; i += 3) assert.ok(Math.abs(pos[i]) <= 6 + 1e-6 && Math.abs(pos[i + 2]) <= 4.5 + 1e-6); } });
test('and face it', () => {
  for (const [shape, y, gaps] of [[SKIRTING, 0, true], [SKIRTING, 0, false], [CORNICE, 4, false]]) { const k = new Kit(1); round(k, room, 'a', shape, y, { gaps }); const { pos, nor } = k.parts.get('a'); for (let i = 0; i < pos.length; i += 3) assert.ok(-(nor[i] * Math.sign(pos[i]) * (Math.abs(pos[i]) > 5.5) + nor[i + 2] * Math.sign(pos[i + 2]) * (Math.abs(pos[i + 2]) > 4)) >= -1e-6); }
  const k = new Kit(1); frame(k, 'a', 0, 0, 2, 3, ARCHITRAVE); const { pos, nor } = k.parts.get('a'); let up = 0; for (let i = 0; i < pos.length; i += 3) { assert.ok(nor[i + 2] > -1e-6); assert.ok(Math.abs(pos[i]) > 0.99 || pos[i + 1] > 2.99); up += nor[i + 2]; } assert.ok(up > 0);
});
prop('test-cup', (k) => { k.box('a', 0, 0, 0, 1, 2, 3); k.flame(0, 2, 0, 1); k.shade(0, 0, 1, 1); });
test('things there are few of join the room, right way out and where they stood', () => {
  const k = new Kit(1); k.box('a', 0, 0, 0, 1, 1, 1); k.put('test-cup', 5, 1, 0, { ry: Math.PI / 2, t: [0.5, 1, 1] }); k.settle(); assert.equal(k.props.size, 0); assert.equal(k.flames.length, 1); assert.ok(Math.abs(k.flames[0].y - 3) < 1e-9 && Math.abs(k.flames[0].x - 5) < 1e-9); assert.equal(k.shades.length, 1);
  const p = k.parts.get('a'), xs = p.pos.filter((_, i) => i % 3 === 0).slice(-24 * 1); assert.ok(Math.abs(Math.max(...xs) - 6.5) < 1e-6); assert.equal(p.col.at(-3), 0.5);
  const alone = new Kit(1); alone.put('test-cup', 5, 1, 0); alone.settle(); assert.equal(alone.props.size, 1, 'a new stuff would be a new thing to draw'); k.parts.get('a').pos.forEach((v) => assert.ok(Number.isFinite(v)));
});
