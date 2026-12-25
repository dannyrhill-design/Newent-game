import test from 'node:test';
import assert from 'node:assert/strict';
import { CLUB } from '../src/build/club.js';
import { lands } from '../src/fx/club.js';

const room = { w: 15, d: 30, h: 8.4 };
test('the spots thrown by the ball land on whatever is in their way: floor, balcony or wall', () => {
  const o = CLUB.ball; assert.deepEqual(lands(o, [0, -1, 0], room, CLUB), { t: o[1], n: [0, 1, 0] });
  for (let i = 0; i < 400; i++) { const y = -0.95 + (i / 400) * 1.3, a = i * 2.4, k = Math.sqrt(1 - y * y), d = [Math.cos(a) * k, y, Math.sin(a) * k], h = lands(o, d, room, CLUB), p = o.map((v, n) => v + d[n] * h.t); assert.ok(Math.abs(p[0]) < 15.01 && p[2] < 0.01 && p[2] > -30.01 && p[1] > -0.01, p.join()); assert.ok(d[0] * h.n[0] + d[1] * h.n[1] + d[2] * h.n[2] < 0, 'on the side you see'); if ((Math.abs(p[0]) > 10.9 || p[2] > -8.9) && p[1] < 3.5) assert.ok(p[1] < 3.1, 'nothing shines through the balcony'); }
});
