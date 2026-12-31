import { groundAt } from './grounds.js';
import { onLine } from './line.js';
import { rng } from './rng.js';
import { LAKE } from './arrange.js';
import { noise } from './lake.js';

/**
 * What stands and grows round Newent Lake. The timber landing, fountain, stage and
 * balustrade, picnic tables, notice boards and leaning alders are in the council's
 * records and in photographs; where exactly each one stands is a guess, and the
 * rest is what other town lakes have. No rendering code in here.
 */

/** The hidden things to look for, all round the town: each is an object of its own, so a puzzle can use it by its id. `r` is the size of its clearing; `about` is what the collection says of it, beside `public/finds/<id>.webp`; `tall` is given where the solid part is only its plinth. */
export const FINDS = [
  { id: 'david', name: 'David', proper: true, tall: 6.3, about: 'Full height, on his plinth, a very long way from Florence.', r: 4, model: 'david', solid: { box: [1.98, 1.15, 1.8] }, light: [1.3, 0.6, 1.5] }, { id: 'venus', name: 'Venus de Milo', proper: true, tall: 2.95, about: 'She lost her arms long before she came here.', r: 3.2, model: 'venus', solid: { box: [0.86, 0.95, 0.84] }, light: [0.75, 0.5, 0.95] },
  { id: 'pergola-1', name: 'Timber pergola', about: 'Half fallen, and still holding up its ivy.', r: 4.4, model: 'pergola-timber', solid: { posts: [-1.15, 1.15].flatMap((x) => [-2.25, -0.75, 0.75, 2.25].map((z) => [x, z])), radius: 0.18, height: 2.6 } }, { id: 'pergola-2', name: 'Stone temple', about: 'A ring of columns under an iron dome. One has come down.', r: 5, level: 0.5, model: 'pergola-temple', light: [-1.5, 0.6, 2.6],
    solid: { posts: [[1.8, -0.75], [0.75, -1.8], [-0.75, -1.8], [-1.8, -0.75], [-1.8, 0.75], [-0.75, 1.8], [0.75, 1.8], [1.8, 0.75]], radius: 0.21, height: 2.9, fallen: [[0.8, 3.07], [0.82, 3.52], [0.84, 4.02], [2.73, 2.12], [2.79, 1.32]], steps: [[2.45, 0.15], [2.27, 0.3]] } },
  { id: 'statue-1', name: 'Veiled figure', about: 'A crown, a book and a chain. No face to be seen.', r: 4, model: 'statue-veiled', solid: { box: [2.1, 2.29, 2.1] }, light: [0.8, 0.62, 1.35] }, { id: 'statue-2', name: 'Nymph', about: 'She heard something, and has been listening ever since.', r: 2.8, model: 'statue-nymph', solid: { box: [0.92, 1.92, 0.92] }, light: [-0.7, 0.5, 0.9] }, { id: 'statue-3', name: 'Stone cat', about: 'It was facing the other way a moment ago.', r: 2.8, model: 'statue-cat', solid: { box: [0.44, 0.82, 0.44] } }, { id: 'statue-4', name: 'Gnome with a lantern', about: 'Somebody still lights his lantern.', r: 2.8, model: 'statue-gnome', solid: { box: [0.24, 0.6, 0.24] }, light: [-0.1, 0.25, 0.05], glow: 0.3 },
  { id: 'bird-bath-1', name: 'Bird bath', about: 'The birds stopped coming.', r: 2.2, model: 'bath-classic', solid: { box: [0.6, 0.94, 0.6] } }, { id: 'bird-bath-2', name: 'Shell bird bath', about: 'A stone shell, with the sea nowhere near.', r: 2.2, model: 'bath-shell', solid: { box: [0.64, 0.86, 0.6] } }, { id: 'bird-bath-3', name: 'Staddle stone bird bath', about: 'It once kept rats out of a grain store.', r: 2.2, model: 'bath-staddle', solid: { box: [0.64, 0.73, 0.64] } },
];
/**
 * Where each is hidden, and where on a road or a path the way to it begins: one to each part of the town, so that nobody finds
 * many without walking all of it, and none of them close to a road. Take one out and the game finds it a new place, but only by the lake.
 */
const HIDDEN = {
  david: [171, 41, 151.4, 22.4], // on the hill, below the Crofts
  venus: [235, -295, 237.3, -262.1], // deep in the trees at the far north-east, beyond the lake
  'pergola-1': [-134.5, -61.5, -114.7, -36.5], 'pergola-2': [-37.5, 34.5, -10.8, 42.8], // the western fields; behind Broad Street
  'statue-1': [92.8, -165.9, 114.3, -163], 'statue-2': [-76.1, -314.9, -66.9, -299.9], // the edge of the forest; the woods over the lake
  'statue-3': [5, -180, 0, -169.1], 'statue-4': [175, -60, 177.1, -30.1], // the rough ground between Culver Street and the lake; the wild ground behind Church Street
  'bird-bath-1': [20.5, 84.5, -12, 84], 'bird-bath-2': [288.5, -107.5, 302.5, -83], 'bird-bath-3': [-169.5, -191.5, -157.7, -161], // beyond the railway; past the scarecrow field; the north-west corner
};
export const PATCH = 32;

/** Decide where everything built goes, before anything is planted. `clear(x, z, pad)` then says where to leave room. */
export function planLake({ out, chunk, terrain, physics, shore, byLake, spacious }) {
  const { lake, trailLines } = terrain, r = rng(2027), keep = [], y = lake.y;
  const clear = (x, z, pad = 0) => { for (const k of keep) if (Math.abs(k.x - x) < k.r + pad && Math.abs(k.z - z) < k.r + pad && Math.hypot(k.x - x, k.z - z) < k.r + pad) return true; return false; };
  const prop = (kind, x, z, o = {}) => { const q = { kind, x, z, dx: 1, dz: 0, seed: Math.floor(r() * 1e6), ...o }; chunk(x, z).props.push(q); return q; };
  const solid = (q, u, v, hx, hz, h, more) => physics.addBox({ x: q.x + q.dx * u - q.dz * v, z: q.z + q.dz * u + q.dx * v, dx: q.dx, dz: q.dz, hx, hz, y0: (q.y ?? terrain.height(q.x, q.z)) - 1, y1: (q.y ?? terrain.height(q.x, q.z)) + h, seeThrough: true, ...more });

  // the shore a metre at a time, with the way to the water at each place
  const rim = [], turn = Math.sign(lake.pts.reduce((s, p, i) => { const q = lake.pts[(i + 1) % lake.pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0));
  lake.pts.forEach(([ax, az], i) => { const [bx, bz] = lake.pts[(i + 1) % lake.pts.length], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len; if (len > 0.05) for (let t = 0; t < len; t++) rim.push({ x: ax + dx * t, z: az + dz * t, nx: -dz * turn, nz: dx * turn }); });

  // --- the landing and the fishing places: short decks of planks out over the shallows
  const decks = []; out.decks = decks;
  const deck = (p, w, out_) => {
    const back = 1.3, L = back + out_, q = { x: p.x + p.nx * (L / 2 - back), z: p.z + p.nz * (L / 2 - back), dx: p.nx, dz: p.nz }, h = Math.max(y + 0.34, Math.min(y + 1, terrain.height(p.x - p.nx * back, p.z - p.nz * back) + 0.05));
    Object.assign(q, { w, L, y: h, shore: p }); decks.push(q); prop('deck', q.x, q.z, q); physics.addFloor({ ...q, hx: L / 2, hz: w / 2, y0: h });
    const rail = { y0: y - 3, y1: h + 1.1, seeThrough: true }, side = (u, v, hx, hz) => physics.addBox({ x: q.x + q.dx * u - q.dz * v, z: q.z + q.dz * u + q.dx * v, dx: q.dx, dz: q.dz, hx, hz, ...rail });
    side(L / 2 - 0.05, 0, 0.12, w / 2); for (const s of [-1, 1]) side(back / 2, (s * w) / 2, L / 2 - back / 2, 0.12);
    keep.push({ x: p.x, z: p.z, r: w / 2 + 1 }, { x: q.x + p.nx * L * 0.5, z: q.z + p.nz * L * 0.5, r: w / 2 + 0.8 });
    for (let d = 1.5; d < 10 && trailLines.distance(p.x - p.nx * d, p.z - p.nz * d) > 0; d += 1) keep.push({ x: p.x - p.nx * d, z: p.z - p.nz * d, r: 1.1 });
    return q;
  };
  const good = (p) => { const t = trailLines.distance(p.x, p.z); if (t >= 3 && !(t < 3.01)) return false; return t > 0.9 && lake.ways(p.x, p.z) > 0.9 && !physics.blocked(p.x - p.nx, p.z - p.nz, 0.8); };
  const reach = (p) => { for (let d = 0.5; d < 9; d += 0.5) { const x = p.x - p.nx * d, z = p.z - p.nz * d; if (physics.blocked(x, z, 0.5)) return false; if (trailLines.distance(x, z) < 0) return d > 1.6; } return false; };
  void good; const usable = rim.filter(reach), by = (x, z) => usable.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a), usable[0]);
  const landing = usable.length && deck(by(...LAKE.put(72, -227)), 5, 3.2);
  for (const p of usable) if (decks.length < 9 && decks.every((d) => Math.hypot(d.x - p.x, d.z - p.z) > 36)) deck(p, 1.9, 2.3);

  // --- the water's edge itself: solid, but for the decks
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length], w = Math.hypot(b.x - a.x, b.z - a.z), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; if (w < 0.02) continue;
    if (decks.some((d) => Math.abs((x - d.x) * -d.dz + (z - d.z) * d.dx) < d.w / 2 - 0.1 && Math.hypot(x - d.x, z - d.z) < 4)) continue;
    physics.addBox({ x, z, dx: (b.x - a.x) / w, dz: (b.z - a.z) / w, hx: w / 2 + 0.12, hz: 0.25, y0: y - 3, y1: y + 2.2, seeThrough: true });
  }

  // --- out on the water
  const at = (u, v) => ({ x: landing.x + landing.dx * u - landing.dz * v, z: landing.z + landing.dz * u + landing.dx * v });
  if (landing) {
    const f = at(13, 3); out.fountain = { ...f, y }; prop('fountain', f.x, f.z, { y }); keep.push({ ...f, r: 3 });
    const boat = at(2.4, 4.4); prop('boat', boat.x, boat.z, { y: y - 0.16, dx: landing.dz * 0.8 + landing.dx * 0.6, dz: -landing.dx * 0.8 + landing.dz * 0.6, sunk: true }); keep.push({ ...boat, r: 2.2 });
  }
  { const [x, z] = LAKE.put(214, -296); prop('duck-house', x, z, { y, dx: 0.8, dz: 0.6 }); keep.push({ x, z, r: 3 }); }

  // --- the hidden clearings: well apart, off the paths, each with one winding way in
  const lanes = out.trails.flatMap((pts) => pts.slice(1).flatMap((b, i) => { const a = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }));
  const nearestLane = (x, z) => lanes.reduce((a, p) => { const d = Math.hypot(p[0] - x, p[1] - z); return d < a[0] ? [d, p] : a; }, [Infinity, null]);
  const wayIn = (f, [tx, tz]) => {
    const dx = f.x - tx, dz = f.z - tz, len = Math.hypot(dx, dz), n = Math.ceil(len / 0.7);
    for (const bend of r.chance(0.5) ? [0.3, -0.3, 0.12, -0.12, 0] : [-0.3, 0.3, -0.12, 0.12, 0]) {
      const pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = Math.sin(t * Math.PI) * bend; return [tx + dx * t - dz * s, tz + dz * t + dx * s]; });
      if (pts.every(([x, z], i) => (trailLines.distance(x, z) < 1.5 && i < 4) || (spacious(x, z, 0.6) && lake.signed(x, z) > 1.5)) && pts.every(([x, z], i) => !i || Math.abs(terrain.height(x, z) - terrain.height(...pts[i - 1])) < 0.35)) return pts;
    }
    return null;
  };
  out.finds = [];
  for (const kind of FINDS) {
    let best = null; const known = HIDDEN[kind.id]; if (known) { const f = { x: known[0], z: known[1] }, way = spacious(f.x, f.z, kind.r * 0.7) && wayIn(f, [known[2], known[3]]); if (way) best = { ...kind, ...f, way, score: 0 }; }
    for (let tries = 0, ok = best ? 26 : 0; tries < 900 && ok < 26; tries++) {
      const f = { x: r.range(lake.x0 - 90, lake.x1 + 20), z: r.range(lake.z0 - 40, lake.z1 + 75) };
      if (!byLake(f.x, f.z) || lake.signed(f.x, f.z) < kind.r + 3 || clear(f.x, f.z, kind.r + 3) || !spacious(f.x, f.z, kind.r)) continue;
      let lo = Infinity, hi = -Infinity; for (let a = 0; a < 6.28; a += 0.8) { const h = terrain.height(f.x + Math.cos(a) * kind.r * 0.7, f.z + Math.sin(a) * kind.r * 0.7); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (hi - lo > (kind.level ?? 0.75)) continue;
      const [far, lane] = nearestLane(f.x, f.z); if (far < kind.r + 5 || far > 30) continue;
      const way = wayIn(f, lane); if (!way) continue; ok++;
      const score = Math.min(90, ...out.finds.map((o) => Math.hypot(o.x - f.x, o.z - f.z))) + Math.min(far, 18); if (!best || score > best.score) best = { ...kind, ...f, way, score };
    }
    if (!best) continue; const door = best.way[Math.max(0, best.way.length - 1 - Math.ceil(best.r / 0.7))], d = Math.hypot(door[0] - best.x, door[1] - best.z) || 1;
    out.finds.push({ ...best, y: terrain.height(best.x, best.z), dx: (door[0] - best.x) / d, dz: (door[1] - best.z) / d }); // (dx, dz): the way it faces, towards whoever walks in
    const f = out.finds[out.finds.length - 1], q = f.solid, put = (u, v, hx, hz, h) => physics.addBox({ x: f.x + f.dz * u + f.dx * v, z: f.z - f.dx * u + f.dz * v, dx: f.dz, dz: -f.dx, hx, hz, y0: f.y - 1, y1: f.y + h, seeThrough: h < 2.6 || !!q.posts }); // its own z axis is the way it faces
    if (f.model && f.light && !f.glow) prop('candles', f.x + f.dz * f.light[0] + f.dx * f.light[2], f.z - f.dx * f.light[0] + f.dz * f.light[2]); // somebody still comes
    if (q?.box) put(0, 0, q.box[0] / 2, q.box[2] / 2, q.box[1]); for (const [u, v] of q?.posts || []) put(u, v, q.radius, q.radius, q.height); for (const [u, v] of q?.fallen || []) put(u, v, 0.28, 0.28, 0.35);
    for (const [R, h] of q?.steps || []) for (const [a, b] of [[0.92, 0.38], [0.71, 0.71], [0.38, 0.92]]) physics.addFloor({ x: f.x, z: f.z, dx: f.dz, dz: -f.dx, hx: R * a, hz: R * b, y0: f.y - 0.04 + h }); // a round step, near enough
    keep.push({ x: best.x, z: best.z, r: best.r }); for (const [x, z] of best.way.slice(2)) keep.push({ x, z, r: 0.95 });
  }

  // --- the park: stage and balustrade, tables, boards, lifebelts, flower beds
  const spot = (x0, z0, pad, far = 60, ok = () => true) => { for (let d = 0; d < far; d += 1.5) for (let a = 0; a < 6.28; a += 1.5 / Math.max(d, 1.5)) { const x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d; if (byLake(x, z) && spacious(x, z, pad) && trailLines.distance(x, z) > pad + 0.4 && !clear(x, z, pad + 0.5) && lake.signed(x, z) > pad + 1 && ok(x, z)) return { x, z }; } return null; };
  const toLake = (p) => { const c = rim.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a)), l = Math.hypot(c.x - p.x, c.z - p.z) || 1; return [(c.x - p.x) / l, (c.z - p.z) / l]; };
  const flat = (R) => (x, z) => { const h = [0, 1.57, 3.14, 4.71].map((a) => terrain.height(x + Math.cos(a) * R, z + Math.sin(a) * R)); return Math.max(...h) - Math.min(...h) < 0.7; };
  const st = spot(...LAKE.put(-8, -205), 4.1, 170, (x, z) => { const h = [0, 0.8, 1.57, 2.36, 3.14, 3.9, 4.71, 5.5].map((a) => terrain.height(x + Math.cos(a) * 4, z + Math.sin(a) * 4)); return Math.max(...h) - Math.min(...h) < 1.5 && [2.5, 4.4, 6].every((R) => [0, 0.52, 1.05, 1.57, 2.09, 2.62, 3.14, 3.67, 4.19, 4.71, 5.24, 5.76].every((a) => terrain.offWays(x + Math.cos(a) * R, z + Math.sin(a) * R, 1, 0.7))); });
  if (st) { const [nx, nz] = toLake(st), q = { ...st, dx: -nz, dz: nx, y: Math.max(...[-3.6, 0, 3.6].flatMap((u) => [-2.4, 2.4].map((v) => terrain.height(st.x - nz * u - nx * v, st.z + nx * u - nz * v)))) + 0.22 }; out.stage = prop('stage', q.x, q.z, q); physics.addFloor({ ...q, hx: 3.9, hz: 2.6, y0: q.y }); solid(q, 0, -3.1, 5.4, 0.18, 1.05); for (const s of [-1, 1]) solid(q, s * 5.3, -1.7, 0.18, 1.5, 1.05); keep.push({ x: q.x, z: q.z, r: 6.4 }); }
  for (const [x, z] of [[20, -190], [48, -196], [-30, -200], [86, -222], [-45, -240], [120, -258], [40, -262], [-20, -280], [150, -245], [230, -245]].map((p) => LAKE.put(...p))) { const p = spot(x, z, 1.7, 26, flat(1.4)); if (!p) continue; const a = r() * 6.28, q = prop('picnic', p.x, p.z, { dx: Math.cos(a), dz: Math.sin(a) }); solid(q, 0, 0, 0.95, 0.8, 0.8); keep.push({ ...p, r: 1.9 }); }
  const beside = (x, z, off) => { const [, p] = nearestLane(x, z); for (const [q0, q1] of [[p[0], p[1]]]) for (let a = 0; a < 6.28; a += 0.4) { const u = q0 + Math.cos(a) * off, v = q1 + Math.sin(a) * off; if (spacious(u, v, 0.4) && trailLines.distance(u, v) > 0.45 && !clear(u, v, 0.4) && lake.signed(u, v) > 0.9) return { x: u, z: v, dx: Math.sin(a), dz: -Math.cos(a) }; } return null; };
  for (const [x, z, text] of [[24, -196, 'NEWENT LAKE'], [-28, -172, 'NEWENT LAKE'], [190, -262, 'DEEP WATER'], [130, -292, 'DEEP WATER'], [340, -268, 'NEWENT LAKE'], [60, -258, 'NO SWIMMING']].map(([x, z, t]) => [...LAKE.put(x, z), t])) { const p = beside(x, z, 2.7); if (!p) continue; const q = prop('lake-board', p.x, p.z, { ...p, text }); solid(q, 0, 0, 0.6, 0.08, 1.9); keep.push({ x: p.x, z: p.z, r: 0.9 }); }
  for (const d of decks.slice(1)) { const p = d.shore, q = prop('lifebelt', p.x - p.nx * 0.9 + p.nz * (d.w / 2 + 0.5), p.z - p.nz * 0.9 - p.nx * (d.w / 2 + 0.5), { dx: p.nz, dz: -p.nx }); solid(q, 0, 0, 0.1, 0.1, 1.5); keep.push({ x: q.x, z: q.z, r: 0.7 }); }
  if (landing) for (const v of [-4.6, 5.2, 8.4]) { const p = at(-3.2, v), q = { ...p, dx: landing.dz, dz: -landing.dx }; if (!terrain.offWays(p.x, p.z, 2, 0.9) || physics.blocked(p.x, p.z, 0.7) || trailLines.distance(p.x, p.z) < 0.7) continue; prop('boat', p.x, p.z, { ...q, over: true }); solid(q, 0, 0, 1.5, 0.6, 0.7); keep.push({ ...p, r: 2 }); }
  for (const [x, z] of [[30, -186], [38, -190], [-20, -165]].map((p) => LAKE.put(...p))) { const p = spot(x, z, 1.5, 22, flat(1.4)); if (!p) continue; const q = prop('bed', p.x, p.z, { dx: 0.9, dz: 0.436 }); solid(q, 0, 0, 1.3, 0.75, 0.5); keep.push({ ...p, r: 1.3 }); }
  return { clear, rim, landing };
}

/** Trees along the bank itself: many-stemmed alders leaning out over the water, willows, and a few that have gone in. */
export function bankTrees({ out, chunk, terrain, rim, clear, spacious }) {
  const { lake, trailLines } = terrain, r = rng(3301), stood = [], room = (x, z, d) => stood.every(([u, v]) => Math.hypot(u - x, v - z) > d);
  const special = (kind, x, z, s, o = {}) => { const c = chunk(x, z); (c.special ??= []).push({ kind, x, z, s, ...o }); };
  let fallen = 0;
  for (let i = 0; i < rim.length; i += 3) {
    const p = rim[i], back = r.range(0.3, 1.6), x = p.x - p.nx * back, z = p.z - p.nz * back; if (lake.edge(x, z) < 0.25 || clear(x, z, 0.8) || trailLines.distance(x, z) < 0.8 || !terrain.offWays(x, z, 2, 1) || !gap(x, z)) continue;
    const roll = r();
    if (roll < 0.075 && room(x, z, 8) && trailLines.distance(x, z) > 2.4) { special('willow', x, z, r.range(0.85, 1.25), { lx: p.nx * 0.12, lz: p.nz * 0.12 }); stood.push([x, z]); }
    else if (roll < 0.12 && fallen < 5 && room(x, z, 14) && !clear(p.x + p.nx * 5, p.z + p.nz * 5, 5)) { fallen++; const t = r.range(-0.5, 0.5); chunk(x, z).trees.push([x, z, r.range(0.8, 1.05), { lx: (p.nx + p.nz * t) * 1.44, lz: (p.nz - p.nx * t) * 1.44, kind: 'alder', down: true }]); stood.push([x, z]); }
    else if (roll < 0.6 && room(x, z, 3)) { const k = r.range(0.14, 0.42); chunk(x, z).trees.push([x, z, r.range(0.8, 1.3), { lx: p.nx * k, lz: p.nz * k, kind: 'alder' }]); stood.push([x, z]); }
  }
  // tall old conifers standing back from the water, as at the Court end
  for (let tries = 0, n = 0; tries < 700 && n < 20; tries++) { const p = rim[Math.floor(r() * rim.length)], b = r.range(9, 34), x = p.x - p.nx * b, z = p.z - p.nz * b; if (!spacious(x, z, 1.4) || clear(x, z, 2.6) || trailLines.distance(x, z) < 2.6 || !room(x, z, 15)) continue; special('fir', x, z, r.range(0.75, 1.2)); stood.push([x, z]); n++; }
  void out;
}

/** Places along the bank kept low, so the water can be seen. */
export const gap = (x, z) => Math.sin(x * 0.11 + z * 0.05) < 0.72;

/** Everything knee to head high: reeds, lilies, ferns, brambles, holly and thickets, filed by 32 m squares in `out.flora`. */
export function underwood({ out, chunk, terrain, physics, clear, spacious, byLake, allowed }) {
  const { lake, trailLines } = terrain, r = rng(4177), flora = (out.flora = new Map());
  const put = (kind, x, z, s, o) => { if (onLine(x, z, -1.6)) return; /* nor anything between the rails */ const i = Math.floor(x / PATCH), j = Math.floor(z / PATCH), k = `${i},${j}`; let f = flora.get(k); if (!f) flora.set(k, (f = { i, j, plants: {} })); (f.plants[kind] ??= []).push([x, z, s, r() * 6.283, o]); };
  const bush = (x, z, s) => { if (groundAt(x, z)) return; put('bush', x, z, s, r()); const y = terrain.height(x, z); physics.addBox({ x, z, hx: 0.36 * s, hz: 0.36 * s, y0: y - 1, y1: y + 1.7 * s, seeThrough: s < 1 }); (out.bushes ??= []).push({ x, z, trunk: 0.8 * s, r: 0.95 * s, y0: 0, y1: 2 * s }); };

  // --- a dark ring of evergreens round each hidden clearing, open only where the way comes in
  for (const f of out.finds) for (let a = 0, n = Math.round((f.r + 1.7) * 6.283 / 1.7); a < n; a++) {
    const t = (a / n) * 6.283 + r.range(-0.1, 0.1), d = f.r + r.range(1.3, 2.2), x = f.x + Math.cos(t) * d, z = f.z + Math.sin(t) * d;
    if (clear(x, z, 0.7) || trailLines.distance(x, z) < 1.3 || !spacious(x, z, 0.5) || lake.signed(x, z) < 1) continue; bush(x, z, r.range(1.05, 1.5));
  }

  // --- the margins, from the shallows up on to the bank
  for (let x = lake.x0 - 4; x < lake.x1 + 4; x += 0.72) for (let z = lake.z0 - 4; z < lake.z1 + 4; z += 0.72) {
    const d = lake.signed(x, z); if (d > 3 || d < -12) continue; const a = r(), b = r(), c = r(), px = x + (a - 0.5) * 0.7, pz = z + (b - 0.5) * 0.7; if (clear(px, pz, 0.1) || lake.ways(px, pz) < 0.7 || trailLines.distance(px, pz) < 0.35) continue;
    const e = lake.edge(px, pz), low = !gap(px, pz), bed = noise(px / 15 + 3, pz / 15), clump = noise(px / 4 + 70, pz / 4);
    if (e < -1.8 && e > -11 && noise(px / 9 + 20, pz / 9) > 0.6 && c < 0.2) put('lily', px, pz, r.range(0.7, 1.25));
    else if (!low && bed > 0.54 && e < 0.7 && e > -1.3 - (bed - 0.54) * 9) { if (c < 0.55) put('reed', px, pz, r.range(0.75, 1.15) * (e < 0 ? 1 : 0.8)); }
    else if (!low && clump > 0.66 && e < 0.4 && e > -1.5) { if (c < 0.42) put('mace', px, pz, r.range(0.8, 1.15)); }
    else if (e < 0.9 && e > -0.55) { if (c < 0.26) put('iris', px, pz, r.range(0.7, 1.2)); else if (c < 0.42) put('sedge', px, pz, r.range(0.6, 1.1)); }
    else if (e >= 0.9 && c < 0.2) put('sedge', px, pz, r.range(0.6, 1.25));
  }

  // --- the woods behind
  for (let gx = lake.x0 - 110; gx < lake.x1 + 48; gx += 1.75) for (let gz = lake.z0 - 48; gz < lake.z1 + 80; gz += 1.75) {
    const x = gx + r.range(-0.8, 0.8), z = gz + r.range(-0.8, 0.8), a = r(), b = r(); if (!byLake(x, z)) continue;
    const d = lake.signed(x, z), t = trailLines.distance(x, z); if (d < 1.8 || t < 0.35 || clear(x, z, 0.35) || !allowed(x, z) || !terrain.offWays(x, z, 1.2, 0.5) || physics.blocked(x, z, 0.3)) continue;
    if (groundAt(x, z)) { if (a < 0.2) put(b < 0.82 ? 'sedge' : b < 0.93 ? 'stalks' : 'fern', x, z, r.range(0.5, 0.95)); continue; } // trodden flat once: nothing here is tall enough to hide the stalls
    const low = !gap(x, z) && d < 11, n = noise(x / 13, z / 13), m = noise(x / 7 + 31, z / 7); if (a > (low ? 0.4 : 0.52 + 0.4 * n)) continue;
    if (low || t < 1.1) { b < 0.45 ? put('fern', x, z, r.range(0.6, 1)) : put('sedge', x, z, r.range(0.6, 1.2)); continue; }
    if (n > 0.6 && b < 0.55) put('bramble', x, z, r.range(0.8, 1.4)); else if (m > 0.62 && b < 0.6) { if (t > 1.7 && spacious(x, z, 0.6)) bush(x, z, r.range(0.7, 1.35)); }
    else if (b < 0.4) put('thicket', x, z, r.range(0.75, 1.35)); else if (b < 0.72) put('fern', x, z, r.range(0.7, 1.25)); else if (b < 0.84) put('stalks', x, z, r.range(0.8, 1.2)); else put('sedge', x, z, r.range(0.7, 1.4));
  }

  // --- ivy up the trunks
  for (const c of out.chunks.values()) for (const [x, z, s, o] of c.trees) if (!o?.down && s > 0.72 && byLake(x, z) && r.chance(0.42)) put('ivy', x, z, s, o);
  void chunk;
}
