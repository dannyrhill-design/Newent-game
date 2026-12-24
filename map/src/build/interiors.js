import { rng } from '../world/rng.js';
import { frameAt } from './batch.js';
import { SAVED, worn } from '../world/saved.js';

/**
 * The rooms you can walk into. They are plain holding rooms for now: furnished
 * enough to feel real, with clear floor left for the puzzles to come.
 */

/** A wall flame, table candle or lantern gives light. `room` is the room it burns in; outdoor ones have none. */
const WAX = [0.85, 0.8, 0.66];

export function candle(b, x, y, z, h = 0.16) { b.tube('pale', x, y, z, 0.026, 0.022, h, 8, WAX); b.box('flame', x, y + h + 0.035, z, 0.016, 0.05, 0.016, [0, 0.6, 0], undefined, 0.3); return y + h + 0.05; }

/** Square iron lantern with a light in it, hanging from a short bracket. (x, y, z) is its middle. */
export function lantern(b, x, y, z, hang = 0.35) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('iron', x + sx * 0.1, y, z + sz * 0.1, 0.02, 0.34, 0.02);
  for (const [dy, w] of [[-0.18, 0.25], [0.18, 0.25], [0.24, 0.15]]) b.box('iron', x, y + dy, z, w, 0.04, w);
  b.box('iron', x, y + 0.26 + hang / 2, z, 0.02, hang, 0.02); b.box('flame', x, y - 0.03, z, 0.035, 0.11, 0.035, [0, 0.7, 0], undefined, 0.4);
}

/** Floor laid in uneven slabs or boards. */
export function floor(b, mat, x0, x1, z0, z1, y, r, [w, d] = [1.15, 0.85], base = [0.82, 0.78, 0.7]) {
  const n = Math.max(1, Math.round((x1 - x0) / w)), m = Math.max(1, Math.round((z1 - z0) / d));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = x0 + ((x1 - x0) * i) / n, c = x0 + ((x1 - x0) * (i + 1)) / n, e = z0 + ((z1 - z0) * j) / m, f = z0 + ((z1 - z0) * (j + 1)) / m, g = r.range(0.7, 1.05), o = r() * 5;
    b.quad(mat, [a, y, f], [c, y, f], [c, y, e], [a, y, e], [[a + o, -f], [c + o, -f], [c + o, -e], [a + o, -e]], base.map((v) => v * g));
  }
}

/** The four walls of a room seen from inside. `sides` can leave out walls or cut openings: { n: [..], s: null }. Returns a way to draw on one of them. */
export function walls(b, local, { x0, x1, z0, z1, y0, y1 }, mat, tint, sides = {}) {
  const at = { n: [x0, z0, 1, 0, x1 - x0], s: [x1, z1, -1, 0, x1 - x0], e: [x1, z0, 0, 1, z1 - z0], w: [x0, z1, 0, -1, z1 - z0] };
  const on = (k, draw) => { const [x, z, dx, dz, len] = at[k]; b.frame(local.clone().multiply(frameAt(x, 0, z, dx, dz))); draw(len); b.frame(local); };
  for (const k of Object.keys(at)) if (sides[k] !== null) on(k, (len) => b.wall(mat, 0, len, y0, y1, 0, sides[k] || [], tint));
  return on;
}

export const CLUB_FLOOR = 0.26;
const CLUB = { x0: 0.3, zf: -0.55, depth: 6.6, top: 2.84 };
/** The street door of a house you can go into, in the frame of its front wall. */
export const CLUB_DOOR = { x0: 1.15, x1: 2.2, y0: CLUB_FLOOR, y1: 2.35, door: true };

/** Solid parts of the Circle Club: its walls, bar and tables, and the storeys above. */
export function clubSolids(p, terrain, physics) {
  const at = (x, z) => ({ x: p.x + p.dx * x - p.dz * z, z: p.z + p.dz * x + p.dx * z }), D = p.depth, W = p.w, C = CLUB, back = C.zf - C.depth, F = p.y + CLUB_FLOOR;
  const box = (x0, x1, z0, z1, y0 = -3, y1 = 9, o = {}) => physics.addBox({ ...at((x0 + x1) / 2, (z0 + z1) / 2), dx: p.dx, dz: p.dz, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y0: p.y + y0, y1: p.y + y1, ...o });
  box(0, C.x0, -D, 0.12); box(W - C.x0, W, -D, 0.12); box(0, W, -D, back); box(0, CLUB_DOOR.x0, C.zf, 0.12); box(CLUB_DOOR.x1, W, C.zf, 0.12); box(0, W, -D, 0.12, C.top, 9); box(CLUB_DOOR.x0 + 0.02, CLUB_DOOR.x0 + 0.12, -1.2, 0); // the last is the open door
  const mid = at(W / 2, (back + 0.1) / 2), area = { dx: p.dx, dz: p.dz, ...mid, hx: W / 2, hz: (0.1 - back) / 2 };
  physics.addFloor({ ...area, y0: F }); terrain.sink({ ...area, hx: W / 2 + 0.6, ...at(W / 2 + 0.6, -D / 2 - 0.8), hz: D / 2, y: F - 0.14 });
  physics.addRoom({ name: 'The Circle Club', ...area, ...at(W / 2, (back + C.zf) / 2), hz: C.depth / 2, y0: F - 0.3, y1: p.y + C.top });
  const low = { seeThrough: true };
  box(W - 2.55, W - 1.95, back + 0.2, back + 4.3, 0, 1.35, low); box(W - 2.55, W - 0.4, back + 4.3, back + 4.8, 0, 1.35, low);
  box(C.x0, C.x0 + 1.5, back, back + 1.6, 0, 1.4, low);
}

/** A members' bar gone to ruin, its chairs set in a ring round one lit candle. */
export function club(b, p) {
  const r = rng(1919), W = p.w, C = CLUB, F = CLUB_FLOOR, x0 = C.x0, x1 = W - C.x0, z1 = C.zf, z0 = z1 - C.depth, local = frameAt(p.x, p.y, p.z, p.dx, p.dz), dark = [0.34, 0.24, 0.18], D = CLUB_DOOR;
  b.frame(local); floor(b, 'wood', x0, x1, z0, z1, F, r, [2.2, 0.16], [0.62, 0.52, 0.42]); b.quad('stone', [D.x0, F, 0.12], [D.x1, F, 0.12], [D.x1, F, z1], [D.x0, F, z1], undefined, [0.7, 0.68, 0.62]);
  const door = { ...D, x0: x1 - D.x1, x1: x1 - D.x0, y0: F - 0.2 }, on = walls(b, local, { x0, x1, z0, z1, y0: F - 0.2, y1: C.top }, 'plaster', [0.6, 0.56, 0.46], { s: [door] });
  on('s', () => b.reveal('plaster', door, 0, 0.42, [0.5, 0.47, 0.4]));
  for (const k of ['n', 's', 'e', 'w']) on(k, (len) => { // boarded dado with a rail
    for (let u = 0.1; u < len; u += 0.2) if (k !== 's' || u < door.x0 - 0.1 || u > door.x1 + 0.1) { const g = r.range(0.75, 1.05); if (!worn(r, 0.05)) b.box('darkwood', u, F + 0.5, 0.015, 0.19, 1, 0.03, null, dark.map((v) => v * g)); }
    if (k !== 's') b.box('darkwood', len / 2, F + 1.03, 0.03, len, 0.07, 0.07, null, dark);
  });
  // ceiling, with some of it down
  const n = 6, m = 5; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + ((x1 - x0) * i) / n, c = x0 + ((x1 - x0) * (i + 1)) / n, e = z0 + ((z1 - z0) * j) / m, f = z0 + ((z1 - z0) * (j + 1)) / m, gone = (i === 3 && j === 3) || (i === 4 && j === 3), y = C.top - (gone ? -0.12 : 0); b.quad(gone ? 'void' : 'plaster', [a, y, e], [c, y, e], [c, y, f], [a, y, f], undefined, [0.55, 0.52, 0.46]); }
  for (let z = z0 + 0.6; z < z1; z += 1.35) b.box('darkwood', (x0 + x1) / 2, C.top - 0.08, z, x1 - x0, 0.17, 0.15, null, [0.3, 0.27, 0.24]);
  // the bar, its shelves and what is left on them
  const bx = W - 2.25, bz0 = z0 + 0.2, bz1 = z0 + 4.5;
  b.box('darkwood', bx, F + 0.52, (bz0 + bz1) / 2, 0.45, 1.04, bz1 - bz0, null, dark); b.box('darkwood', bx - 0.03, F + 1.07, (bz0 + bz1) / 2 + 0.05, 0.66, 0.06, bz1 - bz0 + 0.2, null, [0.5, 0.36, 0.27]);
  b.box('darkwood', (bx + x1) / 2 + 0.1, F + 0.52, bz1 + 0.02, x1 - bx, 1.04, 0.4, null, dark); b.box('darkwood', (bx + x1) / 2, F + 1.07, bz1 + 0.02, x1 - bx + 0.3, 0.06, 0.55, null, [0.5, 0.36, 0.27]);
  for (let i = 1; i < 7; i++) b.box('darkwood', bx - 0.24, F + 0.5, bz0 + ((bz1 - bz0) * i) / 7, 0.03, 0.84, 0.06, null, [0.42, 0.3, 0.22]);
  b.beam('metal', [bx - 0.4, F + 0.18, bz0], [bx - 0.4, F + 0.18, bz1], 0.045, 0.045, [0.9, 0.68, 0.35]);
  for (const y of [1.15, 1.55, 1.95]) { b.box('darkwood', x1 - 0.14, F + y, z0 + 2.2, 0.26, 0.035, 3.6, [y === 1.95 ? 0.05 : 0, 0, 0], [0.42, 0.32, 0.25]); if (y < 1.9) for (let i = 0; i < 15; i++) if (r.chance(0.55)) { const c = r.pick([[0.7, 1.2, 0.7], [1.2, 0.75, 0.35], [0.8, 0.9, 1]]), h = r.range(0.17, 0.24), z = z0 + 0.6 + i * 0.22; b.tube('glass', x1 - 0.14, F + y + 0.02, z, 0.036, 0.034, h * 0.7, 8, c); b.tube('glass', x1 - 0.14, F + y + 0.02 + h * 0.7, z, 0.032, 0.012, h * 0.4, 8, c); } }
  for (const z of [1.3, 1.6, 1.9]) { b.tube('iron', bx + 0.02, F + 1.1, z0 + z, 0.03, 0.025, 0.24, 8); b.box('pale', bx - 0.02, F + 1.45, z0 + z, 0.05, 0.24, 0.05, [0, 0, 0.12], [0.7, 0.66, 0.55]); }
  const stool = (x, z, h, down) => { if (down) { b.tube('darkwood', x, F + 0.02, z, 0.17, 0.17, 0.05, 12, dark); b.beam('darkwood', [x, F + 0.05, z], [x + 0.5, F + 0.12, z + 0.2], 0.05, 0.05, dark); return; } b.tube('red', x, F + h - 0.06, z, 0.17, 0.16, 0.07, 14, [0.7, 0.6, 0.6]); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.6; b.beam('darkwood', [x + Math.cos(a) * 0.2, F, z + Math.sin(a) * 0.2], [x + Math.cos(a) * 0.09, F + h - 0.06, z + Math.sin(a) * 0.09], 0.035, 0.035, dark); } };
  stool(bx - 0.75, z0 + 1, 0.74); stool(bx - 0.8, z0 + 2.9, 0.74); stool(bx - 1.05, z0 + 3.9, 0.74, true);
  // seven stools in a ring, all turned inwards; an eighth place left empty
  const cx = 2.75, cz = z0 + 3.1; for (let i = 0; i < 8; i++) if (i !== 1) { const a = (i / 8) * Math.PI * 2; stool(cx + Math.cos(a) * 1.35, cz + Math.sin(a) * 1.35, 0.46); }
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, c = ((i + 0.93) / 32) * Math.PI * 2; b.quad('pale', [cx + Math.cos(c) * 0.86, F + 0.006, cz + Math.sin(c) * 0.86], [cx + Math.cos(a) * 0.86, F + 0.006, cz + Math.sin(a) * 0.86], [cx + Math.cos(a) * 0.93, F + 0.006, cz + Math.sin(a) * 0.93], [cx + Math.cos(c) * 0.93, F + 0.006, cz + Math.sin(c) * 0.93], undefined, [1, 0.97, 0.88]); }
  // the skittle alley's last nine pins, set up again by someone, and the ball
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = 4.75 + (i - j) * 0.2, z = z0 + 0.45 + (i + j) * 0.2; if (i === 1 && j === 2) { b.beam('wood', [x, F + 0.06, z], [x + 0.3, F + 0.05, z + 0.12], 0.11, 0.11, [0.95, 0.75, 0.5]); continue; } b.tube('wood', x, F, z, 0.04, 0.065, 0.13, 10, [0.95, 0.75, 0.5]); b.tube('wood', x, F + 0.13, z, 0.065, 0.028, 0.12, 10, [0.95, 0.75, 0.5]); b.tube('wood', x, F + 0.25, z, 0.028, 0.034, 0.05, 10, [0.95, 0.75, 0.5]); } b.tube('darkwood', 4.6, F, z0 + 2.2, 0.05, 0.11, 0.09, 12, dark); b.tube('darkwood', 4.6, F + 0.09, z0 + 2.2, 0.11, 0.04, 0.1, 12, dark);
  const y = candle(b, cx, F, cz, 0.2);
  // stacked tables, dartboard
  for (let i = 0; i < 2; i++) { const t = F + 0.72 * (i + 1); b.tube('darkwood', x0 + 0.72, t - 0.04, z0 + 0.8, 0.5, 0.5, 0.045, 20, [0.46, 0.34, 0.26]); b.tube('iron', x0 + 0.72, t - 0.68, z0 + 0.8, 0.05, 0.04, 0.64, 8); b.tube('iron', x0 + 0.72, t - 0.69, z0 + 0.8, 0.27, 0.05, 0.06, 12); }
  on('w', () => { for (const [rad, t] of [[0.24, [0.12, 0.1, 0.09]], [0.18, [0.62, 0.56, 0.42]], [0.1, [0.16, 0.13, 0.11]], [0.03, [0.6, 0.1, 0.08]]]) { const N = 24, zz = 0.05 + (0.24 - rad) * 0.05; for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, c = ((i + 1) / N) * 6.2832; b.tri('pale', [2.4, F + 1.72, zz], [2.4 + Math.cos(a) * rad, F + 1.72 + Math.sin(a) * rad, zz], [2.4 + Math.cos(c) * rad, F + 1.72 + Math.sin(c) * rad, zz], t); } } });
  const world = (x, h, z) => ({ x: p.x + p.dx * x - p.dz * z, y: p.y + h, z: p.z + p.dz * x + p.dx * z });
  lantern(b, D.x1 + 0.32, 2.05, 0.3, 0.2); b.beam('iron', [D.x1 + 0.32, 2.5, 0], [D.x1 + 0.32, 2.5, 0.34], 0.03);
  return { lights: [{ ...world(cx, y + 0.1, cz), room: 'The Circle Club', power: 11 }, { ...world(D.x1 + 0.32, 2.05, 0.42), power: 2.6 }], door: world((D.x0 + D.x1) / 2, F, 0) };
}

/** Everything standing about inside St Mary's. `solid(x0, x1, z0, z1, y0, y1)` files a low obstacle. */
export function churchFittings(b, local, F, solid) {
  const r = rng(1675), oak = (k = 1) => { const g = r.range(0.42, 0.58) * k; return [g, g * 0.78, g * 0.6]; }, pale = [0.95, 0.92, 0.84], lights = [];
  // pews in two blocks, facing east; a few shoved about or gone
  for (const [z0, z1] of [[-21, -13.1], [-10.5, -3.4]]) for (let i = 0; i < 8; i++) {
    if (r.chance(0.12)) continue; const x = 6.2 + i * 1.12, a = r.chance(0.2) ? r.range(-0.07, 0.07) : 0, zc = (z0 + z1) / 2, L = z1 - z0; b.m.multiply(frameAt(x, F, zc, Math.cos(a), Math.sin(a)));
    b.box('darkwood', 0.05, 0.45, 0, 0.42, 0.045, L, null, oak()); b.box('darkwood', -0.2, 0.62, 0, 0.04, 0.72, L, [0, 0, 0.09], oak()); b.box('darkwood', -0.24, 0.99, 0, 0.1, 0.05, L, null, oak(1.1));
    for (const z of [-L / 2, 0, L / 2]) { b.box('darkwood', 0, 0.46, z, 0.56, 0.92, 0.06, null, oak()); b.box('darkwood', -0.16, 0.98, z, 0.24, 0.14, 0.07, null, oak()); }
    b.frame(local); solid(x - 0.3, x + 0.3, z0, z1, 0, 1.05);
  }
  // red carpet up the middle, and shelves of hymn books behind the back pews
  for (const [x0, x1] of [[4.6, 20.9], [22, 31.1]]) b.quad('smooth', [x0, F + 0.006, -10.85], [x1, F + 0.006, -10.85], [x1, F + 0.006, -12.95], [x0, F + 0.006, -12.95], undefined, [0.32, 0.05, 0.06]);
  b.box('darkwood', 5.3, F + 0.5, -8.4, 0.05, 1, 2.6, null, oak(0.8)); for (const y of [0.05, 0.36, 0.68, 1]) b.box('darkwood', 5.14, F + y, -8.4, 0.34, 0.04, 2.66, null, oak()); for (const z of [-9.7, -8.4, -7.1]) b.box('darkwood', 5.14, F + 0.5, z, 0.34, 1, 0.04, null, oak()); for (const y of [0.07, 0.38, 0.7]) for (let z = -9.62; z < -7.2; z += 0.055) if (r.chance(0.8)) b.box('smooth', 5.1, F + y + 0.1, z, 0.14, r.range(0.17, 0.21), 0.045, [r.chance(0.1) ? 0.2 : 0, 0, 0], y < 0.5 ? [1, 0.97, 0.9] : [0.5, 0.08, 0.08]); solid(4.95, 5.35, -9.75, -7.05, 0, 1.05);
  // the great wooden cross hung before the chancel, and brass chandeliers
  b.box('darkwood', 19.9, F + 4.25, -12.2, 0.16, 2.5, 0.26, null, [0.62, 0.3, 0.17]); b.box('darkwood', 19.9, F + 4.65, -12.2, 0.17, 0.26, 1.5, null, [0.62, 0.3, 0.17]); for (const [y, z] of [[5.5, 0], [3, 0], [4.65, 0.75], [4.65, -0.75]]) b.box('darkwood', 19.9, F + y, -12.2 + z, 0.18, 0.4, 0.4, [0.785, 0, 0], [0.62, 0.3, 0.17]); for (const z of [-0.6, 0.6]) b.beam('iron', [19.9, F + 4.75, -12.2 + z], [19.9, 8.4, -12.2 + z * 0.4], 0.015);
  for (const [x, z] of [[8.4, -7.4], [8.4, -17], [15.8, -7.4], [15.8, -17], [26, -12.2]]) { const y = F + 5, brass = [1.5, 1.05, 0.45], up = x > 22 ? 7.4 : 8.4; b.beam('iron', [x, y + 0.7, z], [x, up, z], 0.02); b.tube('metal', x, y - 0.3, z, 0.03, 0.05, 1, 8, brass); for (const [h, R] of [[-0.35, 0.09], [0.1, 0.12], [0.5, 0.07]]) { b.tube('metal', x, y + h - R, z, 0.02, R, R, 10, brass); b.tube('metal', x, y + h, z, R, 0.02, R, 10, brass); } for (let i = 0; i < 8; i++) { const a = i * 0.7854, q = (t, h) => [x + Math.cos(a) * t, y + h, z + Math.sin(a) * t]; const pts = [q(0.05, 0.05), q(0.24, -0.2), q(0.46, -0.16), q(0.6, 0.08)]; for (let j = 1; j < 4; j++) b.beam('metal', pts[j - 1], pts[j], 0.022, 0.022, brass); b.tube('metal', ...q(0.6, 0.08), 0.03, 0.06, 0.03, 8, brass); b.tube('pale', ...q(0.6, 0.11), 0.014, 0.012, i % 3 ? 0.12 : 0.05, 6, [0.95, 0.9, 0.76]); if (x === 15.8 && z === -7.4 && i % 3 === 1) { const [fx, fy, fz] = q(0.6, 0.27); b.box('flame', fx, fy, fz, 0.018, 0.05, 0.018, [0, 0.6, 0], undefined, 0.3); } } if (x === 15.8 && z === -7.4) lights.push([x, y + 0.3, z, 22]); }
  // west gallery on iron columns
  const G = F + 3.15; b.box('darkwood', 2.5, G, -12.2, 3.8, 0.18, 21.4, null, [0.3, 0.24, 0.19]); b.box('darkwood', 4.42, G + 0.1, -12.2, 0.16, 0.36, 21.4, null, oak(0.9)); b.box('darkwood', 4.42, G + 1.05, -12.2, 0.2, 0.1, 21.4, null, oak(1.1));
  for (let i = 0; i < 18; i++) { const z = -22.4 + i * 1.2; b.box('darkwood', 4.4, G + 0.6, z, 0.06, 0.82, 1.17, null, oak(0.8)); b.box('darkwood', 4.45, G + 0.6, z, 0.05, 0.56, 0.86, null, oak()); }
  for (const z of [-20.3, -15, -8.6, -4]) { b.tube('iron', 4.2, F, z, 0.1, 0.075, 3.1, 12); b.tube('iron', 4.2, F, z, 0.18, 0.12, 0.2, 12); solid(4.05, 4.35, z - 0.15, z + 0.15, 0, 3); }
  // font, pulpit
  b.tube('concrete', 2.6, F, -11.8, 0.5, 0.42, 0.16, 16, pale); b.tube('concrete', 2.6, F + 0.16, -11.8, 0.16, 0.2, 0.6, 14, pale); b.tube('concrete', 2.6, F + 0.72, -11.8, 0.22, 0.46, 0.26, 18, pale); b.tube('concrete', 2.6, F + 0.98, -11.8, 0.46, 0.46, 0.1, 18, pale); b.tube('void', 2.6, F + 1.075, -11.8, 0.36, 0.36, 0.01, 18); solid(2.15, 3.05, -12.25, -11.35, 0, 1.1);
  const px = 18.3, pz = -20.2; b.tube('darkwood', px, F, pz, 0.28, 0.2, 0.95, 8, oak()); b.tube('darkwood', px, F + 0.9, pz, 0.3, 0.78, 0.3, 8, oak()); b.tube('darkwood', px, F + 1.2, pz, 0.78, 0.78, 1.05, 8, oak()); b.tube('darkwood', px, F + 2.24, pz, 0.87, 0.87, 0.09, 8, oak(1.2)); solid(px - 0.7, px + 0.7, pz - 0.7, pz + 0.7, 0, 2.3);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; b.box('darkwood', px + Math.cos(a) * 0.73, F + 1.72, pz - Math.sin(a) * 0.73, 0.05, 0.72, 0.4, [0, a, 0], oak(1.15)); }
  for (let i = 0; i < 5; i++) b.box('darkwood', px - 1.75 + i * 0.26, F + 0.12 + i * 0.24, pz, 0.28, 0.06, 0.7, null, oak());
  // two iron stands of candles where the pews end; the floor in front is left clear
  for (const [x, z] of [[15.6, -13.4], [15.6, -10.2]]) {
    b.tube('iron', x, F, z, 0.22, 0.05, 0.06, 10); b.tube('iron', x, F, z, 0.025, 0.025, 1.25, 8); b.box('iron', x, F + 1.24, z, 0.05, 0.03, 0.7);
    for (let i = -2; i <= 2; i++) if (i !== 1) candle(b, x, F + 1.25, z + i * 0.15, 0.12 + 0.07 * r()); solid(x - 0.15, x + 0.15, z - 0.3, z + 0.3, 0, 1.4); lights.push([x, F + 1.75, z, 15]);
  }
  // chancel: rails with a gap, and the altar, standing forward of the great window with room to walk behind it
  for (const [z0, z1] of [[-17, -13.2], [-11.2, -7.5]]) { b.box('darkwood', 31.2, F + 0.86, (z0 + z1) / 2, 0.13, 0.07, z1 - z0, null, oak()); for (let z = z0 + 0.1; z < z1; z += 0.27) if (!worn(r, 0.08)) b.box('darkwood', 31.2, F + 0.43, z, 0.05, 0.84, 0.05, null, oak()); solid(31.12, 31.28, z0, z1, 0, 0.95); }
  b.box('darkwood', 32.8, F + 0.5, -12.2, 0.85, 1, 2.6, null, oak(0.8)); b.box('pale', 32.78, F + 1.02, -12.2, 0.95, 0.03, 2.75, null, [0.62, 0.57, 0.48]); b.box('pale', 32.3, F + 0.78, -12.2, 0.015, 0.5, 2.7, [0, 0, 0.03], [0.55, 0.5, 0.42]); solid(32.3, 33.3, -13.6, -10.8, 0, 1.1);
  b.box('metal', 32.95, F + 1.4, -12.2, 0.05, 0.75, 0.05, null, [1, 0.8, 0.4]); b.box('metal', 32.95, F + 1.55, -12.2, 0.05, 0.05, 0.42, null, [1, 0.8, 0.4]);
  for (const z of [-13.1, -11.3]) { b.tube('metal', 32.8, F + 1.03, z, 0.08, 0.02, 0.28, 10, [1, 0.8, 0.4]); candle(b, 32.8, F + 1.3, z, 0.2); } lights.push([31.9, F + 1.9, -12.2, 14]);
  // the knight and his lady in the arcade
  b.box('concrete', 28.3, F + 0.42, -6.7, 2.3, 0.84, 1.15, null, pale); b.box('concrete', 28.3, F + 0.88, -6.7, 2.45, 0.1, 1.28, null, pale); solid(27.1, 29.5, -7.3, -6.1, 0, 1.2);
  for (const z of [-6.98, -6.42]) { b.box('concrete', 28.2, F + 1.03, z, 1.35, 0.24, 0.36, null, pale, 0.75); b.box('concrete', 27.3, F + 1, z, 0.36, 0.14, 0.34, null, pale); b.tube('concrete', 27.3, F + 1.02, z, 0.11, 0.09, 0.2, 10, pale); b.box('concrete', 28.05, F + 1.2, z, 0.3, 0.1, 0.09, null, pale); b.box('concrete', 29.1, F + 1.06, z, 0.5, 0.2, 0.26, null, pale); }
  b.tube('concrete', 26, F, -6.7, 0.42, 0.34, 0.25, 14, pale); b.tube('concrete', 26, F + 0.25, -6.7, 0.28, 0.27, 2.5, 14, pale); b.tube('concrete', 26, F + 2.7, -6.7, 0.28, 0.48, 0.2, 14, pale); solid(25.7, 26.3, -7, -6.4, 0, 3);
  // the organ, in the chapel
  b.box('darkwood', 29.7, F + 0.95, -3.4, 0.95, 1.9, 2.7, null, oak(0.9)); b.box('pale', 29.1, F + 0.82, -3.4, 0.4, 0.05, 1.3, null, [0.8, 0.76, 0.64]); b.box('darkwood', 29.1, F + 0.74, -3.4, 0.45, 0.1, 1.5, null, oak()); solid(28.85, 30.4, -4.8, -2, 0, 3.5);
  for (let i = 0; i < 17; i++) { const u = Math.abs(i - 8) / 8; b.tube('metal', 29.4, F + 1.9, -4.6 + i * 0.15, 0.05, 0.05, 1.1 + u * 0.75, 8, [0.95, 0.85, 0.62]); }
  // foot of the Saxon cross, in the porch
  b.box('stone', 10.4, F + 0.75, 1, 0.42, 1.5, 0.34, [0, 0.2, 0.03], pale, 0.85); solid(10.1, 10.7, 0.7, 1.3, 0, 1.5);
  // fallen hymn books and plaster
  if (!SAVED) for (let i = 0; i < 46; i++) { const x = r.range(5, 20), z = r.range(-22, -3); b.box(r.chance(0.5) ? 'pale' : 'plaster', x, F + 0.02, z, r.range(0.1, 0.26), 0.03, r.range(0.12, 0.3), [r.range(-0.1, 0.1), r() * 3, 0], r.chance(0.3) ? [0.4, 0.12, 0.1] : [0.6, 0.57, 0.5]); }
  return lights;
}
