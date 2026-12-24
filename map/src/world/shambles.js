import { rng } from './rng.js';
import { openShops, solidsOf } from './shops.js';

/**
 * The Shambles, off Church Street. Where it lies, its way in from Church Street and its
 * way out to Court Lane are mapped; it was once "a maze of cobbled streets, houses,
 * cottages and trades". No plan of it is public, so the lanes between are laid out here,
 * after York's Shambles: narrow, crooked, with upper floors that nearly meet.
 *
 * The plot is measured in its own metres: x along Church Street, z towards it. It is cut
 * into blocks with lanes between, and each lane between two crossings is open or built over.
 * No drawing code in here.
 */
export const PLOT = { x: 51, z: -45, dx: 0.8827, dz: -0.4699 };
const COLS = [4.4, 2.0, 3.9, 2.2, 4.6, 1.9, 3.7, 2.1, 4.3, 2.0, 4.6], ROWS = [4.6, 2.0, 4.8, 2.1, 4.4, 2.0, 5.0, 2.1, 5.4], X0 = -26.8, Z0 = -9.8;
const run = (sizes, from, sign) => sizes.reduce((a, w) => [...a, a[a.length - 1] + sign * w], [from]);
export const XS = run(COLS, X0, 1), ZS = run(ROWS, Z0, -1);
export const GATE = { x0: -8.1, x1: 0.15, z0: Z0, z1: 0.6, in0: XS[7], in1: XS[8], tall: 2.75 };

/** Open lanes: from crossing [column, row] to the next. */
const ACROSS = [[0, 0], [2, 0], [3, 0], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [0, 3], [3, 3]], DOWN = [[0, 0], [1, 0], [2, 0], [4, 0], [0, 1], [4, 1], [0, 2], [1, 2], [2, 2], [3, 2]];
const OPEN = new Set(['7,0', '0,3', '9,8']); // from Church Street, from the back of Church Street, and to Court Lane
for (const [c, r] of ACROSS) OPEN.add(`${2 * c + 2},${2 * r + 1}`);
for (const [c, r] of DOWN) OPEN.add(`${2 * c + 1},${2 * r + 2}`);
for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) OPEN.add(`${2 * c + 1},${2 * r + 1}`);
export const open = (a, b) => OPEN.has(`${a},${b}`);
/** Lanes with a room built across them overhead. */
export const BRIDGES = [[2, 5], [7, 6], [8, 1], [3, 2]];
/** Crossings with a lantern. */
const LIT = [[3, 0], [2, 1], [1, 0], [0, 1], [0, 3], [1, 2], [2, 3], [3, 2], [4, 3], [4, 1], [4, 2], [2, 2]];

export const toWorld = (x, z) => [PLOT.x + PLOT.dx * x - PLOT.dz * z, PLOT.z + PLOT.dz * x + PLOT.dx * z];
export const toPlot = (x, z) => { const a = x - PLOT.x, b = z - PLOT.z; return [a * PLOT.dx + b * PLOT.dz, -a * PLOT.dz + b * PLOT.dx]; };
/** Is this spot in the Shambles? */
export const inShambles = (x, z, pad = 0) => { const [u, v] = toPlot(x, z); return (u > XS[0] - pad && u < XS[11] + pad && v > ZS[9] - pad && v < ZS[0] + pad) || (u > GATE.x0 - pad && u < GATE.x1 + pad && v > GATE.z0 - pad && v < GATE.z1 + pad); };
/** The spot in the middle of a crossing, in town metres. */
export const crossing = (c, r) => toWorld((XS[2 * c + 1] + XS[2 * c + 2]) / 2, (ZS[2 * r + 1] + ZS[2 * r + 2]) / 2);
export const ENDS = { church: toWorld((GATE.in0 + GATE.in1) / 2, GATE.z1 + 1.2), court: toWorld((XS[9] + XS[10]) / 2, ZS[9] - 1.6), west: toWorld(XS[0] - 1.6, (ZS[3] + ZS[4]) / 2) };

/** The survey with the plot cleared: the maze stands in for the outlines there, and mapped paths run up to its three ways in. */
export function clearPlot(data) {
  const near = (p) => inShambles(p[0], p[1], 0.6), paths = [];
  for (const pts of data.paths) {
    const fine = []; pts.forEach((p, i) => { if (i) { const q = pts[i - 1], n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 2); if (near(p) || near(q) || inShambles((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 4)) for (let k = 1; k < n; k++) fine.push([q[0] + ((p[0] - q[0]) * k) / n, q[1] + ((p[1] - q[1]) * k) / n]); } fine.push(p); });
    if (!fine.some(near)) { paths.push(pts); continue; }
    let part = []; const end = (p) => Object.values(ENDS).reduce((a, b) => (Math.hypot(a[0] - p[0], a[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? a : b));
    const close = () => { if (part.length > 1) paths.push(part); part = []; };
    fine.forEach((p, i) => { if (near(p)) { if (i && !near(fine[i - 1])) { part.push(end(fine[i - 1])); close(); } } else { if (i && near(fine[i - 1])) part.push(end(p)); part.push(p); } }); close();
  }
  return { ...data, paths, buildings: data.buildings.filter((b) => !inShambles(b[0], b[1])) };
}

/** Which rectangle of the plot each house fills, in plot metres, and which of its sides look onto a lane. */
export function houses() {
  const r = rng(1485), used = new Map(), list = [];
  for (let a = 0; a <= 10; a += 2) for (let b = 0; b <= 8; b += 2) { const h = { a0: a, a1: a, b0: b, b1: b, way: 0 }; if (open(a, b)) continue; used.set(`${a},${b}`, h); list.push(h); }
  // where a lane is built over, one of the houses beside it has spread across it
  for (let a = 0; a <= 10; a++) for (let b = 0; b <= 8; b++) {
    if ((a + b) % 2 === 0 || open(a, b)) continue;
    const wide = a % 2 === 1, sides = (wide ? [[a - 1, b], [a + 1, b]] : [[a, b - 1], [a, b + 1]]).map(([u, v]) => used.get(`${u},${v}`)).filter((h) => h && h.way !== (wide ? 2 : 1) && h.a1 - h.a0 + h.b1 - h.b0 < 1).sort(() => r() - 0.5), h = sides[0];
    if (!h) { list.push({ a0: a, a1: a, b0: b, b1: b, way: 3 }); continue; }
    h.way = wide ? 1 : 2; h.a0 = Math.min(h.a0, a); h.a1 = Math.max(h.a1, a); h.b0 = Math.min(h.b0, b); h.b1 = Math.max(h.b1, b);
  }
  return list.map((h, i) => {
    const span = (from, to, f) => { for (let k = from; k <= to; k++) if (f(k)) return true; return false; };
    const lane = { w: span(h.b0, h.b1, (b) => open(h.a0 - 1, b)), e: span(h.b0, h.b1, (b) => open(h.a1 + 1, b)), s: span(h.a0, h.a1, (a) => open(a, h.b0 - 1)), n: span(h.a0, h.a1, (a) => open(a, h.b1 + 1)) };
    const outer = { w: h.a0 === 0, e: h.a1 === 10, s: h.b0 === 0, n: h.b1 === 8 }, back = (side) => (lane[side] ? r.range(0, 0.22) : 0);
    const R = { x0: XS[h.a0] + back('w'), x1: XS[h.a1 + 1] - back('e'), z0: ZS[h.b1 + 1] + back('n'), z1: ZS[h.b0] - back('s') };
    return { ...h, R, lane, outer, seed: 5000 + i * 97, storeys: Math.min(R.x1 - R.x0, R.z1 - R.z0) < 2.6 ? 3 : r.chance(0.3) ? 4 : 3 };
  });
}

/** Register the maze with the town: solid houses, the gatehouse, and lanes kept clear. Returns what the builder needs. */
export function planShambles(terrain, physics) {
  const list = openShops(houses()), at = (x, z) => terrain.height(...toWorld(x, z)), solid = (R, y0, y1) => { const [x, z] = toWorld((R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2); physics.addBox({ x, z, dx: PLOT.dx, dz: PLOT.dz, hx: (R.x1 - R.x0) / 2, hz: (R.z1 - R.z0) / 2, y0, y1 }); };
  for (const h of list) { const { x0, x1, z0, z1 } = h.R; h.y = Math.max(at(x0, z0), at(x1, z0), at(x0, z1), at(x1, z1)); for (const R of solidsOf(h)) solid(R, h.y - 3, h.y + 2.3 * h.storeys); }
  const g = { ...GATE, y: Math.max(at(GATE.in0, GATE.z1), at(GATE.in0, GATE.z0)) };
  solid({ x0: g.x0, x1: g.in0, z0: g.z0, z1: g.z1 }, g.y - 3, g.y + 8); solid({ x0: g.in1, x1: g.x1, z0: g.z0, z1: g.z1 }, g.y - 3, g.y + 8);
  const lanterns = LIT.map(([c, r], i) => { const s = i % 2 ? 1 : -1, x = s > 0 ? XS[2 * c + 2] : XS[2 * c + 1], z = ZS[2 * r + 2]; return { x: x - s * 0.42, z: z + 0.42, sx: s, sz: -1, y: at(x - s * 0.4, z + 0.4) }; });
  terrain.paved = (x, z) => inShambles(x, z, 0.4);
  return { houses: list, gate: g, lanterns, at, across: ACROSS, down: DOWN };
}
