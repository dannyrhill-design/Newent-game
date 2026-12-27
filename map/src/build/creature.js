import * as THREE from 'three';
import { Batch } from './batch.js';
import { canvas, noise, picture } from '../fx/title.js';

/**
 * The train that goes round the town. It is not a machine any more, if it ever was one: an engine with a face it did not have
 * before and a ring of teeth where the smokebox door should be, walking on legs of bone beside its own wheels, and two carriages
 * like the segments of an abdomen, with the last passengers pressing on the skin from inside. An engine and two carriages, never more.
 * All of it is worked out here. Each part is made round 0, 0, 0 on the rails under its middle, in metres, looking along +z.
 */
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (u, v, cu, cv, su, sv) => Math.exp(-(((u - cu) / su) ** 2) - ((v - cv) / sv) ** 2);
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))).getPoints(n).map((p) => p.toArray());
/** A bone: thick at its joints, thin between them. */
export const bone = (b, pts, r0, r1, joints = 2, tint = [1, 1, 1], sides = 9) => { const n = joints * 8; b.pipe('bone', curve(pts, n), (t) => mix(r0, r1, t) * (0.66 + 0.5 * Math.abs(Math.cos(t * joints * Math.PI)) ** 4), tint, sides); };
/** A ringed hose. */
const hose = (b, pts, r, n = 60) => b.pipe('sinew', curve(pts, n), (t) => r * (Math.round(t * n) % 2 ? 1 : 0.76), [1, 1, 1], 8);

/** A face, looking along +z: one wide, about one and a half high. `cry`: how far its mouth is open. Rows of points, for `sheet`. */
export function face(cry, n = 26, m = 34, seed = 0) {
  return range(-1, 1, m).map((v) => range(-1, 1, n).map((q) => {
    const wide = Math.sqrt(Math.max(0, 1 - v * v)), u = q * wide, a = Math.abs(u), long = v < 0 ? 1 + 0.16 * cry : 1, jaw = v < 0 ? 1 - 0.3 * smooth(0, -1, v) : 1;
    let z = 0.46 * Math.sqrt(Math.max(0, 1 - u * u * 0.9 - v * v * 0.94));
    z += -0.19 * bump(a, v, 0.36, 0.13, 0.17, 0.12) + 0.075 * bump(a, v, 0.34, 0.34, 0.24, 0.07) + 0.06 * bump(a, v, 0.55, -0.08, 0.14, 0.12) - 0.07 * bump(a, v, 0.5, -0.4, 0.16, 0.2);
    z += 0.2 * Math.exp(-((u / 0.085) ** 2)) * smooth(0.34, -0.14, v) * smooth(-0.27, -0.17, v) + 0.05 * bump(a, v, 0.09, -0.17, 0.05, 0.05);
    const mouth = -0.47 - 0.06 * cry; z += 0.055 * bump(u, v, 0, mouth, 0.27, 0.09 + 0.17 * cry) - (0.05 + 0.36 * cry) * bump(u, v, 0, mouth, 0.2 + 0.02 * cry, 0.022 + 0.15 * cry) + 0.07 * bump(u, v, 0, -0.82, 0.2, 0.12); z += 0.012 * Math.sin(u * 19 + seed) * Math.sin(v * 11 + seed * 2);
    return [u * 0.5 * jaw, v * 0.74 * long, z];
  }));
}
/** How dark it is there: the sockets, and the mouth. */
export const hollow = (cry) => (n, m) => (i, j) => { const v = (j / m) * 2 - 1, u = ((i / n) * 2 - 1) * Math.sqrt(Math.max(0, 1 - v * v)), k = Math.min(1, 0.95 * bump(Math.abs(u), v, 0.36, 0.13, 0.19, 0.13) + cry * bump(u, v, 0, -0.53, 0.2, 0.17)); return [1, 0.94, 0.88].map((c) => c * (1 - 0.94 * k)); };

/** A wheel, with bones for spokes. It turns about its own middle. */
function wheel(b, x, z, r, spokes) {
  const ring = (R, k, mat) => b.pipe(mat, range(0, TAU, 40).map((a) => [x, Math.cos(a) * R, z + Math.sin(a) * R]), k, [1, 1, 1], 7); ring(r - 0.05, 0.05, 'steel'); ring(r - 0.14, 0.03, 'bone'); b.pipe('bone', [[x - 0.09, 0, z], [x, 0, z], [x + 0.09, 0, z]], (t) => 0.14 + 0.04 * Math.sin(t * Math.PI), [1, 1, 1], 12);
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU, c = (k, da) => [x, Math.cos(a + da) * r * k, z + Math.sin(a + da) * r * k]; b.pipe('bone', [c(0.12, 0), c(0.4, 0.1), c(0.7, 0.06), c(0.88, 0)], (t) => 0.026 + 0.03 * Math.abs(Math.cos(t * Math.PI)) ** 3, [0.9, 0.87, 0.82], 6); }
}

/** A body drawn out along z, with a `hole` { z0, z1, a0, a1 } in it if you like: `shape(z)` gives { y, w, h }, its middle and half its width and height; `seg` how long one segment is. */
function body(b, z0, z1, shape, seg, step = 0.08, sides = 34, hole = null, mat = 'hide', size = 1) {
  const ring = (z, as) => { const { y, w, h } = shape(z), k = Math.abs(Math.sin(((z - z0) / seg) * Math.PI)) ** 0.5; return as.map((a) => { const fold = 0.018 * Math.sin(a * 17 + z * 2) * Math.sin(a), c = Math.cos(a), s = Math.sin(a), p = 0.72; return [Math.sign(s) * Math.abs(s) ** p * w * size * (0.9 + 0.1 * k + fold), y - Math.sign(c) * Math.abs(c) ** p * h * size * (0.93 + 0.07 * k), z]; }); };
  const part = (za, zb, a0, a1, round) => { const zs = range(za, zb, Math.max(2, Math.round((zb - za) / step))), as = range(a0, a1, Math.round((sides * (a1 - a0)) / TAU)); b.sheet(mat, zs.map((z) => ring(z, as)), { round, uv: (i, j) => [(as[i] / TAU) * 3, zs[j] * 0.45], tint: (i, j) => { const v = 0.7 + 0.5 * noise(i, Math.round(zs[j] * 4)); return [v, v, v]; } }); };
  if (!hole) return part(z0, z1, 0, TAU, true); part(z0, hole.z0, 0, TAU, true); part(hole.z1, z1, 0, TAU, true); part(hole.z0, hole.z1, hole.a1 - TAU, hole.a0, false);
}
/** The backbone along the top of it, with a thorn on every joint. `tall(z)`: how high each stands. */
function backbone(b, fine, zs, top, tall) { b.pipe('bone', zs.flatMap((z) => [z, z + 0.13, z + 0.26]).map((z) => [0, top(z) + 0.02, z]), (t) => 0.075 + 0.05 * (Math.round(t * (zs.length * 3 - 1)) % 3 === 1), [1, 1, 1], 9); for (const z of zs) { const h = tall(z); if (h > 0.02) fine.pipe('bone', [[0, top(z) + 0.05, z + 0.13], [0, top(z) + h * 0.65, z + 0.05], [0, top(z) + h, z - 0.35 * h]], (t) => 0.06 * (1 - t) + 0.006, [1, 1, 1], 6); for (const s of [-1, 1]) fine.pipe('bone', [[s * 0.06, top(z) + 0.03, z + 0.13], [s * 0.3, top(z), z + 0.02]], (t) => 0.045 * (1 - t) + 0.012, [1, 1, 1], 6); } }

const BOILER = (z) => ({ y: 1.5 + 0.08 * smooth(-1, -4.6, z), w: 0.7 + 0.28 * smooth(-1.2, -2.6, z) - 0.1 * smooth(2.6, 3.9, z), h: 0.72 + 0.32 * smooth(-1.4, -2.8, z) - 0.06 * smooth(2.6, 3.9, z) });
const DRIVERS = [1.7, 0.05, -1.6], R = 0.705, r = 0.5;

/** The engine. */
function engine() {
  const b = new Batch(), fine = new Batch(), top = (z) => { const s = BOILER(z); return s.y + s.h; };
  body(b, -4.4, 3.9, BOILER, 0.62); backbone(b, fine, range(-4.1, 2.9, 20), top, (z) => (z > -1.1 ? 0.03 + 0.05 * smooth(3, 1, Math.abs(z - 1)) : 0.62 * smooth(-1.1, -2.4, z))); // low where somebody may have to sit
  for (const z of range(-1.0, 3.3, 7)) for (const s of [-1, 1]) { const { y, w, h } = BOILER(z); bone(b, [[s * 0.07, y + h, z], [s * w * 0.75, y + h * 0.82, z + 0.04], [s * (w + 0.06), y, z + 0.1], [s * w * 0.8, y - h * 0.8, z + 0.02]], 0.07, 0.04, 3); }
  // the throat and its teeth, ring behind ring, with the fire at the bottom of it
  const M = [1.22, 4.28], lip = (R_, z, k, mat, t) => b.pipe(mat, range(0, TAU, 48).map((a) => [Math.sin(a) * R_ * (1 + 0.03 * Math.sin(a * 9)), M[0] + Math.cos(a) * R_ * 0.96, z]), k, t, 10); lip(0.6, M[1] - 0.05, 0.12, 'gum', [1, 1, 1]); lip(0.7, M[1] - 0.22, 0.13, 'hide', [1, 1, 1]);
  b.sheet('gum', [[0.6, 0], [0.5, -0.25], [0.4, -0.6], [0.24, -1.1]].map(([q, z]) => range(0, TAU, 40).map((a) => [-Math.sin(a) * q * (1 + 0.05 * Math.sin(a * 12)), M[0] + Math.cos(a) * q, M[1] + z])), { round: true, tint: (i, j) => [1, 0.55, 0.5].map((c) => c * (1 - j * 0.12)) }); b.sheet('fire', [0.001, 0.27].map((q) => range(0, TAU, 20).map((a) => [Math.sin(a) * q, M[0] + Math.cos(a) * q, M[1] - 1.05])), {});
  for (const [n, q, z, long] of [[26, 0.57, 0.03, 0.27], [21, 0.47, -0.22, 0.23], [16, 0.38, -0.48, 0.18]]) for (let i = 0; i < n; i++) { const a = ((i + 0.5 * (n % 2)) / n) * TAU, l = long * (0.75 + 0.5 * noise(i, n)), P = (k, dz) => [Math.sin(a) * k, M[0] + Math.cos(a) * k * 0.97, M[1] + z + dz]; b.pipe('tooth', [P(q + 0.02, -0.04), P(q - l * 0.45, 0.07), P(q - l, 0.02)], (t) => 0.04 * (1 - t) ** 0.8 + 0.002, [1, 0.93, 0.8], 7); }
  // the face over it, drawn thin, with the cords of its neck running back along the boiler
  const f = face(0.25, 44, 60, 2), dark = hollow(0.35)(44, 60); b.sheet('pale', f.map((row) => row.map(([x, y, z]) => [x * 1.28, 2.13 + y * 0.92 + z * 0.12, 3.72 + z * 1.35 - y * 0.32])), { tint: dark, uv: (i, j) => [i / 22, j / 30] });
  for (const s of [-1, 1]) { fine.pipe('eye', [[s * 0.235, 2.235, 3.99], [s * 0.235, 2.235, 4.045]], (t) => 0.05 * (1 - t) + 0.012, [1, 1, 1], 10); for (let i = 0; i < 7; i++) { const q = i / 6; hose(i % 2 ? fine : b, [[s * mix(0.12, 0.62, q), mix(2.76, 1.85, q), mix(3.75, 3.7, q)], [s * mix(0.26, 0.86, q), mix(2.72, 1.8, q), 3.0], [s * mix(0.4, 0.88, q), mix(2.3, 1.5, q), 1.8], [s * mix(0.5, 0.8, q), mix(2.1, 1.25, q), 0.2 + q * 0.6]], 0.05 - 0.012 * (i % 3), 70); } bone(b, [[s * 0.42, 2.55, 3.6], [s * 0.8, 2.9, 3.3], [s * 0.98, 2.78, 2.5], [s * 0.9, 2.45, 1.9]], 0.12, 0.015, 4); }
  // long fingers under its chin, combing the track
  for (let i = 0; i < 11; i++) { const q = i / 5 - 1, x = q * 1.12; bone(b, [[x * 0.5, 0.78, 3.9], [x * 0.85, 0.72, 4.45 - 0.35 * q * q], [x, 0.36, 4.62 - 0.5 * q * q], [x * 1.04, 0.1, 4.4 - 0.5 * q * q]], 0.075, 0.012, 3); } b.box('steel', 0, 0.78, 3.75, 2.1, 0.16, 0.3);
  // the chimneys: a windpipe, and four more laid back like the pipes of an organ
  bone(b, [[0, 2.2, -1.35], [0, 2.8, -1.4], [0, 3.3, -1.55], [0, 3.72, -1.42]], 0.21, 0.27, 6, [1, 1, 1], 14); for (const s of [-1, 1]) for (const [x, z, l] of [[0.34, -2.1, 1.25], [0.62, -2.7, 1]]) hose(b, [[s * x, 2.1, z + 0.5], [s * x * 1.25, 2.75, z + 0.2], [s * x * 1.35, 2.5 + l * 0.75, z - 0.5], [s * x * 1.45, 2.55 + l * 0.8, z - 1.2]], 0.105, 34);
  // where the driver stood: a cage of ribs, and what is left of the fire
  for (const z of [-3.2, -3.65, -4.1]) for (const s of [-1, 1]) bone(b, [[s * 0.1, 3.05, z], [s * 0.95, 2.95, z], [s * 1.28, 2.1, z + 0.05], [s * 1.05, 1.0, z]], 0.075, 0.05, 4); b.sheet('fire', [0.001, 0.3].map((q) => range(0, TAU, 20).map((a) => [-Math.sin(a) * q, 1.7 + Math.cos(a) * q, -4.46])), {}); for (const s of [-1, 1]) b.beam('steel', [s * 0.55, 0.72, 3.6], [s * 0.55, 0.72, -4.4], 0.14, 0.26);
  return { b, fine, axles: [...DRIVERS.map((z) => [z, R, 11]), [3.05, 0.42, 8], [-3.5, 0.42, 8]] };
}

const HULL = (z) => ({ y: 2.18, w: 1.3 - 0.42 * smooth(6.2, 7.3, Math.abs(z)), h: 1.22 - 0.4 * smooth(6.2, 7.3, Math.abs(z)) }), BAY = 1.52, BAYS = range(-3.5, 3.5, 7).map((k) => k * BAY + 0);
/** The door of the first carriage, on the side of the platform: along the carriage, and round it, from the floor (`a1`) to over your head (`a0`). */
const DOOR = { z0: 0.14, z1: 1.38, a0: 1.5 * Math.PI - 0.66, a1: 1.5 * Math.PI + 1.17 }, shut = (z, s) => s < 0 && Math.abs(z - 0.76) < 0.1;
/** Where the passengers are, in each carriage: [z, side, height, size, how loud]. */
const crowd = (n, door) => BAYS.flatMap((z, i) => [-1, 1].flatMap((s) => { if (door && shut(z, s)) return []; const k = noise(i * 3 + n, s + 5); return k < 0.22 ? [] : [[z + (k - 0.6) * 0.5, s, 2.42 + 0.22 * (noise(i, s + n) - 0.5), 0.78 + 0.22 * k, k > 0.42 ? 0.6 + 0.4 * noise(i, n) : 0.1], ...(k > 0.72 ? [[z - 0.42, s, 2.02, 0.6, 1]] : [])]; }));

/** Inside it, behind the door: a waiting room swallowed whole. Red velvet between ribs, a zigzag floor, one long bench facing the door, and small lamps that are not quite lamps. */
function cabin(b, fine) {
  const Z0 = -3.0, Z1 = 4.5, floor = 1.05, room = (z) => { const s = HULL(z); return { ...s, h: s.h * 0.985 }; }; body(b, Z0, Z1, room, BAY / 4, 0.09, 34, DOOR, 'plush', 0.93);
  for (const [z, s] of [[Z0, 1], [Z1, -1]]) { const { y, w, h } = HULL(z), rows = [0.93, 0.001].map((k) => range(0, TAU, 30).map((a) => { const c = Math.cos(a), q = Math.sin(a); return [s * Math.sign(q) * Math.abs(q) ** 0.72 * w * k, y - Math.sign(c) * Math.abs(c) ** 0.72 * h * k, z + s * 0.02]; })); b.sheet('plush', rows, { uv: (i, j) => [i * 0.2, j] }); }
  const N = 24, wide = 0.99; b.sheet('floor', range(Z0, Z1, N).map((z) => [wide, -wide].map((x) => [x, floor, z])), { uv: (i, j) => [(i * wide * 2) / 0.9, (Z0 + ((Z1 - Z0) * j) / N) / 0.9] });
  b.box('velvet', 0.78, floor + 0.22, 0.75, 0.62, 0.44, 5.6); b.box('velvet', 0.76, floor + 0.47, 0.75, 0.6, 0.1, 5.5, undefined, [1.3, 1.2, 1.2], 0.95); b.box('velvet', 1.05, floor + 0.86, 0.75, 0.14, 0.8, 5.6, [0, 0, -0.14], [1.1, 1, 1], 0.96); for (let i = 0; i < 9; i++) b.pipe('velvet', [[0.98, floor + 0.55, -1.9 + i * 0.66], [1.0, floor + 0.9, -1.9 + i * 0.66], [1.06, floor + 1.25, -1.9 + i * 0.66]], 0.05, [1.5, 1.2, 1.2], 8);
  for (const z of [-1.52, 0, 1.52, 3.04]) for (const s of [-1, 1]) bone(b, [[s * 0.05, 3.2, z], [s * 0.72, 3.1, z], [s * 1.12, 2.5, z], [s * 1.14, 1.7, z], [s * 0.96, 1.08, z]], 0.06, 0.04, 4);
  for (const z of [-2.2, -0.76, 0.76, 2.28, 3.8]) { fine.pipe('sinew', [[0, 3.25, z], [0.03, 3.05, z], [0, 2.92, z]], 0.02); b.pipe('lamp', [[0, 2.94, z], [0, 2.89, z], [0, 2.82, z], [0, 2.77, z]], (t) => 0.02 + 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.05)), [1, 1, 1], 12); }
  // the way in: bone round the opening, and a tongue for a step
  const { z0, z1, a0, a1 } = DOOR, P = (a, z, k = 1) => { const { y, w, h } = HULL(z), c = Math.cos(a), q = Math.sin(a); return [-(Math.abs(q) ** 0.72) * w * k, y - Math.sign(c) * Math.abs(c) ** 0.72 * h * k, z]; }, up = range(a1, a0, 14); b.pipe('bone', [...up.map((a) => P(a, z0)), ...range(z0, z1, 6).slice(1, -1).map((z) => P(a0 - 0.05 * Math.sin(((z - z0) / (z1 - z0)) * Math.PI), z)), ...up.slice().reverse().map((a) => P(a, z1)), P(a1, z0)], (t) => 0.06 + 0.02 * Math.abs(Math.cos(t * 40)), [1, 1, 1], 9);
  b.sheet('gum', [[-0.7, 1.0], [-1.05, 0.93], [-1.35, 0.82], [-1.52, 0.8]].map(([x, y], j) => range(z0 + 0.1 + j * 0.03, z1 - 0.1 - j * 0.03, 8).map((z, i) => [x, y - 0.03 * Math.sin((i / 8) * Math.PI), z])), { tint: () => [0.6, 0.5, 0.5] });
}
/** One of the two leaves of the door, hung from 0, 0, 0 at the foot of its hinge: skin stretched over a rim of bone, and lit from inside like the windows. */
function leaf(side) {
  const b = new Batch(), { z0, z1, a0, a1 } = DOOR, mid = (z0 + z1) / 2, hinge = side < 0 ? z0 : z1, P = (a, z) => { const { y, w, h } = HULL(z), c = Math.cos(a), q = Math.sin(a), out = 1.015 + 0.03 * Math.sin(((z - z0) / (z1 - z0)) * Math.PI); return [-(Math.abs(q) ** 0.72) * w * out + HINGE, y - Math.sign(c) * Math.abs(c) ** 0.72 * h, z - hinge]; }, as = range(a1, a0, 18), za = side < 0 ? z0 : mid + 0.004, zb = side < 0 ? mid - 0.004 : z1;
  b.sheet('caul', as.map((a) => range(za, zb, 8).map((z) => P(a, z))), { uv: (i, j) => [side < 0 ? i / 16 : 0.5 + i / 16, j / 18] }); b.pipe('bone', [...as.map((a) => P(a, za)), ...as.slice().reverse().map((a) => P(a, zb)), P(a1, za)], 0.035, [1, 1, 1], 7);
  for (const k of [0.3, 0.55, 0.8]) { const a = a1 + (a0 - a1) * k; b.pipe('bone', range(hinge, side < 0 ? zb : za, 8).map((z) => P(a + 0.12 * Math.sin((z - hinge) * 2), z)), (t) => 0.035 * (1 - 0.7 * t), [1, 1, 1], 6); } return b;
}
const HINGE = 1.2;

/** A carriage; `last` has the tail, and `door` the door. */
function carriage(n, last, door = false) {
  const b = new Batch(), fine = new Batch(), top = (z) => { const s = HULL(z); return s.y + s.h; }; body(b, -7.3, 7.3, HULL, BAY / 2, 0.1, 30, door ? DOOR : null); if (door) cabin(b, fine); backbone(b, fine, range(-7, 6.7, 28), top, (z) => 0.34 + 0.14 * Math.sin(z * 2 + n));
  for (const z of range(-4 * BAY, 4 * BAY, 8)) for (const s of [-1, 1]) { bone(b, [[s * 0.05, 3.44, z], [s * 0.9, 3.36, z + 0.03], [s * 1.4, 2.7, z + 0.05], [s * 1.42, 1.7, z], [s * 1.15, 0.95, z - 0.1], [s * 0.5, 0.86, z - 0.12]], 0.095, 0.05, 6, [1, 1, 1], 9); fine.pipe('bone', curve([[s * 1.42, 1.65, z], [s * 1.52, 1.3, z - 0.12], [s * 1.44, 0.75, z - 0.3]], 10), (t) => 0.06 * (1 - t) + 0.006, [1, 1, 1], 6); }
  // the skin between the ribs is thin enough to see a light through, and whoever is in there has come to it
  for (const z of BAYS) for (const s of [-1, 1]) { if (door && shut(z, s)) continue; const N = 14, Q = 12; b.sheet('caul', range(-1, 1, Q).map((v) => range(-1, 1, N).map((q) => { const u = -s * q * Math.sqrt(1 - 0.75 * v * v), out = Math.max(0, 1 - u * u) * (1 - v * v); return [s * (1.17 + 0.17 * out ** 0.5), 2.3 + v * 0.66, z + u * 0.63]; })), { uv: (i, j) => [i / N, j / Q] }); }
  for (const [z, s, y, k, cry] of crowd(n, door)) { const f = face(cry, 20, 26, z * 3), dark = hollow(cry * 0.9)(20, 26), lean = 0.25 * Math.sin(z * 5); b.sheet('caught', f.map((row) => row.map(([x, h, d]) => [s * (1.255 + d * 0.62 * k), y + h * 0.62 * k + x * lean * 0.5, z - s * x * k * 0.72 + h * lean * 0.3])), { tint: dark, uv: (i, j) => [i / 20, j / 26] }); for (const h of cry > 0.5 ? [-1, 1] : []) { const hz = z + h * 0.4 * k, hy = y - 0.2 - 0.12 * noise(z, h); if (Math.abs(((hz / BAY + 40) % 1) - 0.5) > 0.4) continue; for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.3 + h * 0.2, l = i === 0 || i === 4 ? 0.13 : 0.19; fine.pipe('caught', [[s * 1.28, hy, hz], [s * 1.375, hy + Math.cos(a) * 0.09, hz + Math.sin(a) * 0.09], [s * 1.36, hy + Math.cos(a) * l, hz + Math.sin(a) * l]], (t) => 0.026 - 0.012 * t, [0.9, 0.82, 0.75], 6); } } }
  for (const e of [-1, 1]) { const { y, w, h } = HULL(7.3); const rows = [[1, 0], [0.8, 0.14], [0.45, 0.2], [0.14, 0.06], [0.02, -0.1]].map(([k, out]) => range(0, TAU, 30).map((a) => { const c = Math.cos(a), q = Math.sin(a); return [Math.sign(q) * Math.abs(q) ** 0.72 * w * 0.9 * k * (1 + 0.04 * Math.sin(a * 15)), y - Math.sign(c) * Math.abs(c) ** 0.72 * h * 0.93 * k, e * (7.29 + out)]; })); b.sheet('hide', e > 0 ? rows : rows.map((q) => q.slice().reverse()), { round: true, uv: (i, j) => [i / 10, j * 0.3], tint: (i, j) => [1, 0.8, 0.75].map((c) => c * (1 - 0.18 * j)) }); }
  // hoses along the belly, and cords from one part to the next
  for (const s of [-1, 1]) { hose(b, range(-7, 7, 9).map((z, i) => [s * (0.98 + 0.05 * (i % 2)), 0.92 - 0.1 * (i % 2), z]), 0.085, 150); hose(fine, range(-7, 7, 7).map((z, i) => [s * 0.62, 0.7 - 0.12 * (i % 2), z]), 0.06, 130); for (const [x, y] of [[0.55, 1.5], [0.35, 2.6]]) hose(b, [[s * x, y, 7.0], [s * x * 1.1, y - 0.22, 7.45], [s * x, y, 8.0]], 0.085, 22); b.beam('steel', [s * 0.5, 0.78, 7.2], [s * 0.5, 0.78, -7.2], 0.12, 0.2); }
  b.pipe('sinew', curve([[0, 1.0, 7.1], [0, 0.85, 7.6], [0, 1.0, 8.1]], 10), 0.16, [1, 1, 1], 10);
  if (last) { bone(b, [[0, 2.5, -7.1], [0, 2.75, -8], [0.12, 3.5, -8.7], [0.1, 4.4, -8.6], [0, 4.9, -7.9]], 0.36, 0.05, 10, [1, 1, 1], 12); b.pipe('tooth', [[0, 4.85, -7.98], [0, 4.98, -7.6], [0, 4.7, -7.2]], (t) => 0.10 * (1 - t) + 0.004, [0.6, 0.55, 0.5], 8); }
  return { b, fine, axles: [5.5, 4.0, -4.0, -5.5].map((z) => [z, r, 9]) };
}

/** Cords and tendons lying side by side, as a height map. The station is grown from the same stuff. */
export const tendons = () => picture(canvas(256, 256, (g) => {
  g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 46; i++) { const x = noise(i, 1) * 256, w = 5 + 13 * noise(i, 3), a = 60 * (noise(i, 4) - 0.5), v = noise(i, 2) > 0.4; for (const [k, l] of [[1, 0.16], [0.6, 0.2], [0.25, 0.26]]) { g.strokeStyle = v ? `rgba(255, 255, 255, ${l})` : `rgba(0, 0, 0, ${l * 1.3})`; g.lineWidth = w * k; for (const d of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + d, -10); g.bezierCurveTo(x + d + a, 80, x + d - a, 170, x + d, 266); g.stroke(); } } }
}), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, colorSpace: THREE.NoColorSpace });

/** Black and white, going one way and then the other. */
const zigzag = () => picture(canvas(128, 128, (g) => { g.fillStyle = '#cfc4ac'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#120e0d'; for (const y of [-64, 0, 64, 128]) { g.beginPath(); for (const [i, x] of [0, 32, 64, 96, 128].entries()) g.lineTo(x, y + (i % 2 ? 32 : 0)); for (const [i, x] of [128, 96, 64, 32, 0].entries()) g.lineTo(x, y + 32 + (i % 2 ? 32 : 0)); g.closePath(); g.fill(); } }), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });

/** What it is made of. `treat` prepares each material for where it will be seen. */
export function hides(treat) {
  const rep = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }, std = (o) => treat(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }));
  const cords = tendons();
  const veins = picture(canvas(256, 256, (g) => { const c = g.createRadialGradient(128, 128, 10, 128, 128, 150); c.addColorStop(0, '#ffb060'); c.addColorStop(0.5, '#b04018'); c.addColorStop(1, '#1c0503'); g.fillStyle = c; g.fillRect(0, 0, 256, 256); const branch = (x, y, a, w, k) => { if (w < 0.7) return; g.strokeStyle = `rgba(50, 4, 6, ${0.5 + 0.1 * w})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 6; i++) { a += (noise(k, i) - 0.5) * 0.9; x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y); } g.stroke(); branch(x, y, a + 0.5, w * 0.68, k + 7.3); branch(x, y, a - 0.55, w * 0.62, k + 3.1); }; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; branch(128 + Math.cos(a) * 140, 128 + Math.sin(a) * 140, a + Math.PI, 6, i * 11); } }));
  return {
    hide: std({ color: 0x2b2624, bumpMap: cords, bumpScale: 2.2, roughness: 0.34, metalness: 0.4 }), bone: std({ color: 0x8d8272, bumpMap: cords, bumpScale: 1.5, roughness: 0.36, metalness: 0.25 }), sinew: std({ color: 0x3a302d, roughness: 0.28, metalness: 0.4 }), steel: std({ color: 0x4c4a4c, roughness: 0.3, metalness: 0.85 }),
    gum: std({ color: 0x7c2622, roughness: 0.16, side: THREE.DoubleSide, emissive: 0x3a0604, emissiveIntensity: 0.6 }), tooth: std({ color: 0xe9dcc0, roughness: 0.22 }), pale: std({ color: 0xb9b0a6, roughness: 0.34, side: THREE.DoubleSide, bumpMap: cords, bumpScale: 0.8 }), caught: std({ color: 0xc9a08a, roughness: 0.24, side: THREE.DoubleSide, emissive: 0x4a1408, emissiveIntensity: 0.4 }),
    caul: std({ color: 0x50201a, roughness: 0.18, side: THREE.DoubleSide, emissiveMap: veins, emissive: 0xffffff, emissiveIntensity: 0.6 }), plush: std({ color: 0x4a0808, bumpMap: cords, bumpScale: 3, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x3a0503, emissiveIntensity: 0.3 }), velvet: std({ color: 0x5a0a0b, roughness: 0.75, emissive: 0x2a0202, emissiveIntensity: 0.5 }), floor: std({ map: zigzag(), roughness: 0.35, emissive: 0x140806, emissiveIntensity: 0.6 }), lamp: std({ color: 0x201008, emissive: 0xffa850, emissiveIntensity: 1.8 }),
    fire: std({ color: 0x200400, emissive: 0xff2c06, emissiveIntensity: 1.7, side: THREE.DoubleSide }), eye: std({ color: 0x100804, emissive: 0xffc070, emissiveIntensity: 6 }),
  };
}

/** One leg, walking beside the wheels: it hangs from 0, 0, 0. */
function leg(s, long) { const b = new Batch(); bone(b, [[0, 0, 0], [s * 0.5, 0.42, 0.05], [s * 0.72, -0.35, 0.22]], 0.10, 0.075, 2); bone(b, [[s * 0.72, -0.35, 0.22], [s * 0.7, -0.95, -0.06], [s * 0.6, -long, 0.16]], 0.085, 0.012, 2); return b; }

/**
 * `{ cars, mats, move(at, t), door(k) }`: the engine and its two carriages, each { o, back, fine }: a group, how far its middle is behind the
 * front of the train, and what may be left out from far away. `move`: turn the wheels for `at` metres gone, and let it breathe. `only`: just the engine.
 */
export function creature({ treat = (m) => m, only = false } = {}) {
  const mats = hides(treat), moving = [], make = ({ b, fine, axles }, back, legs = []) => {
    const o = new THREE.Group(), detail = fine.build(mats, { castShadow: false }); detail.name = 'detail'; o.add(b.build(mats, { castShadow: false }), detail);
    for (const [z, R_, spokes] of axles) { const w = new Batch(), a = new THREE.Group(); for (const s of [-0.72, 0.72]) wheel(w, s, 0, R_, spokes); w.pipe('steel', [[-0.7, 0, 0], [0.7, 0, 0]], 0.06); a.add(w.build(mats, { castShadow: false })); a.position.set(0, R_, z); a.name = `axle${z}`; o.add(a); moving.push((at) => { a.rotation.x = at / R_; }); }
    for (const [i, [s, y, z, long]] of legs.entries()) { const l = new THREE.Group(); l.add(leg(s, long).build(mats, { castShadow: false })); l.position.set(s * 0.72, y, z); l.name = `leg${s > 0 ? 'L' : 'R'}${z}`; o.add(l); moving.push((at) => { const a = at / R * 0.5 + i * 2.1; l.rotation.set(0.2 * Math.sin(a), 0, s * 0.1 * Math.max(0, Math.cos(a))); }); }
    return { o, back, fine: detail };
  };
  const front = make(engine(), 4.65, [-1, 1].flatMap((s) => [2.5, 1.0, -0.6, -2.3].map((z) => [s, 1.85, z, 1.72])));
  { // the rods: two thigh bones, driven round by the wheels
    for (const s of [-1, 1]) { const w = new Batch(), rod = new THREE.Group(); bone(w, [[0, 0, DRIVERS[0] + 0.1], [0, 0.05, 0.9], [0, 0, DRIVERS[1]], [0, 0.05, -0.8], [0, 0, DRIVERS[2] - 0.1]], 0.085, 0.085, 4); rod.add(w.build(mats, { castShadow: false })); rod.name = `rod${s > 0 ? 'L' : 'R'}`; front.o.add(rod); moving.push((at) => { const a = at / R + (s > 0 ? 0 : Math.PI / 2); rod.position.set(s * 0.9, R + 0.305 * Math.cos(a), 0.305 * Math.sin(a)); }); } }
  const cars = only ? [front] : [front, make(carriage(1, false, true), 17.2), make(carriage(2, true), 32.7)];
  const leaves = only ? [] : [-1, 1].map((side) => { const l = new THREE.Group(); l.add(leaf(side).build(mats, { castShadow: false })); l.name = `door${side < 0 ? 'A' : 'B'}`; l.position.set(-HINGE, 0, side < 0 ? DOOR.z0 : DOOR.z1); cars[1].o.add(l); return l; });
  ['engine', 'carriage-1', 'carriage-2'].forEach((n, i) => { if (cars[i]) cars[i].o.name = n; });
  return { cars, mats, /** How far the door of the first carriage is open, 0 to 1. */ door(k) { leaves.forEach((l, i) => { l.rotation.y = (i ? 1 : -1) * 1.75 * k; }); }, move(at, t) { for (const m of moving) m(at); const breath = 0.5 + 0.5 * Math.sin(t * 1.7); mats.caul.emissiveIntensity = 0.35 + 0.5 * breath; mats.gum.emissiveIntensity = 0.4 + 0.6 * breath; mats.fire.emissiveIntensity = 1.6 + 1.1 * breath + 0.4 * Math.sin(t * 13); for (const [i, c] of cars.entries()) c.o.children[0].scale.set(1 + 0.012 * Math.sin(t * 1.7 - i), 1 + 0.008 * Math.sin(t * 1.7 - i), 1); } };
}
