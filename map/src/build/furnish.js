import { frameAt } from './batch.js';
import { art } from './art.js';
import { walls } from './interiors.js';
import { SAVED, worn } from '../world/saved.js';

/**
 * Things that stand about in pubs, surgeries and halls, and ways of drawing a wall
 * from both sides with real windows in it. Shapes and colours are taken from
 * photographs of the rooms themselves.
 *
 * Wall sides are named from above: s is the street front (greater z), n the back,
 * e the right-hand end, w the left. Openings give where they start and stop along
 * the wall in the building's own metres: { a0, a1, y0, y1 }.
 */
const START = { s: (R) => [R.x0, R.z1, 1, 0, R.x1 - R.x0], n: (R) => [R.x1, R.z0, -1, 0, R.x1 - R.x0], e: (R) => [R.x1, R.z1, 0, -1, R.z1 - R.z0], w: (R) => [R.x0, R.z0, 0, 1, R.z1 - R.z0] };
const ALONG = { s: (R, a) => a - R.x0, n: (R, a) => R.x1 - a, e: (R, a) => R.z1 - a, w: (R, a) => a - R.z0 };
const FROM_IN = { s: (R, a) => R.x1 - a, n: (R, a) => a - R.x0, e: (R, a) => a - R.z0, w: (R, a) => R.z1 - a };
const span = (f, R, o) => { const p = f(R, o.a0), q = f(R, o.a1); return { ...o, x0: Math.min(p, q), x1: Math.max(p, q) }; };

/** Draw on the outside of one side of R. `draw(length, at)`, where at(a) turns metres along the building into metres along the wall. */
export function outside(b, s, R, side, draw) { const [x, z, dx, dz, len] = START[side](R); b.frame(s.local.clone().multiply(frameAt(x, 0, z, dx, dz))); draw(len, (a) => ALONG[side](R, a)); b.frame(s.local); }
export const seen = (R, side, list) => list.filter((o) => o.side === side).map((o) => span(ALONG[side], R, o));

/** Inside walls of a room with openings cut in them. Returns `on(side, draw)`, where draw gets the length and at(a). */
export function room(b, s, R, mat, tint, open = [], skip = []) {
  const cut = Object.fromEntries(['n', 's', 'e', 'w'].map((k) => [k, skip.includes(k) ? null : open.filter((o) => o.side === k).map((o) => span(FROM_IN[k], R, o))])), on = walls(b, s.local, R, mat, tint, cut);
  return Object.assign((k, draw) => on(k, (len) => draw(len, (a) => FROM_IN[k](R, a))), { cut });
}

/** A window you can see through both ways, set in a wall `deep` thick. */
export function glazed(b, o, deep, { trim = [0.95, 0.94, 0.9], bars = [2, 3], wallMat = 'plaster', tint = [0.8, 0.78, 0.7], sill = true, sash = false, boards, r } = {}) {
  const { x0, x1, y0, y1 } = o, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, f = -0.1, t = 0.06; b.reveal(wallMat, o, 0, deep, tint);
  for (const y of [y0 + t / 2, y1 - t / 2]) b.box('pale', cx, y, f, w, t, 0.08, null, trim); for (const x of [x0 + t / 2, x1 - t / 2]) b.box('pale', x, cy, f, t, h, 0.08, null, trim);
  for (let i = 1; i < bars[0]; i++) b.box('pale', x0 + (w * i) / bars[0], cy, f, 0.03, h, 0.05, null, trim); for (let j = 1; j < bars[1]; j++) b.box('pale', cx, y0 + (h * j) / bars[1], f, w, sash && j * 2 === bars[1] ? 0.06 : 0.03, 0.05, null, trim);
  for (let i = 0; i < bars[0]; i++) for (let j = 0; j < bars[1]; j++) if (!r || !worn(r, 0.12)) { const a = x0 + (w * i) / bars[0], c = x0 + (w * (i + 1)) / bars[0], d = y0 + (h * j) / bars[1], e = y0 + (h * (j + 1)) / bars[1]; b.quad('leaded', [a, d, f], [c, d, f], [c, e, f], [a, e, f]); }
  if (sill) b.box('stone', cx, y0 - 0.05, 0.05, w + 0.2, 0.1, 0.24, null, [0.8, 0.78, 0.74]);
  if (boards) for (let i = 0; i < 3; i++) b.box('wood', cx + r.range(-0.05, 0.05), y0 + h * (0.2 + i * 0.3), 0.04, w + 0.3, 0.2, 0.03, [0, 0, r.range(-0.07, 0.07)], [0.8, 0.76, 0.7]);
}

/** Roof sloping up from the eaves on every side, or ending in a gable where `gable` says w or e. Its ridge runs along x. */
export function hipRoof(b, mat, { x0, x1, z0, z1 }, eave, rise, tint, { gable = '', over = 0.32 } = {}) {
  const half = (z1 - z0) / 2 + over, zm = (z0 + z1) / 2, y = eave - 0.06, a = x0 - (gable.includes('w') ? 0 : over), c = x1 + (gable.includes('e') ? 0 : over), t = eave + rise, L = Math.hypot(half, rise), l = [a + (gable.includes('w') ? 0 : half), t, zm], q = [c - (gable.includes('e') ? 0 : half), t, zm], f = zm + half, k = zm - half;
  const n = 8, mix = (u, v, m) => u.map((w, i) => w + (v[i] - w) * m), slope = (p, o, tp, to) => { for (let i = 0; i < n; i++) { const m = i / n, m2 = (i + 1) / n, g = 0.92 + ((i * 7) % 5) * 0.035, P = [mix(p, tp, m), mix(o, to, m), mix(o, to, m2), mix(p, tp, m2)], wide = (e) => (Math.abs(p[0] - o[0]) > Math.abs(p[2] - o[2]) ? e[0] : e[2]); b.quad(mat, ...P, P.map((e, j) => [wide(e) * (p[0] < o[0] || p[2] > o[2] ? 1 : -1), (j < 2 ? m : m2) * L]), tint.map((v) => v * g)); } };
  slope([a, y, f], [c, y, f], l, q); slope([c, y, k], [a, y, k], q, l); if (!gable.includes('w')) slope([a, y, k], [a, y, f], l, l); if (!gable.includes('e')) slope([c, y, f], [c, y, k], q, q);
  const cap = tint.map((v) => v * 0.72), hips = [[l, q]]; if (!gable.includes('w')) hips.push([[a, y, f], l], [[a, y, k], l]); if (!gable.includes('e')) hips.push([[c, y, f], q], [[c, y, k], q]); for (const [u, v] of hips) if (Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) > 0.2) b.beam(mat, u, v, 0.19, 0.19, cap);
  b.quad('pale', [a, y - 0.01, k], [c, y - 0.01, k], [c, y - 0.01, f], [a, y - 0.01, f], undefined, [0.4, 0.38, 0.35]); return t;
}

/** A picture from the sheet, flat on a wall in the current frame, with a frame round it if you give its colour. */
export function picture(b, name, x, y, w, h, z = 0.02, edge, tilt = 0) {
  const c = Math.cos(tilt), s = Math.sin(tilt), P = (u, v) => [x + u * c - v * s, y + u * s + v * c, z + (edge ? 0.022 : 0.003)]; b.quad('art', P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), art(name));
  if (edge) { b.box('darkwood', x, y, z, w + 0.02, h + 0.02, 0.03, [0, 0, tilt], edge); for (const k of [-1, 1]) { const [px, py] = P((k * w) / 2, 0), [qx, qy] = P(0, (k * h) / 2); b.box('darkwood', px, py, z + 0.015, 0.05, h + 0.05, 0.05, [0, 0, tilt], edge); b.box('darkwood', qx, qy, z + 0.015, w + 0.05, 0.05, 0.05, [0, 0, tilt], edge); } }
}

const OAK = [0.34, 0.24, 0.17], PINE = [0.95, 0.72, 0.46];
/** Furniture for one building. F is the height of its floor; `solid` takes the ground each piece covers. */
export function furniture(b, s, F, r) {
  const put = (x, z, a, draw, y = F) => { b.frame(s.local.clone().multiply(frameAt(x, y, z, Math.cos(a), Math.sin(a)))); draw(); b.frame(s.local); };
  const block = (x, z, a, w, d, h, y0 = -1) => { const c = Math.abs(Math.cos(a)), t = Math.abs(Math.sin(a)), hx = (w * c + d * t) / 2, hz = (d * c + w * t) / 2; s.solid(x - hx, x + hx, z - hz, z + hz, F + y0, F + h, h < 1.6); };
  const k = {
    put, block,
    /** Rectangular table: `turned` legs, or a `trestle` with cut-out ends. */
    table(x, z, a, w, d, { top = PINE, leg = [0.6, 0.62, 0.5], trestle = false, h = 0.75 } = {}) {
      put(x, z, a, () => { const n = Math.round(d / 0.2); for (let i = 0; i < n; i++) { const g = r.range(0.85, 1.05); b.box('wood', 0, h - 0.025, -d / 2 + ((i + 0.5) * d) / n, w, 0.05, d / n - 0.004, null, top.map((v) => v * g)); }
        if (trestle) { for (const q of [-1, 1]) { const u = q * (w / 2 - 0.28); b.box('darkwood', u, h / 2 - 0.02, 0, 0.07, h - 0.1, d * 0.38, null, leg); b.box('darkwood', u, 0.05, 0, 0.1, 0.1, d * 0.84, null, leg); b.box('darkwood', u, h - 0.09, 0, 0.09, 0.09, d * 0.8, null, leg); } b.box('darkwood', 0, 0.24, 0, w - 0.5, 0.1, 0.05, null, leg); }
        else { b.box('pale', 0, h - 0.11, 0, w - 0.14, 0.12, d - 0.14, null, leg); for (const q of [-1, 1]) for (const e of [-1, 1]) { const u = q * (w / 2 - 0.11), v = e * (d / 2 - 0.11); b.box('pale', u, h - 0.17, v, 0.09, 0.24, 0.09, null, leg); b.tube('pale', u, 0.1, v, 0.032, 0.045, h - 0.38, 8, leg); b.tube('pale', u, 0, v, 0.025, 0.045, 0.1, 8, leg); } } }); block(x, z, a, w, d, h);
    },
    round(x, z, R, { h = 0.73, top = [0.5, 0.36, 0.25], leg = 'iron' } = {}) { b.tube('darkwood', x, F + h - 0.04, z, R, R, 0.045, 40, top); b.tube(leg, x, F + 0.05, z, 0.045, 0.045, h - 0.08, 8); b.tube(leg, x, F, z, R * 0.6, 0.06, 0.07, 12); block(x, z, 0, R * 1.5, R * 1.5, h); },
    /** Bow-backed kitchen chair with sticks. `a` turns it; its back is towards -z. */
    windsor(x, z, a, { tint = [0.4, 0.27, 0.18], down = false, y = F } = {}) {
      put(x, z, a, () => { if (down) b.m.multiply(frameAt(0, 0.26, 0, 1, 0).makeRotationX(-Math.PI / 2 + 0.06).setPosition(0, 0.26, 0.1)); b.box('darkwood', 0, 0.44, 0, 0.44, 0.045, 0.42, null, tint);
        for (const q of [-1, 1]) for (const e of [-1, 1]) b.pipe('darkwood', [0, 0.25, 0.5, 0.75, 1].map((t) => [q * (0.21 - 0.07 * t), 0.43 * t, e * (0.2 - 0.07 * t)]), (t) => 0.012 + 0.009 * Math.sin(t * 5.4) ** 2, tint, 6); b.pipe('darkwood', [[-0.17, 0.2, 0], [0, 0.2, 0], [0.17, 0.2, 0]], (t) => 0.009 + 0.006 * Math.sin(t * Math.PI), tint, 6);
        b.pipe('darkwood', Array.from({ length: 19 }, (_, i) => { const t = (i / 18) * Math.PI; return [-Math.cos(t) * 0.21, 0.46 + Math.sin(t) ** 0.7 * 0.56, -0.2 - Math.sin(t) * 0.07]; }), 0.0145, tint, 7); for (let i = -2; i <= 2; i++) { const u = i * 0.065, t = Math.acos(Math.min(1, Math.abs(u) / 0.21)), top = 0.46 + Math.sin(t) ** 0.7 * 0.56; i ? b.pipe('darkwood', [[u * 0.8, 0.46, -0.17], [u, top, -0.26]], 0.0075, tint, 5) : b.box('darkwood', 0, 0.72, -0.22, 0.09, 0.52, 0.012, [-0.17, 0, 0], tint); } }, y);
    },
    /** Moulded seat in tan leather on thin black legs. */
    bucket(x, z, a, { tint = [0.72, 0.38, 0.2], down = false } = {}) {
      put(x, z, a, () => { if (down) b.m.multiply(frameAt(0, 0, 0, 1, 0).makeRotationZ(1.45).setPosition(0, 0.24, 0)); for (const side of [1, -1]) b.sheet('smooth', Array.from({ length: 15 }, (_, j) => { const v = j / 14, k = Math.min(6.999, v * 7), i = Math.floor(k), f = k - i, S = [[0.41, 0.23], [0.45, 0.19], [0.455, 0.06], [0.45, -0.08], [0.5, -0.18], [0.64, -0.225], [0.78, -0.25], [0.9, -0.29]], y = S[i][0] * (1 - f) + S[i + 1][0] * f, z = S[i][1] * (1 - f) + S[i + 1][1] * f, half = 0.225 - 0.05 * Math.max(0, v - 0.75) * 4 * (v - 0.5), back = Math.min(1, Math.max(0, (v - 0.45) * 3)); return Array.from({ length: 11 }, (_, n) => { const t = (n / 5 - 1) * side; return [t * half, y + 0.05 * Math.abs(t) ** 3 * (1 - back) - (side < 0 ? 0.025 * (1 - back) : 0), z + 0.09 * t * t * back - (side < 0 ? 0.025 * back : 0)]; }); }), { tint: () => tint }); // one moulded shell
        for (const q of [-1, 1]) for (const e of [-1, 1]) b.beam('iron', [q * 0.22, 0, e * 0.2], [q * 0.13, 0.43, e * 0.12], 0.02); });
    },
    /** Council chair: dark arms and frame, red leather. */
    council(x, z, a, { down = false, y = F, red = [1.15, 1, 1] } = {}) {
      put(x, z, a, () => { if (down) b.m.multiply(frameAt(0, 0, 0, 1, 0).makeRotationX(-1.5).setPosition(0, 0.27, 0.1)); b.box('red', 0, 0.46, 0, 0.5, 0.09, 0.48, null, red); b.box('red', 0, 0.8, -0.23, 0.5, 0.34, 0.07, [-0.12, 0, 0], red); for (const q of [-1, 1]) { b.box('darkwood', q * 0.27, 0.32, 0.2, 0.045, 0.64, 0.05, null, OAK); b.box('darkwood', q * 0.27, 0.47, -0.25, 0.045, 0.94, 0.05, [-0.06, 0, 0], OAK); b.box('darkwood', q * 0.27, 0.65, -0.02, 0.06, 0.04, 0.5, null, OAK); b.box('darkwood', q * 0.27, 0.15, -0.02, 0.03, 0.04, 0.44, null, OAK); } }, y);
    },
    /** Waiting-room chair: wooden arms, wipe-clean seat. */
    waiting(x, z, a, { tint = [0.2, 0.36, 0.5], down = false } = {}) {
      put(x, z, a, () => { if (down) b.m.multiply(frameAt(0, 0, 0, 1, 0).makeRotationX(1.45).setPosition(0, 0.3, 0)); b.box('smooth', 0, 0.44, 0.02, 0.5, 0.09, 0.5, null, tint); b.box('smooth', 0, 0.8, -0.22, 0.5, 0.56, 0.08, [-0.13, 0, 0], tint); for (const q of [-1, 1]) { for (const e of [-0.22, 0.22]) b.box('wood', q * 0.28, 0.31, e, 0.04, 0.62, 0.05, null, PINE); b.box('wood', q * 0.28, 0.63, 0, 0.06, 0.035, 0.54, null, PINE); } });
    },
    /** Bar stool with a buttoned red seat. */
    stool(x, z, { h = 0.74, down = false, red = [1.15, 0.9, 0.9], leg = [0.16, 0.12, 0.1] } = {}) {
      put(x, z, x * 7 + z * 3, () => { if (down) b.m.multiply(frameAt(0, 0, 0, 1, 0).makeRotationX(1.5).setPosition(0, 0.19, -0.3)); b.tube('red', 0, h - 0.08, 0, 0.16, 0.18, 0.05, 14, red); b.tube('red', 0, h - 0.03, 0, 0.18, 0.13, 0.03, 14, red); b.tube('darkwood', 0, h - 0.12, 0, 0.15, 0.16, 0.04, 12, leg); for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.785, c = Math.cos(t), n = Math.sin(t); b.beam('darkwood', [c * 0.2, 0, n * 0.2], [c * 0.12, h - 0.1, n * 0.12], 0.035, 0.035, leg); const u = t + 1.571; b.beam('darkwood', [c * 0.175, 0.24, n * 0.175], [Math.cos(u) * 0.175, 0.24, Math.sin(u) * 0.175], 0.025, 0.025, leg); } });
    },
    /** Fixed bench along a wall, upholstered in fluted leather. Back at z = 0. */
    bench(x, z, a, w, { tint = [0.62, 0.27, 0.14], mat = 'smooth', back = 1.05 } = {}) {
      put(x, z, a, () => { b.box('darkwood', 0, 0.2, 0.28, w, 0.4, 0.46, null, [0.2, 0.16, 0.13]); b.box(mat, 0, 0.45, 0.29, w, 0.12, 0.54, null, tint); const n = Math.round(w / 0.17); for (let i = 0; i < n; i++) b.box(mat, -w / 2 + ((i + 0.5) * w) / n, 0.51 + (back - 0.5) / 2, 0.09, w / n - 0.012, back - 0.5, 0.11, [-0.09, 0, 0], tint); b.box('darkwood', 0, back + 0.02, 0.04, w, 0.05, 0.1, null, [0.2, 0.16, 0.13]); }); const c = Math.cos(a), t = Math.sin(a); block(x - t * 0.28, z + c * 0.28, a, w, 0.56, 1.05);
    },
    /** Bar counter following a line of points, boarded in front, walked up to from the side the line keeps on its right. */
    counter(pts, { h = 1.06, front = [0.55, 0.24, 0.13], top = [0.07, 0.07, 0.075], deep = 0.55, board = 0.12, topMat = 'darkwood', rail = true } = {}) {
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1], [cx, cz] = pts[i], L = Math.hypot(cx - ax, cz - az), a = Math.atan2(cz - az, cx - ax);
        put(ax, az, a, () => { b.box('darkwood', L / 2, h / 2, -deep / 2 + 0.05, L, h, deep - 0.1, null, front.map((v) => v * 0.6)); const n = Math.max(1, Math.round(L / board)); for (let j = 0; j < n; j++) { const g = r.range(0.8, 1.1); b.box('darkwood', ((j + 0.5) * L) / n, h / 2, 0.015, L / n - 0.012, h - 0.06, 0.03, null, front.map((v) => v * g)); } b.box('darkwood', L / 2, 0.06, 0.03, L + 0.03, 0.12, 0.05, null, front.map((v) => v * 0.6)); b.box(topMat, L / 2, h + 0.025, -deep / 2 + 0.09, L + 0.16, 0.06, deep + 0.2, null, top); if (rail) b.beam('metal', [0, 0.16, 0.16], [L, 0.16, 0.16], 0.04, 0.04, [0.9, 0.68, 0.35]); });
        for (let u = 0.12; u < L; u += 0.24) { const x = ax + Math.cos(a) * u + Math.sin(a) * (deep / 2 - 0.06), z = az + Math.sin(a) * u - Math.cos(a) * (deep / 2 - 0.06), e = Math.abs(Math.sin(2 * a)) > 0.2 ? 0.3 : deep / 2 + 0.03; const along = Math.abs(Math.cos(a)) > 0.7; s.solid(x - (along ? 0.13 : e), x + (along ? 0.13 : e), z - (along ? e : 0.13), z + (along ? e : 0.13), F - 1, F + h + 0.06, true); }
      }
    },
    pump(x, z, a, h = 1.1, badge = [0.7, 0.66, 0.55]) { put(x, z, a, () => { b.tube('metal', 0, h, 0, 0.045, 0.035, 0.05, 8, [0.9, 0.75, 0.45]); b.tube('darkwood', 0, h + 0.05, 0, 0.028, 0.02, 0.28, 8, [0.12, 0.1, 0.09]); b.tube('metal', 0, h + 0.33, 0, 0.022, 0.022, 0.03, 8, [0.9, 0.75, 0.45]); b.box('pale', 0, h + 0.16, 0.04, 0.09, 0.13, 0.012, [-0.1, 0, 0], badge); b.beam('metal', [0, h + 0.03, 0.03], [0, h - 0.02, 0.12], 0.02, 0.02, [0.9, 0.75, 0.45]); }); },
    /** Shelves of bottles against a wall; back at z = 0. */
    shelves(x, z, a, w, ys, { full = 0.7, tint = [0.36, 0.25, 0.18], glasses = false } = {}) {
      put(x, z, a, () => { for (const y of ys) { b.box('darkwood', 0, y, 0.13, w, 0.03, 0.26, null, tint); for (let u = -w / 2 + 0.07; u < w / 2 - 0.05; u += 0.105) if (r.chance(full)) { const c = r.pick([[4, 9, 4], [9, 5, 2], [7, 8, 9], [3, 5, 3], [9, 7, 4]]), h = r.range(0.17, 0.25), e = 0.13 + r.range(-0.05, 0.05); if (glasses) b.tube('leaded', u, y + 0.015, e, 0.03, 0.038, 0.13, 7, [4, 4, 4]); else { b.tube('glass', u, y + 0.015, e, 0.035, 0.034, h * 0.68, 7, c); b.tube('glass', u, y + 0.015 + h * 0.68, e, 0.031, 0.012, h * 0.4, 7, c); if (r.chance(0.6)) b.tube('pale', u, y + 0.05, e, 0.0362, 0.0355, h * 0.3, 7, r.pick([[0.8, 0.76, 0.6], [0.5, 0.12, 0.1], [0.12, 0.2, 0.16]])); } } } });
    },
    /** Open fire in a wall: back at z = 0, `w` across, a beam or slab over it. Leaves embers if it is lit. */
    hearth(x, z, a, w, { h = 1.25, deep = 0.5, jamb = 0.42, mat = 'stone', tint = [0.6, 0.55, 0.47], over = 'darkwood', overTint = [0.2, 0.16, 0.13], stove = false, lit = true } = {}) {
      put(x, z, a, () => { for (const q of [-1, 1]) b.box(mat, q * (w / 2 - jamb / 2), h / 2, deep / 2, jamb, h, deep, null, tint); b.box(over, 0, h + 0.13, deep / 2 + 0.03, w + 0.16, 0.27, deep + 0.08, null, overTint); b.quad('void', [-w / 2 + jamb, 0, 0.075], [w / 2 - jamb, 0, 0.075], [w / 2 - jamb, h, 0.075], [-w / 2 + jamb, h, 0.075]); b.box('stone', 0, 0.04, deep / 2 + 0.2, w + 0.1, 0.1, deep + 0.45, null, tint.map((v) => v * 0.8));
        const m = w - jamb * 2; if (stove) { b.box('iron', 0, 0.45, deep * 0.45, Math.min(0.8, m * 0.8), 0.62, 0.42); b.box('glass', 0, 0.48, deep * 0.45 + 0.215, Math.min(0.6, m * 0.6), 0.4, 0.012); if (lit) b.box('ember', 0, 0.36, deep * 0.45 + 0.223, Math.min(0.5, m * 0.5), 0.1, 0.004, null, undefined, 0.7); b.tube('iron', 0, 0.76, deep * 0.4, 0.08, 0.08, h - 0.7, 8); }
        else { for (const q of [-1, 1]) b.box('iron', q * m * 0.3, 0.2, deep * 0.55, 0.03, 0.34, 0.34); for (let i = 0; i < 5; i++) b.beam('darkwood', [-m * 0.34, 0.2 + (i % 2) * 0.1, deep * (0.35 + i * 0.09)], [m * 0.34, 0.2 + ((i + 1) % 2) * 0.12, deep * (0.4 + i * 0.07)], 0.09, 0.09, [0.12, 0.1, 0.09]); if (lit) b.box('ember', 0, 0.13, deep * 0.5, m * 0.62, 0.05, deep * 0.45); } }); const c = Math.cos(a), t = Math.sin(a); block(x - t * deep * 0.5, z + c * deep * 0.5, a, w, deep, h + 0.3);
    },
    /** Glass globe on a flex; dead, but it catches the light. */
    globe(x, y, z, drop = 0.4) { b.beam('iron', [x, y, z], [x, y - drop, z], 0.012); b.tube('metal', x, y - drop - 0.06, z, 0.045, 0.03, 0.07, 8, [0.9, 0.7, 0.4]); for (let i = 0; i < 6; i++) { const t0 = -1.5708 + (i * Math.PI) / 6, t1 = t0 + Math.PI / 6; b.tube('smooth', x, y - drop - 0.2 + Math.sin(t0) * 0.14, z, Math.cos(t0) * 0.14 + 0.012, Math.cos(t1) * 0.14 + 0.012, (Math.sin(t1) - Math.sin(t0)) * 0.14, 12, [1.5, 1.5, 1.42]); } },
    /** Tall clock, stopped. Back at z = 0. */
    longcase(x, z, a) { put(x, z, a, () => { b.box('darkwood', 0, 0.3, 0.16, 0.5, 0.6, 0.3, null, OAK); b.box('darkwood', 0, 1.05, 0.15, 0.34, 0.95, 0.24, null, OAK); b.box('glass', 0, 1.1, 0.275, 0.2, 0.7, 0.01); b.box('darkwood', 0, 1.77, 0.16, 0.5, 0.52, 0.3, null, OAK); b.box('darkwood', 0, 2.07, 0.16, 0.58, 0.08, 0.36, null, OAK); b.box('darkwood', 0, 2.17, 0.16, 0.34, 0.14, 0.2, null, OAK, 0.6); picture(b, 'clock', 0, 1.77, 0.38, 0.38, 0.313); }); block(x - Math.sin(a) * 0.16, z + Math.cos(a) * 0.16, a, 0.5, 0.32, 2.1); },
    radiator(x, z, a, w) { put(x, z, a, () => { const n = Math.round(w / 0.09); for (let i = 0; i < n; i++) b.box('pale', -w / 2 + ((i + 0.5) * w) / n, 0.42, 0.07, w / n - 0.014, 0.56, 0.07, null, [0.9, 0.89, 0.82]); b.box('pale', 0, 0.71, 0.07, w, 0.025, 0.09, null, [0.9, 0.89, 0.82]); }); },
    /** Pool table with torn cloth and a few balls on it. */
    pool(x, z, a) { put(x, z, a, () => { b.box('darkwood', 0, 0.62, 0, 2.05, 0.3, 1.15, null, [0.4, 0.26, 0.17]); b.box('pale', 0, 0.785, 0, 1.86, 0.03, 0.96, null, [0.1, 0.36, 0.2]); for (const q of [-1, 1]) { b.box('darkwood', 0, 0.82, q * 0.53, 2.05, 0.07, 0.11, null, [0.4, 0.26, 0.17]); b.box('darkwood', q * 0.98, 0.82, 0, 0.11, 0.07, 1.15, null, [0.4, 0.26, 0.17]); for (const e of [-1, 1]) { b.box('darkwood', q * 0.85, 0.24, e * 0.42, 0.13, 0.48, 0.13, null, [0.4, 0.26, 0.17], 1.2); b.tube('void', q * 0.92, 0.8, e * 0.47, 0.055, 0.055, 0.004, 10); } b.tube('void', 0, 0.8, q * 0.48, 0.05, 0.05, 0.004, 10); }
        for (let i = 0; i < 9; i++) { const u = r.range(-0.8, 0.8), v = r.range(-0.38, 0.38), c = r.pick([[3, 1, 1], [1.1, 9, 1.4], [0.3, 0.3, 0.3]]); b.tube('red', u, 0.8, v, 0.013, 0.025, 0.02, 8, c); b.tube('red', u, 0.82, v, 0.025, 0.01, 0.026, 8, c); } b.beam('wood', [-0.7, 0.86, -0.4], [0.75, 0.84, 0.32], 0.018, 0.018, [1, 0.8, 0.55]); }); block(x, z, a, 2.05, 1.15, 0.85); },
    /** Scraps of plaster and paper over a floor. */
    litter(x0, x1, z0, z1, n, tones = [[0.62, 0.58, 0.5], [0.5, 0.46, 0.38], [0.72, 0.7, 0.62]]) { if (SAVED) return; for (let i = 0; i < n; i++) b.box(r.chance(0.55) ? 'plaster' : 'pale', r.range(x0, x1), F + 0.012, r.range(z0, z1), r.range(0.05, 0.24), 0.02, r.range(0.05, 0.24), [0, r() * 3, 0], r.pick(tones)); },
    /** Ceiling in patches, with a few of them down. */
    ceiling(x0, x1, z0, z1, y, tint, lost = 0.04) { b.box('void', (x0 + x1) / 2, y + 0.14, (z0 + z1) / 2, x1 - x0 + 0.5, 0.02, z1 - z0 + 0.5); for (const [x, z, w, d] of [[x0 - 0.02, (z0 + z1) / 2, 0.02, z1 - z0], [x1 + 0.02, (z0 + z1) / 2, 0.02, z1 - z0], [(x0 + x1) / 2, z0 - 0.02, x1 - x0, 0.02], [(x0 + x1) / 2, z1 + 0.02, x1 - x0, 0.02]]) b.box('void', x, y + 0.07, z, w, 0.16, d); const n = Math.ceil((x1 - x0) / 1.1), m = Math.ceil((z1 - z0) / 1.1); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + ((x1 - x0) * i) / n, c = x0 + ((x1 - x0) * (i + 1)) / n, d = z0 + ((z1 - z0) * j) / m, e = z0 + ((z1 - z0) * (j + 1)) / m, gone = worn(r, lost), g = r.range(0.88, 1.03), h = y + (gone ? 0.1 : 0); b.quad(gone ? 'void' : 'plaster', [a, h, d], [c, h, d], [c, h, e], [a, h, e], undefined, tint.map((v) => v * g)); } },
  };
  return k;
}
