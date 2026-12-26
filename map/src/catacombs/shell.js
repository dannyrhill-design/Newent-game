import { DOOR } from './layout.js';
import { arc, spread } from './kit.js';

/** Walls, floors, ceilings, doorways and mouldings for a room, and finding places for the furniture. */
export const HIGH = 2.9; // of a doorway
export const SIDES = ['n', 'e', 's', 'w'];

/** The frame of one wall: x runs along it from left to right as you face it, y up, z out into the room. `f(k, length, doors)`; doors are places along x. */
export function wall(k, room, side, f) {
  const { w, d } = room, long = side === 'n' || side === 's', at = { n: { z: -d / 2, ry: 0 }, s: { z: d / 2, ry: Math.PI }, e: { x: w / 2, ry: -Math.PI / 2 }, w: { x: -w / 2, ry: Math.PI / 2 } }[side], turned = side === 's' || side === 'w' ? -1 : 1;
  k.at(at, () => f(k, long ? w : d, room.doors.filter((o) => o.side === side).map((o) => o.at * turned), side));
}
export const walls = (k, room, f) => { for (const s of SIDES) wall(k, room, s, f); };

/** The plain of a wall from y0 to y1, with the doorways left open and shadow gathering in the corners. */
export function face(k, stuff, len, y0, y1, doors, { t, z = 0, dark = 0.45, foot = true, head = true, high = HIGH, half = DOOR / 2, x0 = -len / 2, x1 = len / 2, uv = 1 } = {}) {
  const xs = [x0, x0 + 0.7, x1 - 0.7, x1], ys = [y0, y1]; for (const at of doors) xs.push(at - half, at + half); if (foot) ys.push(y0 + Math.min(0.5, (y1 - y0) / 3)); if (head) ys.push(y1 - Math.min(0.8, (y1 - y0) / 3)); if (doors.length && high > y0 && high < y1) ys.push(high);
  const sort = (a, lo, hi) => [...new Set(a.filter((v) => v >= lo - 1e-6 && v <= hi + 1e-6))].sort((a, b) => a - b), X = sort(xs, x0, x1), Y = sort(ys, y0, y1);
  const lit = (x, y) => (x <= x0 + 1e-6 || x >= x1 - 1e-6 ? 1 - dark : 1) * ((foot && y <= y0 + 1e-6) || (head && y >= y1 - 1e-6) ? 1 - dark : 1);
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) { const a = X[i], b = X[i + 1], c = Y[j], e = Y[j + 1], mx = (a + b) / 2, my = (c + e) / 2; if (b - a < 1e-4 || e - c < 1e-4 || (my < high && doors.some((q) => Math.abs(mx - q) < half))) continue; k.quad(stuff, [a, c, z], [b, c, z], [b, e, z], [a, e, z], { t, uv: [[a * uv, c * uv], [b * uv, c * uv], [b * uv, e * uv], [a * uv, e * uv]], k: [lit(a, c), lit(b, c), lit(b, e), lit(a, e)] }); }
}

/** A floor or a ceiling, darker towards the walls. `hole`: [x0, z0, x1, z1] left out of it. */
export function flat(k, stuff, w, d, y, { t, up = true, dark = 0.4, edge = 0.8, holes = [], uv = 1, turn = 0, x = 0, z = 0 } = {}) {
  const X = [-w / 2, -w / 2 + edge, w / 2 - edge, w / 2], Z = [-d / 2, -d / 2 + edge, d / 2 - edge, d / 2]; for (const h of holes) { X.push(h[0], h[2]); Z.push(h[1], h[3]); } const order = (a) => [...new Set(a.map((v) => +v.toFixed(4)))].sort((p, q) => p - q), xs = order(X), zs = order(Z), end = (a, v) => v <= a[0] || v >= a.at(-1), lit = (p, q) => (end(xs, p) ? 1 - dark : 1) * (end(zs, q) ? 1 - dark : 1), c = Math.cos(turn), s = Math.sin(turn), at = (p, q) => [(p * c - q * s) * uv, (p * s + q * c) * uv];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const a = xs[i], b = xs[i + 1], e = zs[j], f = zs[j + 1], mx = (a + b) / 2, mz = (e + f) / 2; if (holes.some((h) => mx > h[0] && mx < h[2] && mz > h[1] && mz < h[3])) continue; const P = up ? [[a, f], [b, f], [b, e], [a, e]] : [[a, e], [b, e], [b, f], [a, f]]; k.quad(stuff, ...P.map(([p, q]) => [x + p, y, z + q]), { t, uv: P.map(([p, q]) => at(p, q)), k: P.map(([p, q]) => lit(p, q)) }); }
}

/** The line round the walls, for mouldings that stick out into the room. `gaps`: broken at the doorways, for skirtings and dados. */
export function round(k, room, stuff, shape, y, { t, gaps = false, half = DOOR / 2 + 0.22, k: dark } = {}) {
  const { w, d } = room; if (!gaps) return k.sweep(stuff, [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]], shape, { closed: true, y, t, k: dark });
  // each wall's own pieces; where two meet in a corner they run into one another
  walls(k, room, (q, len, doors) => { let from = -len / 2; for (const at of [...doors].sort((a, b) => a - b).concat(NaN)) { const to = Number.isNaN(at) ? len / 2 : at - half; if (to - from > 0.05) k.sweep(stuff, [[to, 0], [from, 0]], shape, { y, t, k: dark }); from = at + half; } });
}

/** An upright frame of moulding round an opening w wide and h high, standing on y, on a wall's frame. `foot`: all four sides. */
export function frame(k, stuff, x, y, w, h, shape, { t, foot = false, z = 0, top = null } = {}) {
  const line = (top ? [[w / 2, 0], ...top, [-w / 2, 0]] : [[w / 2, 0], [w / 2, h], [-w / 2, h], [-w / 2, 0]]).reverse(); // laid flat, then stood up
  k.at({ x, y, z, rx: Math.PI / 2 }, () => k.sweep(stuff, line.map(([p, q]) => [p, -q]), shape, { t, closed: foot }));
}
export const round_top = (w, h, n = 12) => { const r = w / 2; return arc(n, r, 0, Math.PI, 0, h - r); };

// round an opening these go from the outside in
export const ARCHITRAVE = [[0.22, 0], [0.2, 0.1], [0.14, 0.1], [0.12, 0.07], [0.04, 0.07], [0, 0.05], [0, 0]];
export const CORNICE = [[0.02, -0.42], [0.05, -0.4], [0.05, -0.3], [0.12, -0.24], [0.14, -0.16], [0.26, -0.12], [0.3, -0.04], [0.36, 0]];
export const SKIRTING = [[0.035, 0], [0.035, 0.2], [0.015, 0.25], [0, 0.26]];
export const RAIL = [[0, -0.05], [0.03, -0.04], [0.05, 0], [0.03, 0.04], [0, 0.05]];
export const BEAD = [[0.06, 0], [0.06, 0.012], [0.03, 0.03], [0, 0.02], [0, 0]];

/** What goes round every doorway of a room: `f(k, side)` with x = 0 in the middle of the doorway. */
export const doorways = (k, room, f) => walls(k, room, (q, len, doors, side) => { for (const x of doors) k.at({ x }, () => f(k, side)); });

/** Pillars, panels and pictures along a wall: `f(k, x, i)` at places `step` apart, none in the way of a doorway. */
export function along(k, len, doors, step, f, { room: need = step / 2, margin = 0.6, ends = false } = {}) { spread(len - margin * 2, step, ends).forEach((x, i) => { if (doors.every((at) => Math.abs(at - x) > DOOR / 2 + need)) f(k, x, i); }); }

/** Remembers what has been put where, and keeps the ways in clear. */
export class Places {
  constructor(room, aisle = 1.5) { this.room = room; this.taken = []; const n = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] }; for (const d of room.doors) { const q = n[d.side] || [-d.nx, -d.nz]; this.taken.push({ x: d.x + q[0] * aisle * 0.75, z: d.z + q[1] * aisle * 0.75, w: q[0] ? aisle * 1.5 : DOOR + 0.5, d: q[1] ? aisle * 1.5 : DOOR + 0.5 }); } }
  free(x, z, w, d, pad = 0) { const r = this.room; if (Math.abs(x) + w / 2 > r.w / 2 + 0.01 || Math.abs(z) + d / 2 > r.d / 2 + 0.01) return false; return this.taken.every((o) => Math.abs(o.x - x) > (o.w + w) / 2 + pad || Math.abs(o.z - z) > (o.d + d) / 2 + pad); }
  take(x, z, w, d, pad = 0) { if (!this.free(x, z, w, d, pad)) return false; this.taken.push({ x, z, w, d }); return true; }
  /** Somewhere for a thing w by d, tried at random. */
  find(r, w, d, { pad = 0.6, tries = 60, edge = 0.4 } = {}) { const { room } = this; for (let i = 0; i < tries; i++) { const x = r.range(-1, 1) * (room.w / 2 - w / 2 - edge), z = r.range(-1, 1) * (room.d / 2 - d / 2 - edge); if (this.take(x, z, w, d, pad)) return { x, z, w, d }; } return null; }
  /** A place against a wall, with its back to it: { x, z, ry }, ry facing the room. */
  against(r, w, d, { pad = 0.15, tries = 40, sides = SIDES, gap = 0.05, middle = false } = {}) {
    const { room } = this, half = { n: room.d / 2, s: room.d / 2, e: room.w / 2, w: room.w / 2 }, turn = { n: 0, e: -Math.PI / 2, s: Math.PI, w: Math.PI / 2 };
    for (let i = 0; i < tries; i++) { const s = sides[middle && i < sides.length ? i : Math.floor(r() * sides.length)], long = s === 'n' || s === 's', run = (long ? room.w : room.d) / 2 - w / 2 - 0.3; if (run < 0) continue; const u = middle && i < sides.length ? 0 : r.range(-run, run), v = (half[s] - d / 2 - gap) * (s === 'n' || s === 'w' ? -1 : 1), x = long ? u : v, z = long ? v : u; if (this.take(x, z, long ? w : d, long ? d : w, pad)) return { x, z, ry: turn[s], side: s }; }
    return null;
  }
}
