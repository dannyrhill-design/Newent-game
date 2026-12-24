import * as THREE from 'three';
import { rng } from '../world/rng.js';
import { Batch, frameAt } from './batch.js';
import { outline, pointed } from './church.js';
import { picture } from './furnish.js';
import { neon, write } from './pubs.js';

/**
 * The street doors of the places you can go into. Each is made for what is behind it, stands
 * shut so that it can be seen from the street, and opens by itself as you come near.
 *
 * A builder hangs one with `b.door(kind, x, y, z, w, h)`: x is the middle of the opening, y its
 * sill, z how far out the leaf stands. `STYLES[kind]` draws it. A leaf is drawn with its hinge at
 * x = 0, reaching to x = k * w (k is -1 for a leaf hung on the right), and +z faces the street.
 */
const TAU = Math.PI * 2, mul = (c, k) => c.map((v) => v * k), IRON = [0.75, 0.75, 0.78], BRASS = [0.86, 0.6, 0.24];
const ring = (b, mat, x, y, z, r, thick, tint, n = 28) => b.pipe(mat, Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }), thick, tint, 8);
const disc = (b, mat, x, y, z, r, tint, n = 28) => { for (let i = 0; i < n; i++) { const p = (k) => { const a = (k / n) * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }; b.tri(mat, [x, y, z], p(i), p(i + 1), tint); } };
const stud = (b, mat, x, y, z, s, tint) => b.box(mat, x, y, z, s, s, s * 0.8, [0, 0, 0.785], tint, 0.6);
/** An iron ring to pull, hanging from a plate. */
const pull = (b, x, y, z, r = 0.075) => { b.box('iron', x, y + r, z, 0.09, 0.15, 0.014, [0, 0, 0.785], IRON); b.box('iron', x, y + r, z + 0.02, 0.03, 0.04, 0.04, null, IRON); ring(b, 'iron', x, y, z + 0.035, r, 0.011, IRON, 18); };

/** Upright boards under a pointed head. `top(u)` is how high the door is at u metres from the hinge. */
function boards(b, k, w, top, r, mat, tint, n, thick = 0.06) {
  for (let i = 0; i < n; i++) {
    const g = 0.0015, u0 = (w * i) / n + g, u1 = (w * (i + 1)) / n - g, c = mul(tint, r.range(0.78, 1.15)), z = thick / 2 + r.range(-0.004, 0.004), m = (u0 + u1) / 2;
    if (n > 1 && i) b.box('void', k * u0, top(u0) / 2, 0, 0.012, top(u0) - 0.02, thick * 0.8);
    const line = [[k * u0, top(u0)], [k * m, top(m)], [k * u1, top(u1)]]; if (k < 0) line.reverse();
    for (const s of [1, -1]) for (let j = 1; j < 3; j++) { const [a, c2] = [line[j - 1], line[j]], q = [[a[0], 0.02, s * z], [c2[0], 0.02, s * z], [c2[0], c2[1], s * z], [a[0], a[1], s * z]], uv = [[i * 0.31 + a[0], 0], [i * 0.31 + c2[0], 0], [i * 0.31 + c2[0], c2[1]], [i * 0.31 + a[0], a[1]]].map(([x, y]) => [y, x]); s > 0 ? b.quad(mat, ...q, uv, c) : b.quad(mat, q[1], q[0], q[3], q[2], [uv[1], uv[0], uv[3], uv[2]], c); }
  }
  for (const u of [0.003, w - 0.003]) b.box(mat, k * u, top(u) / 2, 0, 0.006, top(u) - 0.02, thick, null, mul(tint, 0.6));
}
/** How high a leaf of a pointed doorway is, given the whole opening. */
const pointedTop = (w, h) => { const p = outline(0, 0, w, h, 12).slice(1, 15); return (u) => { const x = u - w / 2; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const t = (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * Math.max(0, t) - 0.03; } return h - 0.03; }; };
/** A long iron strap with curls branching from it, as a church smith made them. */
function strap(b, k, y, len, z, curls = true) {
  b.beam('iron', [0, y, z], [k * len, y, z], 0.055, 0.014, IRON); b.tube('iron', k * 0.012, y - 0.07, z, 0.022, 0.022, 0.14, 8, IRON);
  if (!curls) { b.box('iron', k * (len + 0.02), y, z, 0.09, 0.09, 0.014, [0, 0, 0.785], IRON); return; }
  for (const u of [0.34, 0.68, 1]) for (const e of [-1, 1]) b.pipe('iron', Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = t * 4.6, q = (0.15 - 0.1 * t) * (u === 1 ? 1.15 : 1); return [k * (len * u - 0.14 + Math.sin(a) * q + 0.1 * t), y + e * (0.155 - Math.cos(a) * q), z]; }), (t) => 0.014 - 0.006 * t, IRON, 6);
}
/** A panel standing proud of the leaf, front and back. */
const both = (b, mat, x, y, w, h, z, t, tint) => { for (const s of [-1, 1]) b.box(mat, x, y, s * z, w, h, t, null, tint); };

const STYLES = {
  /** The Black Dog, about 1500: wide oak boards, forged straps, a spyhole with firelight behind it, and the dog himself to knock with. */
  tavern: { z: 0.12, leaf(b, k, w, h) {
    const r = rng(1500), OAK = [0.42, 0.29, 0.19]; boards(b, k, w, () => h - 0.01, r, 'darkwood', OAK, 4, 0.075);
    for (const y of [0.3, 1.12, h - 0.2]) { strap(b, k, y, w * 0.8, 0.05, false); for (let u = 0.12; u < w * 0.78; u += 0.15) stud(b, 'iron', k * u, y, 0.064, 0.03, IRON); }
    for (let i = 0; i < 4; i++) for (const y of [0.12, 0.5, 0.7, 0.9, 1.32, 1.48]) for (const e of [0.25, 0.75]) if (!r.chance(0.06) && !(y > 1.2 && i > 0 && i < 3)) stud(b, 'iron', (k * w * (i + e)) / 4, y, 0.045, 0.026, IRON);
    const x = k * w * 0.5; b.box('neon', x, 1.62, 0.042, 0.2, 0.17, 0.006, null, [1.5, 0.52, 0.13]); for (const e of [-1, 1]) { b.box('iron', x + e * 0.12, 1.62, 0.055, 0.04, 0.25, 0.035, null, IRON); b.box('iron', x, 1.62 + e * 0.105, 0.055, 0.28, 0.04, 0.035, null, IRON); } for (const e of [-0.05, 0, 0.05]) b.box('iron', x + e, 1.62, 0.06, 0.014, 0.2, 0.014, null, IRON);
    // the dog's head, a ring in his teeth
    b.box('iron', x, 1.36, 0.047, 0.17, 0.24, 0.02, null, IRON, 0.8); b.box('iron', x, 1.39, 0.09, 0.115, 0.125, 0.09, [0.15, 0, 0], IRON, 0.85); b.box('iron', x, 1.35, 0.145, 0.062, 0.06, 0.1, [0.2, 0, 0], IRON); b.box('iron', x, 1.372, 0.196, 0.034, 0.024, 0.02, null, [0.3, 0.3, 0.3]);
    for (const e of [-1, 1]) { b.box('iron', x + e * 0.064, 1.45, 0.08, 0.036, 0.1, 0.022, [0, 0, -e * 0.4], IRON, 0.25); b.box('neon', x + e * 0.03, 1.408, 0.137, 0.011, 0.009, 0.006, null, [2.2, 0.8, 0.12]); } ring(b, 'iron', x, 1.245, 0.14, 0.082, 0.011, IRON, 20);
    pull(b, k * (w - 0.13), 0.98, 0.05);
  }, still(b, w, h) { // a frame of rough oak, its head cut to a low point
    const OAK = [0.36, 0.25, 0.17]; for (const e of [-1, 1]) { b.box('darkwood', e * (w / 2 + 0.07), h / 2, 0.16, 0.2, h + 0.1, 0.16, [0, 0, e * 0.008], OAK); for (const y of [0.25, 1.1, 1.85]) stud(b, 'iron', e * (w / 2 + 0.07), y, 0.25, 0.04, IRON); }
    b.box('darkwood', 0, h + 0.09, 0.17, w + 0.5, 0.24, 0.18, [0, 0, 0.012], OAK); for (const e of [-1, 1]) b.beam('darkwood', [e * (w / 2 + 0.02), h - 0.2, 0.15], [e * 0.06, h - 0.02, 0.15], 0.1, 0.12, OAK);
  } },

  /** The Red Lion, a gastropub of today: thin black steel and glass over a red lacquered panel, and a long brass handle. */
  gastro: { z: 0.04, leaf(b, k, w, h) {
    const S = [0.03, 0.03, 0.034], x = (k * w) / 2, low = 0.62; for (const u of [0.035, w - 0.035]) b.box('paint', k * u, h / 2, 0, 0.07, h, 0.05, null, S); for (const y of [0.04, low, 1.5, h - 0.04]) b.box('paint', x, y, 0, w, y === 1.5 ? 0.028 : 0.075, 0.05, null, S); b.box('paint', x, (low + h) / 2, 0, 0.026, h - low, 0.045, null, S);
    b.quad('leaded', [x - w / 2 + 0.06, low, 0], [x + w / 2 - 0.06, low, 0], [x + w / 2 - 0.06, h - 0.06, 0], [x - w / 2 + 0.06, h - 0.06, 0], undefined, [0.9, 0.9, 0.9]); both(b, 'gloss', x, 0.33, w - 0.14, 0.5, 0.004, 0.03, [0.26, 0.008, 0.012]); both(b, 'brass', x, 0.11, w - 0.16, 0.1, 0.014, 0.014, BRASS);
    picture(b, 'menu', x, 1.12, 0.36, 0.5, 0.03, S);
    for (const s of [-1, 1]) { b.pipe('brass', [[k * (w - 0.12), 0.72, s * 0.085], [k * (w - 0.12), 1.82, s * 0.085]], 0.016, BRASS, 10); for (const y of [0.84, 1.7]) b.beam('brass', [k * (w - 0.12), y, s * 0.02], [k * (w - 0.12), y, s * 0.085], 0.018, 0.018, BRASS); }
  }, still(b, w, h) {
    const S = [0.03, 0.03, 0.034]; for (const e of [-1, 1]) b.box('paint', e * (w / 2 + 0.02), h / 2, 0.02, 0.06, h + 0.04, 0.12, null, S); b.box('paint', 0, h + 0.01, 0.02, w + 0.1, 0.06, 0.12, null, S);
    for (const e of [-1, 1]) { const x = e * (w / 2 + 0.3); b.box('paint', x, 0.16, 0.3, 0.3, 0.46, 0.3, null, [0.06, 0.06, 0.065], 1.08); b.tube('darkwood', x, 0.36, 0.3, 0.018, 0.016, 0.5, 7, [0.4, 0.3, 0.2]); b.sheet('paint', Array.from({ length: 13 }, (_, j) => { const v = (j / 12) * Math.PI; return Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * TAU, q = 0.17 + 0.014 * Math.sin(a * 5 + j * 2.4) + 0.012 * Math.sin(a * 9 - j * 3.1); return [x + Math.cos(a) * Math.sin(v) * q, 0.98 - Math.cos(v) * q, 0.3 - Math.sin(a) * Math.sin(v) * q]; }); }), { tint: (i, j) => ((i * 7 + j * 3) % 5 < 2 ? [0.035, 0.085, 0.035] : [0.06, 0.13, 0.05]), round: true }); } // clipped bay in black tubs
  } },

  /** The George, the roadhouse: buttoned oxblood leather, a brass porthole, red neon round the frame. */
  roadhouse: { z: 0.06, leaf(b, k, w, h) {
    const x = (k * w) / 2, RED = [0.17, 0.012, 0.018], y0 = 0.3, y1 = h - 0.09, W = w - 0.14, py = 1.52, R = 0.17, nx = 48, ny = 80, cell = 0.17;
    b.box('paint', x, h / 2, 0, w, h - 0.01, 0.045, null, [0.07, 0.014, 0.016]);
    for (const s of [1, -1]) b.sheet('gloss', Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => { const u = (i / nx - 0.5) * W, v = (y1 - y0) * (j / ny), a = ((u + v) / cell) * Math.PI, c = ((u - v) / cell) * Math.PI, puff = Math.sqrt(Math.abs(Math.sin(a) * Math.sin(c))), edge = Math.min(1, (W / 2 - Math.abs(u)) / 0.05, v / 0.05, (y1 - y0 - v) / 0.05), hole = Math.hypot(u, v + y0 - py) < R ? 0 : 1; return [x + s * u, y0 + v, s * (0.024 + 0.034 * puff * Math.max(0, edge) * hole)]; })), { tint: () => RED });
    for (let p = -8; p <= 24; p++) for (let q = -24; q <= 8; q++) { const u = ((p + q) * cell) / 2, v = ((p - q) * cell) / 2; if (Math.abs(u) < W / 2 - 0.04 && v > 0.05 && v < y1 - y0 - 0.05 && Math.hypot(u, v + y0 - py) > R + 0.03) for (const s of [-1, 1]) stud(b, 'brass', x + u, y0 + v, s * 0.03, 0.017, BRASS); }
    for (const s of [-1, 1]) { ring(b, 'brass', x, py, s * 0.05, R, 0.022, BRASS, 36); for (let i = 0; i < 8; i++) stud(b, 'brass', x + Math.cos((i * TAU) / 8) * R, py + Math.sin((i * TAU) / 8) * R, s * 0.072, 0.014, mul(BRASS, 0.6)); disc(b, 'neon', x, py, s * 0.034, R - 0.01, [0.42, 0.02, 0.06]); neon(b, [[x - 0.07, py - 0.09, s * 0.04], [x + 0.02, py, s * 0.04], [x - 0.05, py + 0.1, s * 0.04]], [5, 0.4, 0.6], 0.014); }
    both(b, 'brass', x, 0.16, w - 0.12, 0.22, 0.024, 0.01, mul(BRASS, 0.75)); both(b, 'brass', k * (w - 0.14), 1.1, 0.085, 0.3, 0.06, 0.01, BRASS);
  }, still(b, w, h) {
    const x = w / 2 + 0.09, y = h + 0.045; for (const [off, c] of [[0, [5.5, 0.35, 0.5]], [0.05, [1.4, 0.5, 4.2]]]) neon(b, [[-x - off, 0.02, 0.05], [-x - off, y + off, 0.05], [x + off, y + off, 0.05], [x + off, 0.02, 0.05]], c, 0.018);
  } },
  /** The word over the George's coach arch that says which way the door is. */
  arrow: { still(b) { b.box('paint', 0.1, 0.15, -0.03, 1.36, 0.42, 0.03, null, [0.02, 0.012, 0.015]); write(b, 'BAR', 0.28, 0.03, 0.02, 0.26, [5.5, 0.35, 0.5]); neon(b, [[-0.06, 0.16, 0.02], [-0.46, 0.16, 0.02]], [1.4, 0.5, 4.2], 0.02); neon(b, [[-0.34, 0.27, 0.02], [-0.47, 0.16, 0.02], [-0.34, 0.05, 0.02]], [1.4, 0.5, 4.2], 0.02); for (const e of [-0.4, 0.6]) b.beam('iron', [e, 0.36, -0.03], [e, 0.62, -0.03], 0.014, 0.014, IRON); } },

  /** St Mary's: a pair of great oak leaves under the pointed arch, with scrolled ironwork. */
  church: { z: 0, pair: true, leaf(b, k, w, h, whole) {
    const top = pointedTop(whole, h), OAK = [0.4, 0.31, 0.22], r = rng(1350 + k); boards(b, k, w - 0.006, top, r, 'darkwood', OAK, 5, 0.08);
    for (const y of [0.55, 1.6, h * 0.62]) strap(b, k, y, w * 0.74, 0.052); for (let i = 0; i < 5; i++) for (let y = 0.2; y < top((w * (i + 0.5)) / 5) - 0.1; y += 0.22) if (Math.min(...[0.55, 1.6, h * 0.62].map((s) => Math.abs(y - s))) > 0.09) stud(b, 'iron', (k * w * (i + 0.5)) / 5, y, 0.046, 0.026, IRON);
    pull(b, k * (w - 0.14), 1.12, 0.045, 0.085); b.box('darkwood', k * (w - 0.02), top(w - 0.03) / 2, 0.05, 0.05, top(w - 0.03) - 0.05, 0.03, null, mul(OAK, 0.8));
  } },

  /** Chamber 22, a night venue in a chapel: black lacquer, green light through long slots, a brass 2 on each leaf. */
  chamber: { z: 0, pair: true, leaf(b, k, w, h, whole) {
    const top = pointedTop(whole, h); boards(b, k, w - 0.006, top, rng(22), 'gloss', [0.022, 0.024, 0.026], 1, 0.06); const n = 5;
    for (let i = 0; i < n; i++) { const u = 0.13 + (i * (w - 0.3)) / (n - 1), y0 = 0.32, y1 = top(u) - 0.24 - 0.05 * (i % 2), gap = [1.24, 1.86], x = k * u; for (const [a, c] of [[y0, gap[0]], [gap[1], y1]]) if (c > a + 0.1) { both(b, 'neon', x, (a + c) / 2, 0.026, c - a, 0.03, 0.006, [0.08, 0.95, 0.34]); for (const e of [-1, 1]) both(b, 'brass', x + e * 0.021, (a + c) / 2, 0.009, c - a + 0.02, 0.034, 0.012, mul(BRASS, 0.7)); } }
    const x = (k * w) / 2, two = [...Array.from({ length: 12 }, (_, i) => { const a = Math.PI * (1.02 - i * 0.115); return [x + Math.cos(a) * 0.125, 1.64 + Math.sin(a) * 0.125, 0.05]; }), [x - 0.13, 1.35, 0.05], [x + 0.15, 1.35, 0.05]]; b.pipe('brass', two, 0.02, BRASS, 8);
    for (const s of [-1, 1]) { b.pipe('brass', [[k * (w - 0.055), 0.95, s * 0.09], [k * (w - 0.055), 2.15, s * 0.09]], 0.015, BRASS, 10); for (const y of [1.05, 2.05]) b.beam('brass', [k * (w - 0.055), y, 0], [k * (w - 0.055), y, s * 0.09], 0.016, 0.016, BRASS); } both(b, 'brass', x, 0.12, w - 0.1, 0.16, 0.031, 0.008, mul(BRASS, 0.6));
  } },

  /** The library: a bookcase that opens in the middle. */
  library: { z: 0.02, pair: true, leaf(b, k, w, h) {
    const r = rng(812 + k), OAK = [0.62, 0.42, 0.26], x = (k * w) / 2, D = 0.17, rows = 6, foot = 0.16, gap = (h - foot - 0.07) / rows; w -= 0.008;
    b.box('wood', x, h / 2, -D / 2, w, h - 0.01, 0.03, null, mul(OAK, 0.6)); for (const u of [0.022, w - 0.022]) b.box('wood', k * u, h / 2, 0, 0.044, h - 0.01, D, null, OAK); b.box('wood', x, foot / 2, 0, w, foot, D + 0.012, null, OAK); b.box('wood', x, h - 0.045, 0.004, w, 0.08, D + 0.02, null, OAK);
    const CLOTH = [[0.34, 0.05, 0.05], [0.06, 0.13, 0.08], [0.06, 0.08, 0.2], [0.3, 0.2, 0.09], [0.12, 0.07, 0.05], [0.36, 0.3, 0.2], [0.2, 0.06, 0.14], [0.05, 0.16, 0.17]];
    for (let j = 0; j < rows; j++) { const y = foot + j * gap; if (j) b.box('wood', x, y - 0.012, 0, w - 0.06, 0.024, D - 0.01, null, OAK);
      for (let u = 0.05; u < w - 0.075;) { const t = r.range(0.022, 0.058), tall = Math.min(gap - 0.045, r.range(0.2, 0.31)), c = mul(r.pick(CLOTH), r.range(0.7, 1.3)), lean = r.chance(0.07) ? r.range(-0.14, 0.14) : 0, bx = k * (u + t / 2), z = r.range(-0.012, 0.012); if (r.chance(0.035)) { u += 0.06; continue; }
        b.box('paint', bx, y + tall / 2 + 0.002, z, t * 0.95, tall, D * 0.78, [0, 0, lean], c); if (!lean && t > 0.03) { for (const v of r.chance(0.6) ? [0.16, 0.82] : [0.7]) b.box('brass', bx, y + tall * v, z + D * 0.39, t * 0.93, 0.007, 0.004, null, BRASS); if (r.chance(0.4)) b.box('paint', bx, y + tall * 0.6, z + D * 0.39, t * 0.8, tall * 0.16, 0.003, null, [0.6, 0.55, 0.42]); } u += t + 0.001; } }
    b.pipe('brass', [[k * (w - 0.022), 0.96, D / 2], [k * (w - 0.022), 0.98, D / 2 + 0.05], [k * (w - 0.022), 1.2, D / 2 + 0.05], [k * (w - 0.022), 1.22, D / 2]], 0.011, BRASS, 8);
  }, still(b, w, h) { b.box('wood', 0, h - 0.015, 0.08, w + 0.24, 0.13, 0.26, null, [0.6, 0.41, 0.25]); b.box('wood', 0, h + 0.065, 0.09, w + 0.32, 0.05, 0.32, null, [0.66, 0.45, 0.28]); for (const e of [-1, 1]) b.box('wood', e * (w / 2 + 0.045), h / 2, 0.08, 0.09, h, 0.2, null, [0.6, 0.41, 0.25]); } },

  /** The surgery: frosted sliding glass with a green cross that parts down the middle. */
  surgery: { z: 0, pair: true, slide: 0.53, leaf(b, k, w, h) {
    const x = (k * w) / 2, AL = [1.5, 1.52, 1.55]; for (const u of [0.03, w - 0.03]) b.box('metal', k * u, h / 2, 0, 0.06, h - 0.01, 0.045, null, AL); for (const y of [0.06, h - 0.05]) b.box('metal', x, y, 0, w, y < 1 ? 0.12 : 0.09, 0.045, null, AL);
    b.quad('leaded', [x - w / 2 + 0.05, 0.1, 0], [x + w / 2 - 0.05, 0.1, 0], [x + w / 2 - 0.05, h - 0.08, 0], [x - w / 2 + 0.05, h - 0.08, 0]); const F = [0.62, 0.72, 0.74], G = [0.03, 0.42, 0.2]; both(b, 'paint', x, 1.35, w - 0.1, 1.04, 0.004, 0.004, F);
    const X = (a, c) => [k * (w - (a + c) / 2), c - a], [m0, w0] = X(0, 0.11), [m1, w1] = X(0.11, 0.33); both(b, 'paint', m0, 1.35, w0, 0.66, 0.03, 0.012, G); both(b, 'paint', m1, 1.35, w1, 0.22, 0.012, 0.012, G);
    both(b, 'paint', x, 0.5, w - 0.12, 0.05, 0.006, 0.006, [0.02, 0.16, 0.42]);
  }, still(b, w, h) { b.box('metal', 0, h + 0.02, 0.02, w + 0.1, 0.16, 0.16, null, [1.5, 1.52, 1.55]); b.box('paint', 0, h + 0.02, 0.105, 0.16, 0.06, 0.02, null, [0.03, 0.03, 0.03]); b.box('neon', 0.04, h + 0.02, 0.118, 0.018, 0.018, 0.004, null, [0.2, 4, 0.9]); } },

  /** The Circle Club: bottle green, and everything on it is a circle. */
  club: { z: 0, leaf(b, k, w, h) {
    const x = (k * w) / 2, G = [0.012, 0.05, 0.026], y = 1.36, R = 0.35; b.box('gloss', x, h / 2, 0, w - 0.01, h - 0.01, 0.055, null, G);
    for (const s of [-1, 1]) { disc(b, 'neon', x, y, s * 0.0295, R, [0.2, 0.08, 0.02], 40); for (const [q, t] of [[R, 0.03], [R * 0.66, 0.012], [R * 0.33, 0.012]]) ring(b, 'brass', x, y, s * 0.034, q, t, BRASS, 44); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, e = i % 2 ? 0.66 : 0.33; b.beam('brass', [x + Math.cos(a) * R * e, y + Math.sin(a) * R * e, s * 0.034], [x + Math.cos(a) * R, y + Math.sin(a) * R, s * 0.034], 0.012, 0.012, BRASS); }
      for (const [u, v, q] of [[0, 0.5, 0.26], [0, 0.5, 0.17], [0, 0.5, 0.08]]) ring(b, 'gloss', x + u, v, s * 0.028, q, 0.02, mul(G, 1.9), 36); for (const e of [-1, 1]) for (const v of [0.16, 0.84, 1.88]) ring(b, 'brass', x + e * (w / 2 - 0.13), v, s * 0.03, 0.055, 0.008, BRASS, 20); }
    for (const s of [-1, 1]) b.sheet('brass', Array.from({ length: 9 }, (_, j) => { const v = (j / 8) * Math.PI; return Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return [k * (w - 0.1) + Math.cos(a) * Math.sin(v) * 0.036, 1 - Math.cos(v) * 0.036, s * 0.075 - Math.sin(a) * Math.sin(v) * 0.036]; }); }), { tint: () => BRASS, round: true });
  } },

  /** The Market House, 1668: carved and panelled oak with a great iron lock. */
  market: { z: 0, leaf(b, k, w, h) {
    const OAK = [0.6, 0.41, 0.27], x = (k * w) / 2; b.box('darkwood', x, h / 2, 0, w - 0.01, h - 0.01, 0.045, null, mul(OAK, 0.6)); const xs = [0.055, w / 2, w - 0.055], ys = [0.09, 0.68, 1.3, h - 0.06];
    for (const s of [-1, 1]) { for (const u of xs) b.box('wood', k * u, h / 2, s * 0.03, 0.1, h - 0.01, 0.024, null, OAK); for (const y of ys) b.box('wood', x, y, s * 0.032, w - 0.01, y < 0.1 ? 0.17 : 0.11, 0.024, null, OAK);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const u = k * (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2 + (j ? 0 : 0.02), q = (xs[i + 1] - xs[i]) / 2 - 0.08, t = (ys[j + 1] - ys[j]) / 2 - 0.09;
        if (j < 2) { b.box('wood', u, y, s * 0.028, q * 1.24, q * 1.24, 0.03, [0, 0, 0.785], mul(OAK, 1.25), 0.98); b.box('wood', u, y, s * 0.045, q * 0.6, q * 0.6, 0.02, [0, 0, 0.785], OAK); } else { // little arches along the top, a flower in each
          for (const [a, c] of [[q, 0.026], [q * 0.72, 0.014]]) b.pipe('wood', Array.from({ length: 13 }, (_, n) => { const g = (n / 12) * Math.PI; return [u - Math.cos(g) * a, y - 0.02 + Math.sin(g) * a, s * 0.036]; }), c * 0.7, mul(OAK, 1.25), 7); for (const e of [-1, 1]) b.box('wood', u + e * q, y - 0.02 - t * 0.45, s * 0.036, 0.034, t * 0.95, 0.03, null, mul(OAK, 1.25)); for (let n = 0; n < 6; n++) b.box('wood', u + Math.cos((n * TAU) / 6) * 0.036, y - 0.02 + Math.sin((n * TAU) / 6) * 0.036, s * 0.034, 0.036, 0.036, 0.03, [0, 0, (n * TAU) / 6], mul(OAK, 1.3)); } }
      for (const u of xs) for (const y of ys) stud(b, 'iron', k * u, y, s * 0.05, 0.034, IRON); }
    b.box('iron', k * (w - 0.17), 1.02, 0.065, 0.24, 0.17, 0.05, null, IRON); for (const e of [-1, 1]) for (const f of [-1, 1]) stud(b, 'iron', k * (w - 0.17) + e * 0.095, 1.02 + f * 0.06, 0.092, 0.018, [1.2, 1.2, 1.2]); b.box('void', k * (w - 0.17), 1.02, 0.091, 0.018, 0.045, 0.002); pull(b, k * (w - 0.17), 0.82, 0.05, 0.065);
  } },
};

const NEAR = 3.4, FAR = 4.4, WIDE = 1.5; // metres at which a door opens and shuts again; how far it swings

export class StreetDoors {
  /** `hung`: what the builders left in `b.doors`. */
  constructor(hung, mats) {
    this.list = hung.map(({ kind, at, w, h }) => {
      const style = STYLES[kind], group = new THREE.Group(), leaves = []; group.name = `door-${kind}`; group.matrixAutoUpdate = false; group.matrix.copy(at);
      const place = new THREE.Vector3().setFromMatrixPosition(at), door = { kind, group, leaves, place, slide: style.slide || 0, open: 0, wide: false };
      if (style.leaf) for (const k of style.pair ? [1, -1] : [1]) { const b = new Batch(), lw = style.pair ? w / 2 : w; style.leaf(b, k, lw, h, w); const o = b.build(mats); o.position.set((-k * w) / 2, 0, style.z || 0); group.add(o); leaves.push({ o, k, x: o.position.x }); }
      if (style.still) { const b = new Batch(); style.still(b, w, h); group.add(b.build(mats)); }
      group.traverse((o) => { if (o.name === 'neon') o.castShadow = false; }); group.updateMatrixWorld(true); return door;
    });
  }

  /** Doors swing in for whoever stands at `eye`. */
  update(dt, eye) {
    for (const d of this.list) {
      if (!d.leaves.length) continue; const far = Math.hypot(eye.x - d.place.x, eye.z - d.place.z), level = eye.y > d.place.y - 0.6 && eye.y < d.place.y + 3.2; d.wide = level && far < (d.wide ? FAR : NEAR);
      const to = d.wide ? 1 : 0; if (d.open === to) continue; d.open += (to - d.open) * (1 - Math.exp(-dt * (d.wide ? 6 : 2.2))); if (Math.abs(to - d.open) < 0.002) d.open = to;
      for (const l of d.leaves) if (d.slide) l.o.position.x = l.x - l.k * d.slide * d.open; else l.o.rotation.y = l.k * WIDE * d.open;
    }
  }
}
