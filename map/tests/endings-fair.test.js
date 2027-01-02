import test from 'node:test';
import assert from 'node:assert/strict';
import { MIDWAY, grounded } from '../src/world/grounds.js';
import { LANES, SHOWS, STANDS, open } from '../src/world/bustle.js';
import { MORE } from '../src/build/celebration.js';
import { CARS, LOOP, RIDES, STATION, car, carAt, rail } from '../src/world/new-fair.js';

const RUIN = grounded, OLD = /^(helter-skelter|marquee|show-wagon|fayre-arch|ticket-booth|contest-table|straw-bale)/;
const items = (kind) => ['stall-onions', 'stall-hoopla', 'stall-teas', 'helter-skelter', 'marquee', 'show-wagon', 'ticket-booth', 'carousel', 'onion-giant', 'contest-table'].flatMap(RUIN).filter((i) => kind === 'old' || !OLD.test(i.name));
/** All that stands at a fair: [name, s, o, r]. */
const things = (kind) => { const S = SHOWS[kind]; return [...items(kind).map((i) => [i.name, ...MIDWAY.take(i.x, i.z), { marquee: 4.3, carousel: 5.1 }[i.name] ?? Math.min(1.7, Math.max(i.hx, i.hz))]), ...(kind === 'old' ? MORE.map(([n, s, o]) => [n, s, o, 4.6]) : []), ...STANDS[kind].map((q) => [q.name ?? 'van', q.s, q.o, q.r - 0.6]), ...['band', 'tug', 'show', 'morris', 'juggler', 'eating', 'balloon'].map((n) => [n, S[n].s, S[n].o, S[n].r]), ...S.tents.map(([s, o]) => ['tent', s, o, 2.4]), ...S.stalls.map(([n, s, o]) => [n, s, o, 1.6])]; };
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('the ghost train runs on a ring: out of the left arch, past the platform, and in again by the right one', () => {
  let was = rail(0); for (let u = 0.1; u <= LOOP.long + 0.05; u += 0.1) { const q = rail(u); assert.ok(Math.abs(apart(q, was) - 0.1) < 0.01, `${u}`); assert.ok(Math.abs(Math.atan2(Math.sin(q.turn - was.turn), Math.cos(q.turn - was.turn))) < 0.03); was = q; }
  const out = rail(LOOP.back), back = rail(LOOP.back + 2 * LOOP.out + LOOP.bend); assert.ok(Math.abs(out.x) < 1e-9 && out.z === -LOOP.z); assert.ok(Math.abs(back.x) < 1e-9 && back.z === LOOP.z);
});

test('the cars keep to one timetable: each stops at the platform for as long, and none ever runs into another', () => {
  const place = (i, t) => rail(carAt(i, t).u), stands = new Set(); for (let t = STATION.still + 0.1; t < 130; t += 0.1) for (let i = 0; i < CARS.n; i++) { const c = carAt(i, t); if (c.since > 0.5) { stands.add(i); assert.ok(Math.abs(place(i, t).x + (STATION.s - STATION.stop)) < 1e-6 && place(i, t).z === -LOOP.z, `${i} ${t}`); } for (let j = 0; j < i; j++) assert.ok(apart(place(i, t), place(j, t)) > 3.1, `${i} ${j} ${t}`); }
  assert.equal(stands.size, CARS.n); for (let t = 0; t < STATION.still; t += 0.2) { assert.ok(Math.abs(place(0, t).x - (car(t) - STATION.s)) < 1e-6); for (let j = 1; j < CARS.n; j++) assert.ok(apart(place(0, t), place(j, t)) > 3.1, `${j} ${t}`); }
});

test('there is no roller coaster, there are three more rides on the ground, and nothing stands in anything else', () => {
  assert.ok(!('coaster' in RIDES)); for (const n of ['dodgems', 'waltzer', 'octopus', 'wheel', 'flyer', 'drop']) assert.ok(RIDES[n], n);
  for (const kind of ['old', 'modern']) {
    const S = SHOWS[kind], all = things(kind); for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { const [a, s, o, r] = all[i], [b, R, O, q] = all[j]; if (a === b && STANDS[kind].some((k) => k.name === a)) continue; assert.ok(Math.hypot(s - R, o - O) > (r + q) * 0.9, `${kind}: ${a} ${s},${o} and ${b} ${R},${O}`); }
    for (const line of LANES[kind]) for (const [s, o] of line) for (const [n, S_, O_, r] of all) assert.ok(Math.hypot(s - S_, o - O_) > r + 0.9, `${kind}: ${n} ${S_},${O_} stands on the way at ${s.toFixed(1)},${o.toFixed(1)}`);
    for (const { way } of S.llamas) for (const [s, o] of way) for (const [n, S_, O_, r] of all) assert.ok(Math.hypot(s - S_, o - O_) > r + 0.4, `${kind}: ${n} ${S_},${O_} and a llama at ${s.toFixed(1)},${o.toFixed(1)}`);
  }
});

test('the fair sprawls: no street of stalls, and everything looks its own way', () => {
  for (const kind of ['old', 'modern']) {
    const all = things(kind), off = all.map(([, , o]) => Math.abs(o)); assert.ok(off.filter((o) => o > 12).length > all.length * 0.45, 'much of it lies well away from the midway');
    for (let o = -40; o < 42; o += 1) assert.ok(all.filter(([, , q]) => Math.abs(q - o) < 0.5).length <= 4, `${kind}: a row at ${o}`);
    const ways = items(kind).filter((i) => /^stall/.test(i.name)).map((i) => Math.round(Math.atan2(i.fx, i.fz) * 4)); assert.ok(new Set(ways).size >= 6);
  }
});

test('nobody stands in the way of the llamas, and there are some at both fairs', () => {
  for (const kind of ['old', 'modern']) { const { llamas, still } = SHOWS[kind]; assert.ok(llamas.reduce((n, l) => n + l.n, still.length) >= 10); for (const { way } of llamas) for (const [s, o] of way) assert.ok(!open(kind, s, o)); assert.ok(open(kind, 20, -5.4)); }
  const [x, z] = MIDWAY.at(33, -7), [s, o] = MIDWAY.take(x, z); assert.ok(Math.abs(s - 33) < 1e-9 && Math.abs(o + 7) < 1e-9);
});
