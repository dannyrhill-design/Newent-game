import { rng } from './rng.js';
import { noise } from './lake.js';
import { AREA, past } from './area.js';
import { onLine } from './line.js';
import { SAVED, either } from './saved.js';

/**
 * What fills the streets and gardens once nobody looks after them: overgrown beds,
 * telegraph poles and their wires, and things left against walls. Everything keeps
 * off the roads, paths, drives and doorways. No rendering code in here.
 */
const PATCH = 32;
/** What stands in a tended garden where each wild thing stood. */
const MOWN = { bramble: 'flowers', thicket: 'flowers', stalks: 'flowers', bush: 'bush', fern: '', sedge: '' };

/** Rubbish and belongings: name, how often, half its length, half its depth, height you bump into (0: walk through). */
const LEFT = [
  ['bags', 9, 0.6, 0.4, 0.6], ['crates', 5, 0.55, 0.35, 0.8], ['pallets', 4, 0.6, 0.5, 0.5], ['trolley', 3, 0.5, 0.32, 0.9], ['bicycle', 3, 0.85, 0.22, 0.9],
  ['sofa', 2, 0.95, 0.45, 0.8], ['pram', 1.4, 0.45, 0.3, 0.9], ['planter', 6, 0.5, 0.25, 0.5], ['litter-bin', 4, 0.26, 0.26, 1], ['boxes', 5, 0.55, 0.4, 0.4], ['cones', 3, 0.5, 0.25, 0.6], ['ladder', 2, 0.25, 0.4, 2.2], ['barrel', 2.5, 0.35, 0.35, 0.8], ['mattress', 2, 0.75, 0.25, 1.1], ['drums', 1.6, 0.5, 0.35, 0.9],
];
/** Once Newent is saved the rubbish has gone, and there are flowers and bicycles in its place. */
const TIDY = [['planter', 12, 0.5, 0.25, 0.5], ['barrel', 5, 0.35, 0.35, 0.8], ['bicycle', 4, 0.85, 0.22, 0.9], ['litter-bin', 2, 0.26, 0.26, 1], ['bench', 4, 0.9, 0.3, 0.8]];
const YARD = [['dryer', 1.2], ['wheelbarrow', 1], ['pots', 2.4], ['garden-seat', 1.2], ['water-butt', 1.2], ['gnome', 0.8], ['trampoline', 0.5]];

export function dressStreets({ out, chunk, terrain, physics, free, open, byHand, drives, byLake, clear }) {
  const r = rng(9091), put = (kind, x, z, s) => { if (SAVED && (!(kind = MOWN[kind]) || (kind === 'flowers' && terrain.roadEdge(x, z) < 3.5))) return; const i = Math.floor(x / PATCH), j = Math.floor(z / PATCH), k = `${i},${j}`; let f = out.flora.get(k); if (!f) out.flora.set(k, (f = { i, j, plants: {} })); (f.plants[kind] ??= []).push([x, z, s, r() * 6.283, kind === 'bush' ? r() : undefined]); };
  const offDrive = (x, z, pad) => drives.every((l) => l.distance(x, z) > pad), choose = (list) => { let t = r() * list.reduce((a, q) => a + q[1], 0); return list.find((q) => (t -= q[1]) < 0) || list[0]; };
  const byDoor = (x, z, pad) => physics.rooms.some((b) => { const u = x - b.x, v = z - b.z; return Math.abs(u * b.dx + v * b.dz) < b.hx + pad && Math.abs(-u * b.dz + v * b.dx) < b.hz + pad; });
  const drop = (kind, x, z, dx, dz, hx, hz, h) => { const y = terrain.height(x, z); chunk(x, z).props.push({ kind, x, z, y, dx, dz, seed: Math.floor(r() * 1e6) }); if (h) physics.addBox({ x, z, dx, dz, hx, hz, y0: y - 1, y1: y + h, seeThrough: true }); };

  // --- gardens gone wild, front and back
  for (const p of free) {
    if (terrain.beyond(p.cx, p.cz) > 0) continue; const at = (u, v) => [p.x + p.dx * u + p.nx * v, p.z + p.dz * u + p.nz * v], wild = r.range(0.35, 0.85);
    const bed = (v0, v1) => { for (let u = -0.6; u < p.w + 0.6; u += 1.25) for (let v = v0; v < v1; v += 1.25) {
      const [x, z] = at(u + r.range(-0.5, 0.5), v + r.range(-0.5, 0.5)), a = r(), b = r(); if (a > wild || !open(x, z, 0.22) || !terrain.offWays(x, z, 1.9, 0.6) || !offDrive(x, z, 0.35) || byHand(x, z)) continue;
      const n = noise(x / 5 + 9, z / 5), k = r.range(0.55, 1.05);
      if (n > 0.62 && b < 0.5) put('bramble', x, z, k); else if (b < 0.1 && open(x, z, 0.9) && offDrive(x, z, 1)) { const s = r.range(0.5, 0.95), y = terrain.height(x, z); put('bush', x, z, s); physics.addBox({ x, z, hx: 0.34 * s, hz: 0.34 * s, y0: y - 1, y1: y + 1.6 * s, seeThrough: true }); }
      else if (b < 0.2 && offDrive(x, z, 0.9)) put('thicket', x, z, r.range(0.45, 0.85)); else if (b < 0.42) put('stalks', x, z, r.range(0.55, 1)); else if (b < 0.52) put('fern', x, z, k * 0.8); else put('sedge', x, z, r.range(0.4, 1));
    } };
    if (p.garden > 1.6) bed(0.6, p.garden - 0.3); bed(-p.depth - 8, -p.depth - 0.5);
    for (let n = r.int(0, 2); n > 0; n--) { const [x, z] = at(r.range(0.6, p.w - 0.6), -p.depth - r.range(1.2, 6)); if (open(x, z, 1.1) && terrain.offWays(x, z, 2.2, 1) && offDrive(x, z, 0.8)) { const [kind] = choose(YARD), big = kind === 'trampoline'; if (!big || open(x, z, 1.9)) drop(kind, x, z, p.dx, p.dz, big ? 1.4 : 0.35, big ? 1.4 : 0.35, 0.7); } }
  }

  // --- open ground nobody mows any more: rough grass, dead stalks, bramble, scrub in patches
  const { x0, x1, z0, z1 } = AREA;
  for (let gx = x0 - 14; gx < x1 + 14; gx += 2.1) for (let gz = z0 - 14; gz < z1 + 14; gz += 2.1) {
    const x = gx + r.range(-1, 1), z = gz + r.range(-1, 1), a = r(), b = r(); if (past(x, z) > 14 || (SAVED && r.chance(0.6))) continue; const n = noise(x / 12 + 40, z / 12), m = noise(x / 27, z / 27 + 60); if (a > 0.1 + 0.62 * Math.max(0, n - 0.3) + 0.35 * Math.max(0, m - 0.45)) continue;
    if (byLake(x, z) || byHand(x, z) || !terrain.offWays(x, z, 2.1, 0.6) || !open(x, z, 0.25) || !offDrive(x, z, 0.4) || clear(x, z, 0.4)) continue;
    const thick = m > 0.58 && terrain.offWays(x, z, 3.2, 1.6) && offDrive(x, z, 1.6);
    if (thick && b < 0.2) put('thicket', x, z, r.range(0.6, 1.15)); else if (thick && b < 0.38) put('bramble', x, z, r.range(0.7, 1.3)); else if (thick && b < 0.43 && open(x, z, 1)) { const s = r.range(0.7, 1.2), y = terrain.height(x, z); put('bush', x, z, s); physics.addBox({ x, z, hx: 0.36 * s, hz: 0.36 * s, y0: y - 1, y1: y + 1.7 * s, seeThrough: true }); }
    else if (b < 0.62) put('sedge', x, z, r.range(0.5, 1.15)); else if (b < 0.88) put('stalks', x, z, r.range(0.6, 1.1)); else put('fern', x, z, r.range(0.6, 0.95));
  }

  // --- things left against the walls
  const wall = (x, z) => physics.near(x, z).boxes.some((q) => { const u = x - q.x, v = z - q.z; return !q.seeThrough && q.hx > 0.7 && q.hx !== q.hz && Math.abs(u * q.dx + v * q.dz) < q.hx && Math.abs(-u * q.dz + v * q.dx) < q.hz + 0.02; });
  const spots = [];
  for (const road of terrain.roads) { let run = r.range(0, 6); for (let i = 1; i < road.pts.length; i++) {
    const [ax, az] = road.pts[i - 1], [bx, bz] = road.pts[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let t = 0; t < len; t += 1.5) for (const s of [-1, 1]) {
      if ((run += 0.75) < 5.5) continue; const [kind, , hx, hz, h] = choose(either(LEFT, TIDY)), nx = -dz * s, nz = dx * s, X = (v) => [ax + dx * t + nx * v, az + dz * t + nz * v];
      let v = road.hw + 1.1; while (v < road.hw + 6 && !wall(...X(v))) v += 0.12; v -= hz + 0.1; if (v > road.hw + 5.6) continue; const [x, z] = X(v);
      if (terrain.beyond(x, z) > -2 || onLine(x, z, 0.6) || !terrain.offWays(x, z, hz + 0.75, hx + 0.35) || !offDrive(x, z, hx + 0.3) || byDoor(x, z, 3.2) || spots.some(([a, b]) => Math.hypot(a - x, b - z) < 5) || [-1, 0, 1].some((q) => physics.blocked(x + dx * q * hx * 0.9 - nx * hz * 0.8, z + dz * q * hx * 0.9 - nz * hz * 0.8, 0.05))) continue;
      spots.push([x, z]); run = -r.range(0, 9); drop(kind, x, z, -dx * s, -dz * s, hx, hz, h);
    }
  } }

  /** Nothing built stands in the way of a wire strung between two points. */
  const airy = (a, b) => Array.from({ length: 14 }, (_, i) => (i + 1) / 15).every((k) => { const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - 0.3, z = a[2] + (b[2] - a[2]) * k; return !physics.near(x, z).boxes.some((q) => { const u = x - q.x, v = z - q.z; return y < q.y1 && Math.abs(u * q.dx + v * q.dz) < q.hx && Math.abs(-u * q.dz + v * q.dx) < q.hz; }); });
  // --- telegraph poles down the streets, with wires from one to the next and across to the houses
  const poles = [], eaves = free.filter((p) => !p.wing).map((p) => ({ x: p.x + p.dx * p.w * 0.3 + p.nx * 0.1, z: p.z + p.dz * p.w * 0.3 + p.nz * 0.1, y: p.y + (p.kind === 'old' ? 5.3 : 2.45 * p.storeys), n: 0 }));
  for (const road of terrain.roads) if (road.kerbed) { let gap = 25, last = null; for (let i = 1; i < road.pts.length; i++) {
    const [ax, az] = road.pts[i - 1], [bx, bz] = road.pts[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let t = 0; t < len; t += 1.5) {
      if ((gap += 1.5) < 34) continue;
      for (const s of [-1, 1]) for (const off of [1.7, 1.2, 2.3]) {
        const x = ax + dx * t - dz * s * (road.hw + off), z = az + dz * t + dx * s * (road.hw + off); if (gap < 34 || terrain.beyond(x, z) > -3 || terrain.roadEdge(x, z) < 1 || !open(x, z, 0.4) || byHand(x, z) || byDoor(x, z, 3) || !terrain.offWays(x, z, 0.9, 0.5) || !offDrive(x, z, 0.4) || poles.some((q) => Math.hypot(q.x - x, q.z - z) < 24) || out.lamps.some((l) => Math.hypot(l.x - x, l.z - z) < 4)) continue;
        const y = terrain.height(x, z), p = { kind: 'pole', x, z, y, dx: dz, dz: -dx, wires: [], seed: Math.floor(r() * 1e6) }, over = (last) => airy([x, y + 7.4, z], [last.x, last.y + 7.4, last.z]); if (last && Math.hypot(last.x - x, last.z - z) < 58 && over(last)) p.wires.push(...[-0.45, 0.45].map((k) => [last.x + last.dx * k, last.y + 7.42, last.z + last.dz * k, k]));
        poles.push(p); chunk(x, z).props.push(p); physics.addBox({ x, z, hx: 0.13, hz: 0.13, y0: y - 1, y1: y + 7, seeThrough: true }); last = p; gap = 0;
      }
    }
  } }
  for (const p of poles) for (const e of eaves.map((q) => [Math.hypot(q.x - p.x, q.z - p.z), q]).filter(([d, q]) => d < 26 && d > 2.5 && !q.n).sort((a, b) => a[0] - b[0]).slice(0, 5)) {
    const q = e[1]; if (!airy([p.x, p.y + 7.3, p.z], [q.x + (p.x - q.x) * 0.05, q.y, q.z + (p.z - q.z) * 0.05])) continue;
    q.n = 1; p.wires.push(r.chance(0.1) ? [p.x + r.range(-0.8, 0.8), p.y + 0.4, p.z + r.range(-0.8, 0.8), 0, true] : [q.x, q.y, q.z, 0]);
  }
  out.poles = poles; out.left = spots.length;
}
